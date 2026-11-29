import { useEffect, useState } from "react";
import NoteCard from "./NoteCard";
import { Skeleton } from "@mui/material";
import { requestNotes, useNotesStore } from "../store/notesStore";
import { useAuthStore } from "../store/authStore";

const NotesList = () => {
  const allNotes = useNotesStore((s) => s.allNotes);
  const notesLoading = useNotesStore((s) => s.notesLoading);
  const [search, setSearch] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const query = search.trim();

  useEffect(() => {
    if (!query) return;

    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      try {
        const result = await requestNotes({
          search: query,
          signal: controller.signal,
        });
        if (!result.success) throw new Error(result.message);
        if (!controller.signal.aborted) setSearchResult({ notes: result.data });
      } catch {
        if (!controller.signal.aborted) setSearchResult({ error: true });
      }
    }, 300);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [query, allNotes]);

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
      {notes?.length > 0 ? (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-5"
          data-component="all-notes"
        >
          {notes.map((note) => (
            <NoteCard key={note?.id} note={note} />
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
          <img src="./folder.png" alt="Folder Image" className="w-87 h-87" />
          <h3 className="text-white">No notes found</h3>
          <p className="text-white">
            Add some notes by clicking the New Note Icon.
          </p>
        </div>
      )}
    </div>
  );
};

const AllNotes = () => {
  const userLoggedIn = useAuthStore((s) => s.userLoggedIn);
  if (userLoggedIn) return <NotesList />;

  return (
    <div className="flex flex-col gap-4 items-center justify-center w-full">
      <img src="./folder.png" alt="Folder Image" className="w-87 h-87" />

      <p className="text-white font-bold text-lg">Login to add notes.</p>
    </div>
  );
};

export default AllNotes;
