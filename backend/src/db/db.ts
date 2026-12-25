import { drizzle } from "drizzle-orm/libsql";
import { createClient, LibsqlError } from "@libsql/client";
import dotenv from "dotenv";

import * as schema from "./schema/index.js";

dotenv.config();

const url = process.env.TURSO_DATABASE_URL;
if (url === undefined) {
  throw new LibsqlError("The URL 'undefined' is not in a valid format", "URL_INVALID");
}

const client = createClient({
  url,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const db = drizzle(client, {
  schema,
});

export { client };

export default db;
