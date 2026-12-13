import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import {
  getAllUserNotes as getAllUserNotesService,
  getNoteById as getNoteByIdService,
  createNote as createNoteService,
  updateNote as updateNoteService,
  setNotePinned as setNotePinnedService,
  deleteNote as deleteNoteService,
} from "../services/notesService.js";

export const getAllUserNotes = async (req, res) => {
  const { search = "" } = req.query;
  if (typeof search !== "string") {
    throw new ApiError(400, "Search must be a single string.");
  }

  const notes = await getAllUserNotesService(req.user.id, search.trim());

  return res
    .status(200)
    .json(new ApiResponse(200, notes, "Notes fetched successfully."));
};

export const getNoteById = asyncHandler(async (req, res) => {
  const note = await getNoteByIdService({
    noteId: req.params.noteId,
    userId: req.user.id,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, note, "Note fetched successfully."));
});

export const createNote = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const { title, content } = req.body;

  if (!title || !content) {
    throw new ApiError(400, "Title and content are required to create a note.");
  }

  const note = await createNoteService({ userId, title, content });

  return res
    .status(201)
    .json(new ApiResponse(201, note, "Note created successfully."));
});

export const updateNote = asyncHandler(async (req, res) => {
  const { noteId } = req.params;

  const { title, content } = req.body;

  if (!noteId) {
    throw new ApiError(400, "Note ID is required.");
  }

  if (!title || !content) {
    throw new ApiError(400, "Title and content are required to update a note.");
  }

  const note = await updateNoteService({
    noteId,
    userId: req.user.id,
    title,
    content,
  });
  return res
    .status(200)
    .json(new ApiResponse(200, note, "Note successfully updated."));
});

export const setNotePinned = asyncHandler(async (req, res) => {
  const note = await setNotePinnedService({
    noteId: req.params.noteId,
    userId: req.user.id,
    pinned: req.body?.pinned,
  });

  const message = note.pinned === true ? "Note pinned." : "Note unpinned.";
  return res.status(200).json(new ApiResponse(200, note, message));
});

export const deleteNote = asyncHandler(async (req, res) => {
  const { noteId } = req.params;

  if (!noteId) {
    throw new ApiError(400, "Note ID is required.");
  }

  await deleteNoteService({
    noteId,
    userId: req.user.id,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Note deleted successfully."));
});
