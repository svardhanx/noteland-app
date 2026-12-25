import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/libsql/migrator";
import express, { type NextFunction, type Response as ExpressResponse } from "express";
import cookieParser from "cookie-parser";
import type { ApiRequest } from "../src/utils/http.js";
import ApiError from "../src/utils/ApiError.js";

await test("the notes API preserves search, ordering, tasks, and account scoping", async (context) => {
  process.env.TURSO_DATABASE_URL = "file::memory:";
  process.env.TOKEN_SECRET = "notes-test-secret";
  process.env.TOKEN_EXPIRY = "1h";

  const { default: db, client } = await import("../src/db/db.js");
  context.after(() => client.close());
  await migrate(db, {
    migrationsFolder: fileURLToPath(new URL("../drizzle/", import.meta.url)),
  });

  const { default: authRouter } = await import("../src/routes/authRoutes.js");
  const { default: notesRouter } = await import("../src/routes/notesRoutes.js");
  const { default: tasksRouter } = await import("../src/routes/tasksRoutes.js");
  const app = express();
  app.use(cookieParser(), express.json());
  app.use("/auth", authRouter);
  app.use("/notes", notesRouter, tasksRouter);
  app.use((error: unknown, _request: ApiRequest, response: ExpressResponse<{ message: string }>, next: NextFunction): void => {
    if (response.headersSent || error instanceof ApiError === false) return next(error);
    response.status(error.statusCode).json({ message: error.message });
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
  const baseUrl = `http://127.0.0.1:${address.port}`;

  /**
   * Sends an API request and checks its status.
   * @param path - Route on the isolated server.
   * @param status - Expected status code.
   * @param options - Optional method, JSON body, and session cookie.
   * @returns The checked HTTP response.
   */
  async function request(
    path: string,
    status: number,
    { method = "GET", body, cookie }: { method?: string; body?: object; cookie?: string } = {},
  ): Promise<Response> {
    const headers = new Headers();
    if (body !== undefined) headers.set("Content-Type", "application/json");
    if (cookie !== undefined) headers.set("Cookie", cookie);
    const response = await fetch(`${baseUrl}${path}`, {
      method, headers, body: JSON.stringify(body),
    });
    assert.equal(response.status, status, await response.clone().text());
    return response;
  }

  /**
   * Reads the data field of a successful response for assertion.
   * @param response - Response from the isolated server.
   * @returns The untrusted response payload.
   */
  async function readData(response: Response): Promise<unknown> {
    const payload: unknown = await response.json();
    assert(typeof payload === "object" && payload !== null && "data" in payload);
    return payload.data;
  }

  /**
   * Registers and signs in a test account.
   * @param name - Test account name.
   * @returns The cookie for authenticated requests.
   */
  async function signIn(name: string): Promise<string> {
    const password = name === "owner" ? [...Buffer.from("test-password")] : "test-password";
    const credentials = { email: `${name}@example.com`, password };
    await request("/auth/v1/register", 201, { method: "POST", body: { name, ...credentials } });
    const login = await request("/auth/v1/login", 200, { method: "POST", body: credentials });
    const header = login.headers.get("set-cookie");
    assert(header !== null);
    const [cookie] = header.split(";", 1);
    assert(cookie !== undefined);
    return cookie;
  }

  const cookie = await signIn("owner");
  const otherCookie = await signIn("visitor");
  await request("/notes", 401);
  await request("/notes", 400, { method: "POST", body: {}, cookie });

  const first = { id: 1, title: "Garden seeds", content: "Plant herbs", pinned: false, userId: 1 };
  const second = { id: 2, title: "Garden tools", content: "Clean tools", pinned: false, userId: 1 };
  for (const { title, content, ...fields } of [first, second]) {
    const response = await request("/notes", 201, { method: "POST", body: { title, content }, cookie });
    assert.deepEqual(await readData(response), { title, content, ...fields });
  }

  const firstWithTasks = { ...first, tasks: [] };
  const secondWithTasks = { ...second, tasks: [] };
  assert.deepEqual(await readData(await request("/notes", 200, { cookie })), [firstWithTasks, secondWithTasks]);
  assert.deepEqual(await readData(await request("/notes?search=%20gard%20seed%20", 200, { cookie })), [firstWithTasks]);
  assert.deepEqual(await readData(await request("/notes?search=!!!", 200, { cookie })), []);
  assert.deepEqual(await readData(await request("/notes?search=gard", 200, { cookie: otherCookie })), []);
  await request("/notes?search=gard&search=seed", 400, { cookie });

  await request("/notes/1.0", 400, { cookie });
  assert.deepEqual(await readData(await request("/notes/01", 200, { cookie })), firstWithTasks);
  await request("/notes/1", 404, { cookie: otherCookie });
  await request("/notes/99", 404, { cookie });
  await request("/notes/1.0/pin", 400, { method: "PATCH", body: { pinned: true }, cookie });
  await request("/notes/1/pin", 400, { method: "PATCH", body: { pinned: "true" }, cookie });
  await request("/notes/1/pin", 404, { method: "PATCH", body: { pinned: true }, cookie: otherCookie });

  for (const [id, pinned] of [[2, true], [1, true], [1, false]] as const) {
    const response = await request(`/notes/${id}/pin`, 200, { method: "PATCH", body: { pinned }, cookie });
    assert.deepEqual(await readData(response), { id, pinned });
    const bothPinned = id === 1 && pinned === true;
    const pinnedSecond = { ...secondWithTasks, pinned: true };
    const ordered = bothPinned ? [{ ...firstWithTasks, pinned: true }, pinnedSecond] : [pinnedSecond, firstWithTasks];
    assert.deepEqual(await readData(await request("/notes?search=gard", 200, { cookie })), ordered);
  }

  await request("/notes/1/tasks", 400, { method: "POST", body: {}, cookie });
  await request("/notes/1/tasks", 404, { method: "POST", body: { taskName: "Water" }, cookie: otherCookie });
  const task = { id: 1, noteId: 1, taskName: "Water", completed: false };
  assert.deepEqual(await readData(await request("/notes/1.0/tasks", 201, {
    method: "POST", body: { taskName: task.taskName }, cookie,
  })), task);
  await request("/notes/1/tasks/1", 400, { method: "PATCH", body: { completed: 1 }, cookie });
  await request("/notes/1/tasks/1", 404, { method: "PATCH", body: { completed: true }, cookie: otherCookie });
  await request("/notes/2/tasks/1", 404, { method: "PATCH", body: { completed: true }, cookie });
  const completedTask = { ...task, completed: true };
  assert.deepEqual(await readData(await request("/notes/1/tasks/1.0", 200, {
    method: "PATCH", body: { completed: true }, cookie,
  })), completedTask);

  await client.execute({
    sql: "UPDATE tasks SET completed = NULL WHERE id = ?",
    args: [task.id],
  });
  assert.deepEqual(await readData(await request("/notes/1", 200, { cookie })), {
    ...first,
    tasks: [{ ...completedTask, completed: null }],
  });
  await request("/notes/1/tasks/1", 200, { method: "PATCH", body: { completed: true }, cookie });

  const changes = { title: "Window box", content: "Add soil" };
  await request("/notes/1", 400, { method: "PUT", body: { title: changes.title }, cookie });
  await request("/notes/1", 404, { method: "PUT", body: changes, cookie: otherCookie });
  const updated = { ...first, ...changes };
  assert.deepEqual(await readData(await request("/notes/1.0", 200, { method: "PUT", body: changes, cookie })), updated);
  assert.deepEqual(await readData(await request("/notes/1", 200, { cookie })), { ...updated, tasks: [completedTask] });
  assert.deepEqual(await readData(await request("/notes?search=herbs", 200, { cookie })), []);
  await request("/notes/1", 404, { method: "DELETE", cookie: otherCookie });
  assert.equal(await readData(await request("/notes/1.0", 200, { method: "DELETE", cookie })), null);
  await request("/notes/1", 404, { cookie });
  await request("/notes/1", 404, { method: "DELETE", cookie });

  const coerced = await request("/notes", 201, {
    method: "POST", body: { title: 42, content: true }, cookie,
  });
  assert.deepEqual(await readData(coerced), {
    id: 3, title: "42.0", content: "1.0", pinned: false, userId: 1,
  });
});
