import { useEffect, useState } from "react";
import NoteCard from "./NoteCard";
import NewNote from "./NewNote";
import NewNoteIcon from "./NewNoteIcon";
import { Skeleton } from "@mui/material";
import { useAuthStore } from "../store/authStore";
import { apiEndPoints } from "../utils/apiEndpoints";
import type { Note } from "../types";
import { isNote, isRecord } from "../utils/response";
import { authenticatedFetch } from "../utils/authenticatedFetch";

type NotesRequest = { search?: string; signal: AbortSignal };
type SearchResult =
  | { notes: Note[]; error?: never }
  | { notes?: never; error: true };

/**
 * Fetches and validates the list of notes for the current query.
 * @param options - Optional search text and the request's abort signal.
 * @returns The notes returned by the API.
 * @throws {Error} If the request or the response validation fails.
 */
async function requestNotes({ search, signal }: NotesRequest): Promise<Note[]> {
  const url = search
    ? `${apiEndPoints.GET_USER_NOTES}?${new URLSearchParams({ search })}`
    : apiEndPoints.GET_USER_NOTES;
  const response = await authenticatedFetch(url, { signal });
  if (!response.ok) throw new Error(`Failed request: ${response.status}`);

  const result: unknown = await response.json();
  if (
    !isRecord(result) ||
    result.success !== true ||
    !Array.isArray(result.data)
  ) {
    throw new Error("Invalid notes response.");
  }
  const notes: unknown[] = result.data;
  if (!notes.every(isNote)) {
    throw new Error("Invalid note in list response.");
  }
  return notes;
}

const NotesList = () => {
  const [allNotes, setAllNotes] = useState<Note[]>([]);
  const [notesLoading, setNotesLoading] = useState(true);
  const [newNoteOpen, setNewNoteOpen] = useState(false);
  const [listRevision, setListRevision] = useState(0);
  const [search, setSearch] = useState("");
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const query = search.trim();

  useEffect(() => {
    const controller = new AbortController();

    async function loadNotes(): Promise<void> {
      setNotesLoading(true);
      try {
        const notes = await requestNotes({ signal: controller.signal });
        if (!controller.signal.aborted) setAllNotes(notes);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Error fetching notes", error);
          setAllNotes([]);
        }
      } finally {
        if (!controller.signal.aborted) setNotesLoading(false);
      }
    }

    loadNotes();
    return () => controller.abort();
  }, [listRevision]);

  useEffect(() => {
    if (!query) return;

    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      try {
        const notes = await requestNotes({
          search: query,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setSearchResult({ notes });
      } catch {
        if (!controller.signal.aborted) setSearchResult({ error: true });
      }
    }, 300);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [query, listRevision]);

  const notes = query ? searchResult?.notes : allNotes;
  const loading = query ? !searchResult : notesLoading;

  return (
    <div className="w-full p-4">
      <section className="flex items-center w-full">
        <input
          id="search"
          type="search"
          aria-label="Search notes by title or content"
          placeholder="Search notes"
          value={search}
          onChange={(event) => {
            const value = event.target.value;
            if (value.trim() !== query) setSearchResult(null);
            setSearch(value);
          }}
          className="mb-4 w-full rounded-md bg-white px-3 py-2 text-black"
        />
      </section>
      {notes !== undefined && notes.length > 0 ? (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-5"
          data-component="all-notes"
        >
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onPinSaved={() => setListRevision((revision) => revision + 1)}
            />
          ))}
        </div>
      ) : loading ? (
        <div className="flex items-center gap-3 flex-wrap">
          {Array.from({ length: 19 }, () => crypto.randomUUID()).map((k) => {
            return (
              <Skeleton
                key={k}
                variant="rounded"
                width={210}
                height={120}
                className="grow"
              />
            );
          })}
        </div>
      ) : query ? (
        <p className="text-white" role="status">
          {searchResult?.error
            ? "Could not search notes."
            : "No matching notes found."}
        </p>
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 flex-auto">
          <img src="/folder.png" alt="Folder Image" className="w-87 h-87" />
          <h3 className="text-white">No notes found</h3>
          <p className="text-white">
            Add some notes by clicking the New Note Icon.
          </p>
        </div>
      )}
      <NewNote
        open={newNoteOpen}
        onClose={() => setNewNoteOpen(false)}
        onCreated={() => setListRevision((revision) => revision + 1)}
      />
      {!newNoteOpen && <NewNoteIcon onOpen={() => setNewNoteOpen(true)} />}
    </div>
  );
};

const AllNotes = () => {
  const userLoggedIn = useAuthStore((s) => s.userLoggedIn);
  const authChecked = useAuthStore((s) => s.authChecked);

  if (authChecked === false) {
    return (
      <div
        className="flex flex-col gap-4 items-center justify-center w-full"
        role="status"
      >
        <Skeleton
          variant="rounded"
          sx={{
            width: "21.75rem",
            maxWidth: "100%",
            height: "auto",
            aspectRatio: "1",
            bgcolor: "rgba(255, 255, 255, 0.2)",
            borderRadius: "0.5rem",
          }}
        />
        <p className="text-white font-bold text-lg">Loading...</p>
      </div>
    );
  }

  if (userLoggedIn) return <NotesList />;

  return (
    <div className="flex flex-col gap-4 items-center justify-center w-full">
      <img src="/folder.png" alt="Folder Image" className="w-87 h-87" />

      <p className="text-white font-bold text-lg">Login to add notes</p>
    </div>
  );
};

export default AllNotes;
