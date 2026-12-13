import {
  getAllByUserId as getAllByUserIdRepository,
  getByIdForUser,
  createNote as createNoteRepository,
  updateNote as updateNoteRepository,
  setNotePinned as setNotePinnedRepository,
  deleteNote as deleteNoteRepository,
} from "../repositories/notesRepository.js";
import ApiError from "../utils/ApiError.js";

export const getAllUserNotes = async (userId, search) => {
  if (!userId) {
    throw new ApiError(
      401,
      "Unauthorized. You're not allowed to view your notes.",
    );
  }
  return getAllByUserIdRepository(userId, search);
};

/**
 * Parses the positive integer ID from a note route.
 * @param {string} noteId - The note route parameter.
 * @returns {number} The validated ID.
 * @throws {ApiError} If the ID cannot identify a note.
 */
function parseNoteId(noteId) {
  if (typeof noteId !== "string" || /^\d+$/.test(noteId) === false) {
    throw new ApiError(400, "Invalid note ID.");
  }

  const id = Number(noteId);
  if (Number.isSafeInteger(id) === false || id < 1) {
    throw new ApiError(400, "Invalid note ID.");
  }
  return id;
}

export const getNoteById = async ({ noteId, userId }) => {
  const note = await getByIdForUser({ noteId: parseNoteId(noteId), userId });
  if (!note) throw new ApiError(404, "Note not found.");

  return note;
};

export const createNote = async ({ userId, title, content }) => {
  if (!userId) {
    throw new ApiError(
      401,
      "Unauthorized. You're not allowed to create a note.",
    );
  }

  const note = await createNoteRepository({
    title,
    content,
    userId,
  });

  if (!note) {
    throw new ApiError(
      500,
      "Unable to save the note in our database. Please try again.",
    );
  }

  return note;
};

export const updateNote = async ({ noteId, userId, title, content }) => {
  if (!userId) {
    throw new ApiError(
      401,
      "Unauthorized. You're not allowed to update a note.",
    );
  }

  if (!noteId) {
    throw new ApiError(400, "Note ID is required.");
  }

  const note = await updateNoteRepository({
    noteId,
    userId,
    title,
    content,
  });

  if (!note) {
    throw new ApiError(
      404,
      "Note not found or you're not authorized to update it.",
    );
  }

  return note;
};

/**
 * Updates the authenticated user's note pin state.
 * @param {{noteId: string, userId: number, pinned: unknown}} values - Route ID, owner, and requested pin state.
 * @returns {Promise<{id: number, pinned: boolean}>} The saved pin state.
 * @throws {ApiError} For invalid input or when the user does not own the note.
 */
export const setNotePinned = async ({ noteId, userId, pinned }) => {
  const id = parseNoteId(noteId);
  if (typeof pinned !== "boolean") {
    throw new ApiError(400, "Pinned must be a boolean.");
  }

  const note = await setNotePinnedRepository({ noteId: id, userId, pinned });
  if (note === undefined) throw new ApiError(404, "Note not found.");

  return note;
};

export const deleteNote = async ({ noteId, userId }) => {
  if (!userId) {
    throw new ApiError(
      401,
      "Unauthorized. You're not allowed to delete a note.",
    );
  }

  if (!noteId) {
    throw new ApiError(400, "Note ID is required.");
  }

  const deletedNote = await deleteNoteRepository({
    noteId,
    userId,
  });

  if (!deletedNote) {
    throw new ApiError(
      404,
      "Note not found or you're not authorized to delete it.",
    );
  }

  return deletedNote;
};
