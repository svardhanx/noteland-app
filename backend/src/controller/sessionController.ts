import type { CookieOptions, RequestHandler, Response } from "express";
import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import { readFields } from "../utils/http.js";
import { endSession, isAttemptId, refreshSession, restoreLegacySession, startSession } from "../services/sessionService.js";

const REFRESH_COOKIE = "noteland_refresh";

/** Sets cookie options at request time so the production and local settings stay explicit. */
function refreshCookieOptions(): CookieOptions {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/auth" };
}

/** Requires a same-origin browser POST with a header a simple cross-site form cannot set. */
export const requireAuthOrigin: RequestHandler = (req, res, next) => {
  res.set("Cache-Control", "no-store");
  const origin = req.get("Origin");
  const site = req.get("Sec-Fetch-Site");
  const configuredOrigin = process.env.AUTH_ORIGIN;
  if (req.get("X-Noteland-Auth") !== "1" || (site !== undefined && site !== "same-origin") ||
      origin === undefined || URL.canParse(origin) === false) {
    return res.status(403).json({ success: false, message: "This sign-in request is not allowed." });
  }
  const parsedOrigin = new URL(origin);
  const originAllowed = configuredOrigin !== undefined
    ? parsedOrigin.origin === configuredOrigin
    : parsedOrigin.host === req.get("Host") && (parsedOrigin.protocol === "https:" ||
      (process.env.NODE_ENV !== "production" && parsedOrigin.protocol === "http:"));
  if (originAllowed === false) return res.status(403).json({ success: false, message: "This sign-in request is not allowed." });
  next();
};

/** Adds the HttpOnly refresh cookie without extending its server-side lifetime. */
function sendRefreshCookie(res: Response, token: string, expiresAt: number): void {
  res.cookie(REFRESH_COOKIE, token, { ...refreshCookieOptions(), maxAge: Math.max(0, expiresAt - Date.now()) });
}

/** Recognizes lock contention separately from an invalid session or an unavailable database. */
function isDatabaseBusy(error: unknown): boolean {
  const code = readFields(error).code ?? readFields(readFields(error).cause).code;
  return typeof code === "string" && /^(SQLITE_BUSY|SQLITE_LOCKED)(_|$)/.test(code);
}

export const startSessionController = asyncHandler(async (req, res) => {
  const { email, password } = readFields(req.body);
  const result = await startSession({ email, password }, readFields(req.cookies)[REFRESH_COOKIE]);
  // Once this browser moves to the modern contract an older cookie must not restore it.
  res.clearCookie("noteland_token", { path: "/" });
  sendRefreshCookie(res, result.refreshToken, result.data.sessionExpiresAt);
  return res.json(new ApiResponse(200, result.data, "Login successful."));
});

export const refreshSessionController = asyncHandler(async (req, res) => {
  const attempt = req.get("X-Noteland-Refresh-Attempt");
  const browser = req.get("X-Noteland-Browser");
  if (isAttemptId(attempt) === false || isAttemptId(browser) === false) {
    return res.status(400).json({ success: false, message: "Invalid refresh request." });
  }

  const cookies = readFields(req.cookies);
  const hasModernCookie = cookies[REFRESH_COOKIE] !== undefined;
  const operation = hasModernCookie
    ? refreshSession(cookies[REFRESH_COOKIE], attempt)
    : restoreLegacySession(req.get("X-Noteland-Modern") === "1" ? undefined : cookies.noteland_token, browser);
  const result = await operation.catch((error: unknown) => {
    if (isDatabaseBusy(error)) return { status: "conflict" } as const;
    throw error;
  });

  if (result.status === "missing") {
    return res.status(401).json({ success: false, code: "SESSION_ENDED", message: "Please sign in again." });
  }
  if (result.status === "conflict") {
    return res.status(409).json({ success: false, code: "REFRESH_CONFLICT", message: "A refresh is already in progress." });
  }
  if (result.status === "legacy") return res.json(new ApiResponse(200, { ...result.data, legacy: true }));
  if (result.status === "active") {
    if (result.refreshToken !== null) sendRefreshCookie(res, result.refreshToken, result.data.sessionExpiresAt);
    if (hasModernCookie === false) res.clearCookie("noteland_token", { path: "/" });
    return res.json(new ApiResponse(200, result.data));
  }
  throw new Error("Unexpected refresh result.");
});

export const endSessionController = asyncHandler(async (req, res) => {
  const token = readFields(req.cookies)[REFRESH_COOKIE];
  await endSession(token).catch(async (error: unknown) => {
    if (isDatabaseBusy(error) === false) throw error;
    await new Promise<void>((resolve) => setTimeout(resolve, 100));
    await endSession(token);
  });
  res.clearCookie(REFRESH_COOKIE, refreshCookieOptions());
  res.clearCookie("noteland_token", { path: "/" });
  return res.json(new ApiResponse(200, null, "Logout successful."));
});
