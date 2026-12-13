import db from "../db/db.js";
import { notes } from "../db/schema/schema.js";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";

export const existsForUser = async ({ noteId, userId }) => {
  const result = await db
    .select({ id: notes.id })
    .from(notes)
    .where(and(eq(notes.id, Number(noteId)), eq(notes.userId, Number(userId))))
    .limit(1);

  return result.length > 0;
};

export const getAllByUserId = async (userId, search = "") => {
  const terms = search.match(/[\p{L}\p{N}\p{Co}][\p{L}\p{N}\p{Co}\p{M}]*/gu);
  if (search && !terms) return [];

  const match = terms?.map((term) => `"${term}"*`).join(" AND ");

  return db.query.notes.findMany({
    where: (notes) =>
      and(
        eq(notes.userId, userId),
        match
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

export const getByIdForUser = ({ noteId, userId }) =>
  db.query.notes.findFirst({
    where: and(eq(notes.id, noteId), eq(notes.userId, userId)),
    with: { tasks: true },
  });

export const createNote = async ({ title, content, userId }) => {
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

export const updateNote = async ({ noteId, userId, title, content }) => {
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
export const setNotePinned = async ({ noteId, userId, pinned }) => {
  const [note] = await db
    .update(notes)
    .set({ pinned })
    .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
    .returning({ id: notes.id, pinned: notes.pinned });

  return note;
};

export const deleteNote = async ({ noteId, userId }) => {
  const result = await db
    .delete(notes)
    .where(and(eq(notes.id, Number(noteId)), eq(notes.userId, Number(userId))))
    .returning();

  return result[0];
};
