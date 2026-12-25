import assert from "node:assert/strict";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import cookieParser from "cookie-parser";
import { migrate } from "drizzle-orm/libsql/migrator";
import express, { type NextFunction, type Response as ExpressResponse } from "express";
import { readFields, type ApiRequest } from "../src/utils/http.js";

await test("signed-in users can read and update their own profile", async (context) => {
  process.env.TURSO_DATABASE_URL = "file::memory:";
  process.env.TOKEN_SECRET = "profile-test-secret";
  process.env.TOKEN_EXPIRY = "1h";

  const { default: db, client } = await import("../src/db/db.js");
  context.after(() => client.close());
  await migrate(db, {
    migrationsFolder: fileURLToPath(new URL("../drizzle/", import.meta.url)),
  });

  const { default: authRouter } = await import("../src/routes/authRoutes.js");
  const app = express();
  app.use(cookieParser());
  app.use(express.json());
  app.use("/auth", authRouter);
  app.use((error: unknown, _request: ApiRequest, response: ExpressResponse<{ message: unknown }>, next: NextFunction): void => {
    if (response.headersSent) return next(error);
    const { statusCode, message } = readFields(error);
    response.status(typeof statusCode === "number" ? statusCode : 500).json({ message });
  });

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error === undefined) resolve();
      else reject(error);
    });
  }));
  const address = server.address();
  assert(address !== null && typeof address === "object");
  const authUrl = `http://127.0.0.1:${address.port}/auth`;
  const password = "profile-test-password";

  /**
   * Sends a request to an auth route on the isolated test server.
   * @param {string} path - Route suffix within the auth router.
   * @param {{method?: string, body?: object, cookie?: string}} [options] - Request method, optional JSON, and session cookie.
   * @returns {Promise<Response>} The auth router's HTTP response.
   */
  function request(
    path: string,
    { method = "GET", body, cookie }: { method?: string; body?: object; cookie?: string } = {},
  ): Promise<Response> {
    const headers = new Headers();
    if (body !== undefined) headers.set("Content-Type", "application/json");
    if (cookie !== undefined) headers.set("Cookie", cookie);
    return fetch(`${authUrl}${path}`, {
      method, headers, body: JSON.stringify(body),
    });
  }

  /**
   * Reads the untrusted data field for an assertion.
   * @param response - The response from the auth router.
   * @returns The response payload's data field.
   */
  async function readData(response: Response): Promise<unknown> {
    const payload: unknown = await response.json();
    assert(typeof payload === "object" && payload !== null && "data" in payload);
    return payload.data;
  }

  const firstEmail = "alex@example.com";
  const otherEmail = "jordan@example.com";
  for (const [name, email] of [["Alex", firstEmail], ["Jordan", otherEmail]]) {
    const response = await request("/v1/register", {
      method: "POST",
      body: { name, email, password },
    });
    assert.equal(response.status, 201, await response.text());
  }

  const login = await request("/v1/login", {
    method: "POST", body: { email: firstEmail, password },
  });
  assert.equal(login.status, 200);
  const loggedInUser = await readData(login);
  assert(typeof loggedInUser === "object" && loggedInUser !== null);
  assert.deepEqual(Object.keys(loggedInUser).sort(), [
    "createdAt", "email", "id", "isLoggedIn", "name", "updatedAt",
  ]);
  const header = login.headers.get("set-cookie");
  assert(header !== null);
  const [cookie] = header.split(";", 1);
  assert(cookie !== undefined);

  for (const visitorCookie of [undefined, "noteland_token=invalid"]) {
    const session = await request("/v1/session", { cookie: visitorCookie });
    assert.equal(session.status, 200);
    assert.equal(session.headers.get("cache-control"), "no-store");
    assert.equal(await readData(session), null);
  }

  const signedInSession = await request("/v1/session", { cookie });
  assert.equal(signedInSession.status, 200);
  assert.deepEqual(await readData(signedInSession), { id: 1 });

  const initial = await request("/v1/me", { cookie });
  assert.equal(initial.status, 200);
  assert.equal(readFields(await readData(initial)).email, firstEmail);
  assert.equal((await request("/v1/me")).status, 401);
  assert.equal((await request("/v1/me", { method: "PATCH", body: {} })).status, 401);

  const invalidProfiles = [
    { name: "  ", email: firstEmail },
    { name: "Alex", email: 42 },
    { name: "Alex", email: "invalid" },
  ];
  for (const body of invalidProfiles) {
    const invalidUpdate = await request("/v1/me", { method: "PATCH", cookie, body });
    assert.equal(invalidUpdate.status, 400);
  }

  const duplicate = await request("/v1/me", {
    method: "PATCH", cookie, body: { name: "Alex", email: otherEmail },
  });
  assert.equal(duplicate.status, 409);

  const updatedEmail = "alex.updated@example.com";
  const update = await request("/v1/me", {
    method: "PATCH",
    cookie,
    body: { id: 2, name: " Alex Updated ", email: ` ${updatedEmail} ` },
  });
  assert.equal(update.status, 200);
  const saved = readFields(await readData(update));
  assert.deepEqual(saved, { id: 1, name: "Alex Updated", email: updatedEmail });

  const current = await request("/v1/me", { cookie });
  assert.equal(current.status, 200);
  const profile = readFields(await readData(current));
  assert.equal(profile.name, saved.name);
  assert.equal(profile.email, saved.email);
  assert.equal("password" in profile, false);

  assert.equal((await request("/v1/logout", { method: "POST", cookie })).status, 200);
  const oldLogin = await request("/v1/login", {
    method: "POST", body: { email: firstEmail, password },
  });
  assert.equal(oldLogin.status, 401);

  for (const email of [updatedEmail, otherEmail]) {
    const response = await request("/v1/login", { method: "POST", body: { email, password } });
    assert.equal(response.status, 200);
  }
});
