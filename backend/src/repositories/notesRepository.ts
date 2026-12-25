import db from "../db/db.js";
import { notes } from "../db/schema/schema.js";
import { and, asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import type { Task } from "./tasksRepository.js";

export type Note = typeof notes.$inferSelect;
type NewNote = typeof notes.$inferInsert;
export type NoteWithTasks = Note & { tasks: Task[] };
export type NotePin = Pick<Note, "id" | "pinned">;
type NoteOwner<RouteId> = { noteId: RouteId; userId: number };
type NoteText = { title: NewNote["title"] | SQL; content: NewNote["content"] | SQL };

export const existsForUser = async ({ noteId, userId }: NoteOwner<string>): Promise<boolean> => {
  const result = await db
    .select({ id: notes.id })
    .from(notes)
    .where(and(eq(notes.id, Number(noteId)), eq(notes.userId, Number(userId))))
    .limit(1);

  return result.length > 0;
};

export const getAllByUserId = async (userId: number, search = ""): Promise<NoteWithTasks[]> => {
  const terms = search.match(/[\p{L}\p{N}\p{Co}][\p{L}\p{N}\p{Co}\p{M}]*/gu);
  if (search !== "" && terms === null) return [];

  const match = terms?.map((term) => `"${term}"*`).join(" AND ");

  return db.query.notes.findMany({
    where: (notes) =>
      and(
        eq(notes.userId, userId),
        match !== undefined
          ? inArray(
              notes.id,
              sql`(SELECT rowid FROM notes_fts WHERE notes_fts MATCH ${match})`,
            )
          : undefined,
      ),
    orderBy: [desc(notes.pinned), asc(notes.id)],
    with: { tasks: true },
  });
};

export const getByIdForUser = ({ noteId, userId }: NoteOwner<number>): PromiseLike<NoteWithTasks | undefined> =>
  db.query.notes.findFirst({
    where: and(eq(notes.id, noteId), eq(notes.userId, userId)),
    with: { tasks: true },
  });

export const createNote = async ({ title, content, userId }: NoteText & Pick<NewNote, "userId">): Promise<Note | undefined> => {
  const result = await db
    .insert(notes)
    .values({
      title,
      content,
      userId,
    })
    .returning();

  return result[0];
};

export const updateNote = async ({ noteId, userId, title, content }: NoteOwner<string> & NoteText): Promise<Note | undefined> => {
  const result = await db
    .update(notes)
    .set({ title, content })
    .where(and(eq(notes.id, Number(noteId)), eq(notes.userId, Number(userId))))
    .returning();

  return result[0];
};

/**
 * Sets the pin flag for a note owned by the given user.
 * @param {{noteId: number, userId: number, pinned: boolean}} values - Note, owner, and requested pin state.
 * @returns {Promise<{id: number, pinned: boolean} | undefined>} The updated pin state, if the note belongs to the user.
 */
export const setNotePinned = async ({ noteId, userId, pinned }: NoteOwner<number> & Pick<Note, "pinned">): Promise<NotePin | undefined> => {
  const [note] = await db
    .update(notes)
    .set({ pinned })
    .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
    .returning({ id: notes.id, pinned: notes.pinned });

  return note;
};

export const deleteNote = async ({ noteId, userId }: NoteOwner<string>): Promise<Note | undefined> => {
  const result = await db
    .delete(notes)
    .where(and(eq(notes.id, Number(noteId)), eq(notes.userId, Number(userId))))
    .returning();

  return result[0];
};
