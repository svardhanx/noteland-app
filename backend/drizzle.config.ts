import "dotenv/config";
import { defineConfig } from "drizzle-kit";

const url = process.env.TURSO_DATABASE_URL;

export default defineConfig({
  schema: "./src/db/schema/schema.ts",
  out: "./drizzle",
  dialect: "turso",
  dbCredentials: url === undefined ? undefined : {
    url,
    authToken: process.env.TURSO_AUTH_TOKEN,
  },
});
