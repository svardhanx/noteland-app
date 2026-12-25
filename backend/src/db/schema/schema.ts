import { sqliteTable, integer, text, numeric, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const users = sqliteTable("users", {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text().notNull(),
  email: text().notNull(),
  password: text().notNull(),
  isLoggedIn: integer("is_logged_in").default(0),
  createdAt: numeric("created_at").default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: numeric("updated_at").default(sql`(CURRENT_TIMESTAMP)`),
});

export const authSessions = sqliteTable("auth_sessions", {
  id: text().primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  refreshDigest: text("refresh_digest").notNull(),
  migrationKey: text("migration_key").unique(),
  createdAt: integer("created_at").notNull(),
  expiresAt: integer("expires_at").notNull(),
  revokedAt: integer("revoked_at"),
}, (session) => [index("auth_sessions_expiry_idx").on(session.expiresAt)]);

export const refreshRotations = sqliteTable("refresh_rotations", {
  previousDigest: text("previous_digest").primaryKey(),
  sessionId: text("session_id").notNull().references(() => authSessions.id, { onDelete: "cascade" }),
  nextDigest: text("next_digest").notNull(),
  attemptDigest: text("attempt_digest").notNull(),
  rotatedAt: integer("rotated_at").notNull(),
}, (rotation) => [index("refresh_rotations_session_idx").on(rotation.sessionId, rotation.nextDigest)]);

export const notes = sqliteTable("notes", {
  id: integer().primaryKey({ autoIncrement: true }),
  title: text().notNull(),
  content: text().notNull(),
  pinned: integer({ mode: "boolean" }).notNull().default(false),
  userId: integer("user_id").references(() => users.id, {
    onDelete: "cascade",
  }),
});

export const tasks = sqliteTable("tasks", {
  id: integer().primaryKey({ autoIncrement: true }),
  noteId: integer("note_id").references(() => notes.id, {
    onDelete: "cascade",
  }),
  taskName: text("task_name").notNull(),
  completed: integer({ mode: "boolean" }).default(false),
});
