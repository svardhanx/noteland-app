import assert from "node:assert/strict";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import cookieParser from "cookie-parser";
import { migrate } from "drizzle-orm/libsql/migrator";
import express from "express";

test("signed-in users can read and update their own profile", async (context) => {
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
  app.use((error, _request, response, next) => {
    if (response.headersSent) return next(error);
    response.status(error.statusCode ?? 500).json({ message: error.message });
  });

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => new Promise((resolve) => server.close(resolve)));
  const authUrl = `http://127.0.0.1:${server.address().port}/auth`;
  const password = "profile-test-password";

  /**
   * Sends a request to an auth route on the isolated test server.
   * @param {string} path - Route suffix within the auth router.
   * @param {{method?: string, body?: object, cookie?: string}} [options] - Request method, optional JSON, and session cookie.
   * @returns {Promise<Response>} The auth router's HTTP response.
   */
  function request(path, { method = "GET", body, cookie } = {}) {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (cookie !== undefined) headers.Cookie = cookie;
    return fetch(`${authUrl}${path}`, {
      method, headers, body: JSON.stringify(body),
    });
  }

  const firstEmail = "alex@example.com";
  const otherEmail = "jordan@example.com";
  for (const [name, email] of [["Alex", firstEmail], ["Jordan", otherEmail]]) {
    const response = await request("/register", {
      method: "POST",
      body: { name, email, password },
    });
    assert.equal(response.status, 201, await response.text());
  }

  const login = await request("/login", {
    method: "POST", body: { email: firstEmail, password },
  });
  assert.equal(login.status, 200);
  const { data: loggedInUser } = await login.json();
  assert.deepEqual(Object.keys(loggedInUser).sort(), [
    "createdAt", "email", "id", "isLoggedIn", "name", "updatedAt",
  ]);
  const cookie = login.headers.get("set-cookie").split(";", 1)[0];

  for (const visitorCookie of [undefined, "noteland_token=invalid"]) {
    const session = await request("/session", { cookie: visitorCookie });
    assert.equal(session.status, 200);
    assert.equal(session.headers.get("cache-control"), "no-store");
    assert.equal((await session.json()).data, null);
  }

  const signedInSession = await request("/session", { cookie });
  assert.equal(signedInSession.status, 200);
  assert.deepEqual((await signedInSession.json()).data, { id: 1 });

  const initial = await request("/me", { cookie });
  assert.equal(initial.status, 200);
  assert.equal((await initial.json()).data.email, firstEmail);
  assert.equal((await request("/me")).status, 401);
  assert.equal((await request("/me", { method: "PATCH", body: {} })).status, 401);

  const invalidProfiles = [
    { name: "  ", email: firstEmail },
    { name: "Alex", email: 42 },
    { name: "Alex", email: "invalid" },
  ];
  for (const body of invalidProfiles) {
    const invalidUpdate = await request("/me", { method: "PATCH", cookie, body });
    assert.equal(invalidUpdate.status, 400);
  }

  const duplicate = await request("/me", {
    method: "PATCH", cookie, body: { name: "Alex", email: otherEmail },
  });
  assert.equal(duplicate.status, 409);

  const updatedEmail = "alex.updated@example.com";
  const update = await request("/me", {
    method: "PATCH",
    cookie,
    body: { id: 2, name: " Alex Updated ", email: ` ${updatedEmail} ` },
  });
  assert.equal(update.status, 200);
  const { data: saved } = await update.json();
  assert.deepEqual(saved, { id: 1, name: "Alex Updated", email: updatedEmail });

  const current = await request("/me", { cookie });
  assert.equal(current.status, 200);
  const { data: profile } = await current.json();
  assert.equal(profile.name, saved.name);
  assert.equal(profile.email, saved.email);
  assert.equal("password" in profile, false);

  assert.equal((await request("/logout", { method: "POST", cookie })).status, 200);
  const oldLogin = await request("/login", {
    method: "POST", body: { email: firstEmail, password },
  });
  assert.equal(oldLogin.status, 401);

  for (const email of [updatedEmail, otherEmail]) {
    const response = await request("/login", { method: "POST", body: { email, password } });
    assert.equal(response.status, 200);
  }
});
