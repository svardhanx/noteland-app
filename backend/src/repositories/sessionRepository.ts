import { and, eq, exists, gt, isNull, lt, or } from "drizzle-orm";
import db from "../db/db.js";
import { authSessions, refreshRotations, users } from "../db/schema/schema.js";

const CONCURRENT_REFRESH_MS = 15_000;
const RECOVERY_MS = 120_000;
type Session = typeof authSessions.$inferSelect;
type SessionCredential = { sessionId: string; refreshDigest: string };
type RotationResult = { status: "issued" | "unchanged" | "recovered"; session: Session } |
  { status: "missing" | "conflict" };

/** Matches a session and a credential that was issued for it. */
function sessionWithCredential({ sessionId, refreshDigest }: SessionCredential) {
  const previousRotation = db.select({ id: refreshRotations.sessionId }).from(refreshRotations).where(and(
    eq(refreshRotations.sessionId, sessionId), eq(refreshRotations.previousDigest, refreshDigest),
  ));
  return and(eq(authSessions.id, sessionId), isNull(authSessions.revokedAt),
    or(eq(authSessions.refreshDigest, refreshDigest), exists(previousRotation)));
}

/** Persists the new session and revokes a prior credential from the same browser if present. */
export async function createAuthSession(session: typeof authSessions.$inferInsert, prior: SessionCredential | null): Promise<void> {
  const insert = db.insert(authSessions).values(session);
  if (prior === null) {
    await insert;
    return;
  }
  await db.batch([insert, db.update(authSessions).set({ revokedAt: session.createdAt }).where(sessionWithCredential(prior))]);
}

/** Reuses the browser's session on retries of a legacy-cookie upgrade. */
export async function findOrCreateMigratedSession(
  session: typeof authSessions.$inferInsert & { migrationKey: string },
): Promise<Session> {
  return db.transaction(async (tx) => {
    await tx.insert(authSessions).values(session).onConflictDoNothing({ target: authSessions.migrationKey });
    const [stored] = await tx.select().from(authSessions).where(eq(authSessions.migrationKey, session.migrationKey));
    if (stored === undefined) throw new Error("Migrated session was not saved.");
    return stored;
  });
}

/** Loads the public account only if its access token names an active session. */
export async function getSessionUser(userId: number, sessionId: string, now: number) {
  const [user] = await db.select({
    id: users.id,
    name: users.name,
    email: users.email,
    createdAt: users.createdAt,
    updatedAt: users.updatedAt,
  }).from(authSessions).innerJoin(users, eq(users.id, authSessions.userId)).where(and(
    eq(authSessions.id, sessionId), eq(authSessions.userId, userId),
    gt(authSessions.expiresAt, now), isNull(authSessions.revokedAt),
  ));
  return user === undefined ? undefined : { ...user, isLoggedIn: 1 };
}

/** Verifies or rotates a credential in a transaction shared across all backend instances. */
export async function rotateRefreshCredential({ sessionId, previousDigest, nextDigest, attemptDigest }: {
  sessionId: string; previousDigest: string; nextDigest: string; attemptDigest: string;
}): Promise<RotationResult> {
  return db.transaction(async (tx): Promise<RotationResult> => {
    const now = Date.now();
    const [session] = await tx.select().from(authSessions).where(and(
      eq(authSessions.id, sessionId), gt(authSessions.expiresAt, now), isNull(authSessions.revokedAt),
    ));
    if (session === undefined) return { status: "missing" };

    if (session.refreshDigest === previousDigest) {
      const [recent] = await tx.select({ rotatedAt: refreshRotations.rotatedAt }).from(refreshRotations).where(and(
        eq(refreshRotations.sessionId, sessionId), eq(refreshRotations.nextDigest, previousDigest),
      ));
      if (recent !== undefined && now - recent.rotatedAt < CONCURRENT_REFRESH_MS) {
        return { status: "unchanged", session };
      }
      const [updated] = await tx.update(authSessions).set({ refreshDigest: nextDigest }).where(and(
        eq(authSessions.id, sessionId), eq(authSessions.refreshDigest, previousDigest),
        isNull(authSessions.revokedAt), gt(authSessions.expiresAt, now),
      )).returning();
      if (updated === undefined) return { status: "conflict" };
      await tx.insert(refreshRotations).values({ sessionId, previousDigest, nextDigest, attemptDigest, rotatedAt: now });
      return { status: "issued", session: updated };
    }

    const [prior] = await tx.select().from(refreshRotations).where(and(
      eq(refreshRotations.previousDigest, previousDigest), eq(refreshRotations.sessionId, sessionId),
    ));
    if (prior === undefined) return { status: "missing" };

    const matchesAttempt = prior.attemptDigest === attemptDigest;
    if (matchesAttempt && now - prior.rotatedAt < RECOVERY_MS) {
      if (session.refreshDigest === nextDigest && prior.nextDigest === nextDigest) {
        return { status: "recovered", session };
      }
      return { status: "conflict" };
    }
    if (now - prior.rotatedAt < CONCURRENT_REFRESH_MS) return { status: "conflict" };

    await tx.update(authSessions).set({ revokedAt: now }).where(eq(authSessions.id, sessionId));
    return { status: "missing" };
  });
}

/** Revokes the one session named by the browser's current or previously rotated credential. */
export async function revokeAuthSession(credential: SessionCredential, now: number): Promise<void> {
  await db.update(authSessions).set({ revokedAt: now }).where(sessionWithCredential(credential));
}

/** Removes expired session rows and their dependent rotation records. */
export async function removeExpiredSessions(now: number): Promise<void> {
  await db.delete(authSessions).where(lt(authSessions.expiresAt, now - RECOVERY_MS));
}
