import { Router } from "express";
import {
  getAllUserNotes,
  getNoteById,
  createNote,
  deleteNote,
  updateNote,
  setNotePinned,
} from "../controller/notesController.js";
import verifyJWT from "../middleware/authMiddleware.js";

const notesRouter = Router();

notesRouter.get("/", verifyJWT, getAllUserNotes);
notesRouter.get("/:noteId", verifyJWT, getNoteById);
notesRouter.post("/", verifyJWT, createNote);
notesRouter.put("/:noteId", verifyJWT, updateNote);
notesRouter.patch("/:noteId/pin", verifyJWT, setNotePinned);
notesRouter.delete("/:noteId", verifyJWT, deleteNote);

export default notesRouter;
