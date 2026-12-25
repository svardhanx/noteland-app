import db from "../db/db.js";
import { tasks } from "../db/schema/schema.js";
import { and, eq, type SQL } from "drizzle-orm";

export type Task = typeof tasks.$inferSelect;
type NewTask = typeof tasks.$inferInsert;

export const createTask = async ({ noteId, taskName }: {
  noteId: string;
  taskName: NewTask["taskName"] | SQL;
}): Promise<Task | undefined> => {
  const result = await db
    .insert(tasks)
    .values({
      noteId: Number(noteId),
      taskName,
    })
    .returning();

  return result[0];
};

export const updateTask = async ({ noteId, taskId, completed }: {
  noteId: string;
  taskId: string;
  completed: boolean;
}): Promise<Task | undefined> => {
  const result = await db
    .update(tasks)
    .set({
      completed,
    })
    .where(and(eq(tasks.id, Number(taskId)), eq(tasks.noteId, Number(noteId))))
    .returning();

  return result[0];
};
