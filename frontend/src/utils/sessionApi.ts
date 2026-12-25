import { getMessage, isRecord } from "./response";

export type AccessSession = {
  userId: number;
  sessionId: string;
  token: string;
  accessUntil: number;
  sessionUntil: number;
};

export type BrowserSession = AccessSession | { userId: number; legacy: true };

export class SessionRequestError extends Error {
  constructor(message: string, readonly status: number, readonly code: unknown) {
    super(message);
  }
}

/** Sends a cookie-authenticated action with the origin-protection header and a bounded wait. */
export async function postSession(url: string, headers?: HeadersInit, body?: object): Promise<unknown> {
  const requestHeaders = new Headers(headers);
  requestHeaders.set("X-Noteland-Auth", "1");
  if (body !== undefined) requestHeaders.set("Content-Type", "application/json");
  const response = await fetch(url, {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result: unknown = await response.json().catch(() => null);
  if (response.ok === false || !isRecord(result) || result.success !== true) {
    throw new SessionRequestError(getMessage(result) ?? "Could not complete the session request.",
      response.status, isRecord(result) ? result.code : undefined);
  }
  return result.data;
}

/** Validates session data and converts server expiry times to this browser's clock. */
export function readBrowserSession(value: unknown): BrowserSession {
  if (!isRecord(value) || !isRecord(value.user) || typeof value.user.id !== "number" ||
      Number.isSafeInteger(value.user.id) === false || value.user.id <= 0) {
    throw new Error("Invalid session account.");
  }
  if (value.legacy === true) return { legacy: true, userId: value.user.id };
  if (typeof value.accessToken !== "string" || value.accessToken === "" || typeof value.sessionId !== "string" ||
      typeof value.accessExpiresAt !== "number" || typeof value.sessionExpiresAt !== "number" ||
      typeof value.serverTime !== "number" || Number.isFinite(value.accessExpiresAt) === false ||
      Number.isFinite(value.sessionExpiresAt) === false || Number.isFinite(value.serverTime) === false ||
      value.accessExpiresAt > value.sessionExpiresAt) {
    throw new Error("Invalid session credentials.");
  }
  const now = Date.now();
  return {
    userId: value.user.id,
    sessionId: value.sessionId,
    token: value.accessToken,
    accessUntil: now + value.accessExpiresAt - value.serverTime,
    sessionUntil: now + value.sessionExpiresAt - value.serverTime,
  };
}
