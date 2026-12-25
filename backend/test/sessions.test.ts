import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import cookieParser from "cookie-parser";
import { migrate } from "drizzle-orm/libsql/migrator";
import express, { type NextFunction, type Request, type Response as ExpressResponse } from "express";
import { readFields } from "../src/utils/http.js";

const MINUTE = 60_000;
const WEEK = 7 * 24 * 60 * MINUTE;
const startedAt = Date.UTC(2026, 11, 1);
const credentials = { email: "sessions@example.com", password: "sessions-test-password" };
type SessionData = { accessToken: string; accessExpiresAt: number; sessionExpiresAt: number; sessionId: string };

/** Reads and checks the modern access token response without relying on the JWT contents. */
async function readSession(response: Response): Promise<SessionData> {
  assert.equal(response.status, 200, response.status === 200 ? undefined : await response.text());
  const data = readFields(readFields(await response.json()).data);
  const { accessToken, sessionId, accessExpiresAt, sessionExpiresAt } = data;
  assert(typeof accessToken === "string" && typeof sessionId === "string");
  assert(typeof accessExpiresAt === "number" && typeof sessionExpiresAt === "number");
  assert.equal(data.refreshToken, undefined);
  assert.equal(response.headers.get("cache-control"), "no-store");
  return { accessToken, sessionId, accessExpiresAt, sessionExpiresAt };
}

/** Gets the cookie pair a browser would send back, excluding expiry and scope attributes. */
function cookieFrom(response: Response, name = "noteland_refresh"): string {
  const cookie = response.headers.getSetCookie().find((value) => value.startsWith(`${name}=`))?.split(";", 1)[0];
  assert(cookie !== undefined && cookie !== `${name}=`);
  return cookie;
}

