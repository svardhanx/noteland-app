import type { Note, NoteDetails, Task } from "../types";

/**
 * Narrows external data to an object whose fields can be inspected.
 * @param value - The value to inspect.
 * @returns Whether the value is a non-null object.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Reads the optional text message from an API response or error.
 * @param value - The response or caught error.
 * @returns The message if it is a string.
 */
export function getMessage(value: unknown): string | undefined {
  return isRecord(value) && typeof value.message === "string" ? value.message : undefined;
}

/**
 * Checks the shared fields used in note cards and note details.
 * @param note - The note received from the API.
 * @returns Whether the note contains the required fields.
 */
export function isNote(note: unknown): note is Note & Record<string, unknown> {
  return (
    isRecord(note) &&
    typeof note.id === "number" &&
    Number.isSafeInteger(note.id) &&
    typeof note.title === "string" &&
    typeof note.content === "string" &&
    typeof note.pinned === "boolean"
  );
}

/**
 * Checks the note fields and validates every task against the owning note.
 * @param note - The note details received from the API.
 * @returns Whether the note details and tasks can be rendered.
 */
export function isNoteDetails(note: unknown): note is NoteDetails {
  return isNote(note) && Array.isArray(note.tasks) && note.tasks.every(
    (task: unknown): task is Task =>
      isRecord(task) &&
      typeof task.id === "number" &&
      Number.isSafeInteger(task.id) &&
      task.noteId === note.id &&
      typeof task.taskName === "string" &&
      (typeof task.completed === "boolean" || task.completed === null),
  );
}
