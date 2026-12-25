import { randomBytes, randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { getUserById } from "../repositories/authRepository.js";
import {
  createAuthSession,
  findOrCreateMigratedSession,
  removeExpiredSessions,
  revokeAuthSession,
  rotateRefreshCredential,
} from "../repositories/sessionRepository.js";
import { readFields } from "../utils/http.js";
import { verifyCredentials } from "./authService.js";
import { deriveRefreshSecret, digest, issueAccessToken, legacySunset, SESSION_LIFETIME_MS } from "./sessionTokens.js";

const UUID = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/;
const REFRESH_TOKEN = /^([\da-f-]{36})\.[\w-]{43}$/;

/** Validates browser-generated login and refresh identifiers without treating them as authentication. */
export function isAttemptId(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

/** Extracts a session ID and verifier from a structurally valid refresh cookie. */
function readRefreshCredential(token: unknown) {
  if (typeof token !== "string") return null;
  const sessionId = REFRESH_TOKEN.exec(token)?.[1];
  return sessionId === undefined ? null : { sessionId, refreshDigest: digest(token) };
}

/** Creates an independent session after the account password has been verified. */
export async function startSession(credentials: Parameters<typeof verifyCredentials>[0], priorToken: unknown) {
  const user = await verifyCredentials(credentials);
  const now = Math.floor(Date.now() / 1000) * 1000;
  const sessionId = randomUUID();
  const refreshToken = `${sessionId}.${randomBytes(32).toString("base64url")}`;
  const expiresAt = now + SESSION_LIFETIME_MS;
  const access = issueAccessToken(user.id, sessionId, expiresAt, now);
  await removeExpiredSessions(now);
  await createAuthSession({ id: sessionId, userId: user.id, refreshDigest: digest(refreshToken), createdAt: now, expiresAt },
    readRefreshCredential(priorToken));
  return { refreshToken, data: { user, ...access } };
}

/** Renews access, coordinating rotation and retries through the session repository. */
export async function refreshSession(refreshToken: unknown, attempt: string) {
  if (typeof refreshToken !== "string") return { status: "missing" } as const;
  const sessionId = REFRESH_TOKEN.exec(refreshToken)?.[1];
  if (sessionId === undefined) return { status: "missing" } as const;

  const nextToken = `${sessionId}.${deriveRefreshSecret("rotation", refreshToken, attempt)}`;
  const result = await rotateRefreshCredential({
    sessionId,
    previousDigest: digest(refreshToken),
    nextDigest: digest(nextToken),
    attemptDigest: digest(attempt),
  });
  if (!("session" in result)) return result;

  const now = Date.now();
  const { session } = result;
  if (session.expiresAt <= now) return { status: "missing" } as const;

  return {
    status: "active",
    refreshToken: result.status === "unchanged" ? null : nextToken,
    data: { user: { id: session.userId }, ...issueAccessToken(session.userId, session.id, session.expiresAt, now) },
  } as const;
}

/** Upgrades an eligible legacy cookie once per browser and preserves the original sign-in date. */
export async function restoreLegacySession(token: unknown, browserId: string) {
  const sunset = legacySunset();
  const now = Date.now();
  if (typeof token !== "string" || (sunset !== null && sunset <= now)) return { status: "missing" } as const;

  let claims: Record<string, unknown>;
  try {
    claims = readFields(jwt.verify(token, process.env.TOKEN_SECRET ?? ""));
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) return { status: "missing" } as const;
    throw error;
  }
  const id = claims.id;
  if (typeof id !== "number" || Number.isSafeInteger(id) === false) return { status: "missing" } as const;
  const user = await getUserById(id);
  if (user === undefined) return { status: "missing" } as const;

  const signedInAt = typeof claims.iat === "number" ? claims.iat * 1000 : null;
  if (sunset === null || signedInAt === null || signedInAt > now || signedInAt + SESSION_LIFETIME_MS <= now) {
    return { status: "legacy", data: { user: { id } } } as const;
  }

  const sessionId = randomUUID();
  const secret = deriveRefreshSecret("migration", token, browserId);
  const session = await findOrCreateMigratedSession({
    id: sessionId, userId: id, refreshDigest: digest(`${sessionId}.${secret}`),
    migrationKey: digest(JSON.stringify([token, browserId])),
    createdAt: signedInAt, expiresAt: signedInAt + SESSION_LIFETIME_MS,
  });
  if (session.revokedAt !== null || session.expiresAt <= Date.now()) return { status: "missing" } as const;
  const refreshToken = `${session.id}.${secret}`;
  if (digest(refreshToken) !== session.refreshDigest) return { status: "conflict" } as const;

  return {
    status: "active", refreshToken,
    data: { user: { id }, ...issueAccessToken(id, session.id, session.expiresAt, Date.now()) },
  } as const;
}

/** Uses a refresh cookie to revoke its browser session even when the access JWT has expired. */
export async function endSession(token: unknown): Promise<void> {
  const credential = readRefreshCredential(token);
  if (credential !== null) await revokeAuthSession(credential, Date.now());
}