await test("browser sessions refresh, expire and revoke independently", async (context) => {
  process.env.TURSO_DATABASE_URL = "file::memory:?cache=shared";
  process.env.NODE_ENV = "test";
  process.env.TOKEN_SECRET = "session-test-legacy-secret";
  process.env.AUTH_SESSION_SECRET = "session-test-modern-secret";
  process.env.TOKEN_EXPIRY = "10d";
  delete process.env.AUTH_LEGACY_UNTIL;
  let now = startedAt;
  context.mock.method(Date, "now", () => now);

  const { default: db, client } = await import("../src/db/db.js");
  const { default: authRouter } = await import("../src/routes/authRoutes.js");
  const { default: notesRouter } = await import("../src/routes/notesRoutes.js");
  await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle/", import.meta.url)) });
  const app = express();
  app.use(cookieParser(), express.json());
  app.use("/api/auth", authRouter);
  app.use("/api/notes", notesRouter);
  app.use((error: unknown, _req: Request, res: ExpressResponse, next: NextFunction) => {
    if (res.headersSent) return next(error);
    const { statusCode, message } = readFields(error);
    res.status(typeof statusCode === "number" ? statusCode : 500).json({ message });
  });

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    client.close();
  });
  const address = server.address();
  assert(address !== null && typeof address !== "string");
  const origin = `http://127.0.0.1:${address.port}`;

  /** Submits a request to the same Express routes used by the browser. */
  function request(path: string, {
    cookie, token, body, method = body === undefined ? "GET" : "POST", source = origin, attempt,
    browser = randomUUID(), modernOnly = false,
  }: { cookie?: string; token?: string; body?: object; method?: string; source?: string; attempt?: string;
      browser?: string; modernOnly?: boolean } = {}): Promise<Response> {
    const headers = new Headers();
    if (method === "POST") {
      headers.set("Origin", source);
      headers.set("X-Noteland-Auth", "1");
    }
    if (cookie !== undefined) headers.set("Cookie", cookie);
    if (token !== undefined) headers.set("Authorization", `Bearer ${token}`);
    if (attempt !== undefined) headers.set("X-Noteland-Refresh-Attempt", attempt);
    headers.set("X-Noteland-Browser", browser);
    if (modernOnly) headers.set("X-Noteland-Modern", "1");
    if (body !== undefined) headers.set("Content-Type", "application/json");
    return fetch(`${origin}/api${path}`, { method, headers, body: JSON.stringify(body) });
  }

  /** Simulates a browser's refresh call, preserving the request ID when the response is lost. */
  function refresh(cookie: string, attempt = randomUUID(), browser = randomUUID()): Promise<Response> {
    return request("/auth/v2/refresh", { cookie, method: "POST", attempt, browser });
  }

  const registered = await request("/auth/v1/register", { body: { name: "Test", ...credentials } });
  assert.equal(registered.status, 201);
  assert.equal((await request("/auth/v2/refresh")).status, 404);
  assert.equal((await fetch(`${origin}/api/auth/v2/refresh`, { method: "POST" })).status, 403);
  assert.equal((await request("/auth/v2/refresh", { method: "POST", attempt: randomUUID() })).status, 401);
  assert.equal((await request("/auth/v2/login", { body: credentials, source: "http://different.example" })).status, 403);

  const firstLogin = await request("/auth/v2/login", { body: credentials });
  const laptop = await readSession(firstLogin);
  const laptopCookie = cookieFrom(firstLogin);
  const setCookie = firstLogin.headers.getSetCookie().find((value) => value.startsWith("noteland_refresh="));
  assert.match(setCookie ?? "", /Max-Age=604800.*Path=\/api\/auth.*HttpOnly.*SameSite=Lax/);
  assert.equal(laptop.sessionExpiresAt, startedAt + WEEK);
  assert.equal(laptop.accessExpiresAt, startedAt + 15 * MINUTE);

  now += MINUTE;
  const secondLogin = await request("/auth/v2/login", { body: credentials });
  const phone = await readSession(secondLogin);
  const phoneCookie = cookieFrom(secondLogin);
  assert.notEqual(phone.sessionId, laptop.sessionId);
  assert.notEqual(phoneCookie, laptopCookie);
  assert.equal((await request("/auth/v1/me", { token: phone.accessToken })).status, 200);
  assert.equal((await request("/auth/v1/me", { cookie: phoneCookie })).status, 401);

  now = startedAt + 15 * MINUTE;
  const note = { title: "Write after refresh", content: "This should be created once." };
  const rejected = await request("/notes", { token: laptop.accessToken, body: note });
  assert.equal(rejected.status, 401);
  assert.equal(readFields(await rejected.json()).code, "ACCESS_EXPIRED");
  const unchanged = await request("/notes", { token: phone.accessToken });
  assert.deepEqual(readFields(await unchanged.json()).data, []);

  const attempt = randomUUID();
  const otherAttempt = randomUUID();
  const [firstTab, secondTab] = await Promise.all([refresh(laptopCookie, attempt), refresh(laptopCookie, otherAttempt)]);
  const [firstRefresh, otherRefresh, winningAttempt] = firstTab.ok
    ? [firstTab, secondTab, attempt] as const : [secondTab, firstTab, otherAttempt] as const;
  const rotatedCookie = cookieFrom(firstRefresh);
  const newLaptopToken = await readSession(firstRefresh);
  assert.equal(otherRefresh.status, 409, otherRefresh.status === 409 ? undefined : await otherRefresh.text());
  assert.equal(otherRefresh.headers.getSetCookie().length, 0);
  const competitors = await Promise.all([refresh(laptopCookie), refresh(laptopCookie)]);
  for (const competitor of competitors) {
    assert.equal(competitor.status, 409, competitor.status === 409 ? undefined : await competitor.text());
    assert.equal(competitor.headers.getSetCookie().length, 0);
  }
  const recovered = await refresh(laptopCookie, winningAttempt);
  assert.equal(cookieFrom(recovered), rotatedCookie);
  assert.equal((await readSession(recovered)).sessionExpiresAt, laptop.sessionExpiresAt);
  const tabWithCurrentCookie = await refresh(rotatedCookie);
  assert.equal((await readSession(tabWithCurrentCookie)).sessionId, laptop.sessionId);
  assert.equal(tabWithCurrentCookie.headers.getSetCookie().length, 0);
  assert.equal((await request("/notes", { token: newLaptopToken.accessToken, body: note })).status, 201);
  const saved = await request("/notes", { token: phone.accessToken });
  const notes = readFields(await saved.json()).data;
  assert(Array.isArray(notes));
  assert.equal(notes.length, 1);

  now = startedAt + WEEK - 5 * MINUTE;
  const laptopFinalRefresh = await refresh(rotatedCookie);
  const finalCookie = cookieFrom(laptopFinalRefresh);
  const finalAccess = await readSession(laptopFinalRefresh);
  assert.equal(finalAccess.accessExpiresAt, startedAt + WEEK);
  assert.match(laptopFinalRefresh.headers.get("set-cookie") ?? "", /Max-Age=300/);

  now = startedAt + WEEK;
  const expired = await refresh(finalCookie);
  assert.equal(expired.status, 401);
  assert.equal(readFields(await expired.json()).code, "SESSION_ENDED");
  const phoneRefresh = await refresh(phoneCookie);
  const renewedPhone = await readSession(phoneRefresh);
  assert.equal(renewedPhone.sessionExpiresAt, now + MINUTE);
  assert.equal((await request("/auth/v1/me", { token: renewedPhone.accessToken })).status, 200);

  const logout = await request("/auth/v2/logout", { cookie: phoneCookie, method: "POST" });
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get("set-cookie") ?? "", /noteland_refresh=; Path=\/api\/auth/);
  assert.equal((await request("/auth/v1/me", { token: renewedPhone.accessToken })).status, 401);
  assert.equal((await refresh(cookieFrom(phoneRefresh))).status, 401);

  const legacyLogin = await request("/auth/v1/login", { body: credentials });
  const legacyCookie = cookieFrom(legacyLogin, "noteland_token");
  const ignoredLegacy = await request("/auth/v2/refresh", { method: "POST", cookie: legacyCookie, attempt, modernOnly: true });
  assert.equal(ignoredLegacy.status, 401);
  const compatible = await refresh(legacyCookie);
  assert.equal(readFields(readFields(await compatible.json()).data).legacy, true);
  const signedInAt = now;
  now += 30 * MINUTE;
  process.env.AUTH_LEGACY_UNTIL = new Date(now + WEEK).toISOString();
  const firstBrowser = randomUUID();
  const migrated = await refresh(legacyCookie, randomUUID(), firstBrowser);
  const migratedToken = await readSession(migrated);
  assert.equal(migratedToken.sessionExpiresAt, signedInAt + WEEK);
  assert.equal(cookieFrom(await refresh(legacyCookie, randomUUID(), firstBrowser)), cookieFrom(migrated));
  const separateMigration = await readSession(await refresh(legacyCookie));
  assert.notEqual(separateMigration.sessionId, migratedToken.sessionId);

  const replacement = await request("/auth/v2/login", { cookie: cookieFrom(migrated), body: credentials });
  const replacementAccess = await readSession(replacement);
  assert.notEqual(replacementAccess.sessionId, migratedToken.sessionId);
  assert.equal((await request("/auth/v1/me", { token: migratedToken.accessToken })).status, 401);
  assert.equal((await request("/auth/v1/me", { token: separateMigration.accessToken })).status, 200);
  assert.equal((await refresh(`${cookieFrom(migrated)}; ${legacyCookie}`)).status, 401);

  const replacementCookie = cookieFrom(replacement);
  const recoveryAttempt = randomUUID();
  const brokenDatabase = context.mock.method(client, "transaction", () =>
    Promise.reject(new Error("Test database temporarily unavailable.")));
  const unavailable = await refresh(replacementCookie, recoveryAttempt);
  assert.equal(unavailable.status, 500);
  assert.equal(unavailable.headers.getSetCookie().length, 0);
  brokenDatabase.mock.restore();
  const recoveredAfterOutage = await refresh(replacementCookie, recoveryAttempt);
  assert.equal((await readSession(recoveredAfterOutage)).sessionId, replacementAccess.sessionId);

  now += MINUTE;
  assert.equal((await refresh(replacementCookie)).status, 401);
  assert.equal((await refresh(cookieFrom(recoveredAfterOutage))).status, 401);
  assert.equal((await request("/auth/v1/me", { token: separateMigration.accessToken })).status, 200);

  const raceLogin = await request("/auth/v2/login", { body: credentials });
  const raceAccess = await readSession(raceLogin);
  const raceCookie = cookieFrom(raceLogin);
  const [racingRefresh, racingLogout] = await Promise.all([
    refresh(raceCookie), request("/auth/v2/logout", { cookie: raceCookie, method: "POST" }),
  ]);
  assert.equal(racingLogout.status, 200);
  assert.equal((await request("/auth/v1/me", { token: raceAccess.accessToken })).status, 401);
  assert.equal((await refresh(racingRefresh.ok ? cookieFrom(racingRefresh) : raceCookie)).status, 401);
  assert.equal((await request("/auth/v1/me", { token: separateMigration.accessToken })).status, 200);
});
