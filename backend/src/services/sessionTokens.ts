import { createHash, createHmac } from "node:crypto";
import jwt from "jsonwebtoken";

export const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
const ACCESS_LIFETIME_MS = 15 * 60 * 1000;
const ISSUER = "noteland";
const AUDIENCE = "noteland-api";

/** Derives a purpose-specific key from the configured session secret. */
function sessionKey(purpose: string): Buffer {
  const secret = process.env.AUTH_SESSION_SECRET ?? process.env.TOKEN_SECRET;
  if (secret === undefined || secret === "") throw new Error("Auth session secret is missing.");
  return createHmac("sha256", secret).update(`noteland:${purpose}`).digest();
}

/** Makes a verifier for a high-entropy refresh credential or an attempt identifier. */
export function digest(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Reconstructs the same credential for a bound retry without storing it in the database. */
export function deriveRefreshSecret(purpose: "rotation" | "migration", credential: string, attempt: string): string {
  return createHmac("sha256", sessionKey(purpose))
    .update(JSON.stringify([credential, attempt]))
    .digest("base64url");
}

/** Issues an access JWT whose expiry cannot outlast its session. */
export function issueAccessToken(userId: number, sessionId: string, sessionExpiresAt: number, now: number) {
  const exp = Math.floor(Math.min(now + ACCESS_LIFETIME_MS, sessionExpiresAt) / 1000);
  const accessToken = jwt.sign({ sid: sessionId, iat: Math.floor(now / 1000), exp }, sessionKey("access"), {
    algorithm: "HS256",
    issuer: ISSUER,
    audience: AUDIENCE,
    subject: String(userId),
  });
  return { accessToken, accessExpiresAt: exp * 1000, sessionExpiresAt, sessionId, serverTime: now };
}

/** Recognizes the modern token format so an invalid access JWT never enters the legacy path. */
export function isModernToken(token: string): boolean {
  const payload = jwt.decode(token);
  return payload !== null && typeof payload === "object" && (payload.iss === ISSUER || "sid" in payload);
}

/** Verifies the access JWT and returns the account and browser session it was issued for. */
export function verifyAccessToken(token: string): { userId: number; sessionId: string } {
  const payload = jwt.verify(token, sessionKey("access"), {
    algorithms: ["HS256"],
    issuer: ISSUER,
    audience: AUDIENCE,
  });
  if (typeof payload === "string" || typeof payload.sub !== "string" ||
      /^[1-9]\d*$/.test(payload.sub) === false || Number.isSafeInteger(Number(payload.sub)) === false ||
      typeof payload.sid !== "string" || typeof payload.exp !== "number") {
    throw new jwt.JsonWebTokenError("Invalid access claims.");
  }
  return { userId: Number(payload.sub), sessionId: payload.sid };
}

/** Returns the configured legacy sunset, or null before the upgrade is enabled. */
export function legacySunset(): number | null {
  const value = process.env.AUTH_LEGACY_UNTIL;
  if (value === undefined || value === "") return null;
  const timestamp = Date.parse(value);
  if (Number.isFinite(timestamp) === false) throw new Error("AUTH_LEGACY_UNTIL must be an ISO date.");
  return timestamp;
}
