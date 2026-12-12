import { useRef } from "react";
import { useNavigate } from "react-router";
import { useIsMobile } from "../hooks/use-mobile";
import { useAuthStore } from "../store/authStore";
import { useNotesStore } from "../store/notesStore";

export default function NotesContainer() {
  const user = useAuthStore((s) => s.user);

  const allNotes = useNotesStore((s) => s.allNotes);
  const setNewNote = useNotesStore((s) => s.setNewNote);
  const setPlaceholder = useNotesStore((s) => s.setPlaceholder);
  const setNotesContainer = useNotesStore((s) => s.setNotesContainer);
  const navigate = useNavigate();

  const notesContainerRef = useRef();

  const isMobile = useIsMobile();

  const renderNoteView = (note) => {
    setNewNote(false);
    setPlaceholder(false);
    isMobile && setNotesContainer(false);
    navigate(`/note/${note.id}`);
  };

  return (
    <div className="notes-container" ref={notesContainerRef}>
      {allNotes &&
        user &&
        allNotes.map((note) => {
          return (
            <div
              key={crypto.randomUUID()}
              className="note"
              onClick={() => renderNoteView(note)}
            >
              <h4 className="note-title">{note.title}</h4>
              <div className="separator"></div>
              <p className="note-content">{note.content}</p>
            </div>
          );
        })}
    </div>
  );
}
