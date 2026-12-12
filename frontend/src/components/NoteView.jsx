import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Tab, Tabs } from "@mui/material";
import { Copy } from "lucide-react";
import PropTypes from "prop-types";
import { toast } from "react-toastify";
import ActionItemPopup from "./ActionItemPopup";
import NoteActionsMenu from "./NoteActionsMenu";
import NoteEditor from "./NoteEditor";
import TaskCreator from "./TaskCreator";
import TaskManager from "./TaskManager";
import { apiEndPoints } from "../utils/apiEndpoints";
import { NOTE_VIEW_KINDS } from "../utils/constants";
import { useMutation } from "../hooks/use-mutation";
import { usePinNote } from "../hooks/use-pin-note";
import { useNotesStore } from "../store/notesStore";

const NoteView = ({ note, refreshNote }) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("content");
  const noteViewKind = useNotesStore((s) => s.noteViewKind);
  const setNoteViewKind = useNotesStore((s) => s.setNoteViewKind);
  const setOpenActionItemPopup = useNotesStore((s) => s.setOpenActionItemPopup);
  const setActionItemHelperData = useNotesStore((s) => s.setActionItemHelperData);
  const deleteMutation = useMutation();
  const { setPinned, isPinning } = usePinNote(refreshNote);

  /**
   * Deletes the current note and returns to the notes list.
   * @returns {Promise<void>}
   */
  async function deleteNote() {
    try {
      const result = await deleteMutation.mutate(
        apiEndPoints.DELETE_NOTE + note.id,
        null,
        "DELETE",
      );
      toast.success(result?.message);
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Error deleting the note", error);
      toast.error("Could not delete the note.");
    }
  }

  /**
   * Opens the confirmation dialog for deleting this note.
   * @returns {void}
   */
  function confirmDeleteNote() {
    setActionItemHelperData({
      title: "Delete this note?",
      leftButtonName: "Delete Note",
      rightButtonName: "Cancel",
      fn: deleteNote,
      isPending: deleteMutation.isLoading,
    });
    setOpenActionItemPopup(true);
  }

  /**
   * Copies the saved note content and reports whether copying succeeded.
   * @returns {Promise<void>}
   */
  async function copyContent() {
    try {
      await navigator.clipboard.writeText(note.content);
      toast.success("Content copied");
    } catch {
      toast.error("Could not copy the note content.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl min-w-0" data-component="note-view">
      {noteViewKind === NOTE_VIEW_KINDS.EDIT ? (
        <NoteEditor
          note={note}
          onCancel={() => setNoteViewKind(NOTE_VIEW_KINDS.VIEW)}
          onSaved={() => {
            refreshNote();
            setNoteViewKind(NOTE_VIEW_KINDS.VIEW);
          }}
        />
      ) : (
        <div className="px-4 pt-6 pb-10 text-white sm:px-6 md:pt-10">
          <div className="mb-6 flex items-start justify-between gap-4">
            <h2 className="min-w-0 wrap-anywhere pt-1 text-2xl leading-tight font-bold md:text-4xl">
              {note.title}
            </h2>
            <NoteActionsMenu
              onEdit={() => setNoteViewKind(NOTE_VIEW_KINDS.EDIT)}
              onDelete={confirmDeleteNote}
              onTogglePin={() => setPinned(note.id, note.pinned === false)}
              pinned={note.pinned}
              isPinning={isPinning}
              isDeleting={deleteMutation.isLoading}
            />
          </div>
          <Tabs
            value={activeTab}
            onChange={(_, tab) => setActiveTab(tab)}
            aria-label="Note sections"
            className="border-b border-white/20"
            sx={{
              "& .MuiTabs-indicator": { backgroundColor: "white" },
              "& .MuiTab-root": {
                color: "rgba(255, 255, 255, 0.8)",
                fontFamily: "inherit",
                fontSize: "1rem",
                fontWeight: 600,
                textTransform: "none",
                "&.Mui-selected": { color: "white" },
                "&.Mui-focusVisible": { backgroundColor: "rgba(255, 255, 255, 0.15)" },
              },
            }}
          >
            <Tab
              value="content"
              label="Content"
              id="note-content-tab"
              aria-controls="note-content-panel"
            />
            <Tab
              value="tasks"
              label="Tasks"
              id="note-tasks-tab"
              aria-controls="note-tasks-panel"
            />
          </Tabs>
          <section
            id="note-content-panel"
            role="tabpanel"
            aria-labelledby="note-content-tab"
            hidden={activeTab !== "content"}
            tabIndex={0}
            className="pt-4"
          >
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
                onClick={copyContent}
              >
                <Copy size={16} aria-hidden="true" />
                Copy content
              </button>
            </div>
            <div
              className="max-w-prose wrap-anywhere whitespace-pre-wrap leading-relaxed"
              data-component="note-content"
            >
              {note.content}
            </div>
          </section>
          <section
            id="note-tasks-panel"
            role="tabpanel"
            aria-labelledby="note-tasks-tab"
            hidden={activeTab !== "tasks"}
            tabIndex={0}
            className="pt-6"
          >
            {activeTab === "tasks" && (
              <TaskManager tasks={note.tasks} refreshNote={refreshNote} />
            )}
          </section>
        </div>
      )}
      <TaskCreator
        noteId={note.id}
        refreshNote={() => {
          setActiveTab("tasks");
          refreshNote();
        }}
      />
      <ActionItemPopup />
    </div>
  );
};

NoteView.propTypes = {
  note: PropTypes.object.isRequired,
  refreshNote: PropTypes.func.isRequired,
};

/**
 * Checks the note fields and task records used by the note view.
 * @param {unknown} note - The note response data.
 * @returns {boolean} Whether the note can be rendered and edited.
 */
function isValidNote(note) {
  if (typeof note !== "object" || note === null) return false;
  if (
    Number.isSafeInteger(note.id) === false ||
    typeof note.title !== "string" ||
    typeof note.content !== "string" ||
    typeof note.pinned !== "boolean" ||
    Array.isArray(note.tasks) === false
  ) {
    return false;
  }

  return note.tasks.every(
    (task) =>
      typeof task === "object" &&
      task !== null &&
      Number.isSafeInteger(task.id) &&
      task.noteId === note.id &&
      typeof task.taskName === "string" &&
      (typeof task.completed === "boolean" || task.completed === null),
  );
}

function NoteDetails({ id }) {
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  const resetNoteView = useNotesStore((s) => s.resetNoteView);

  useEffect(() => resetNoteView, [resetNoteView]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadNote() {
      try {
        const response = await fetch(
          `${apiEndPoints.GET_NOTE}${encodeURIComponent(id)}`,
          { credentials: "include", signal: controller.signal },
        );

        if (response.status === 400 || response.status === 404) {
          if (!controller.signal.aborted) setResult({ error: "Note not found." });
          return;
        }

        if (!response.ok) throw new Error(`Failed request: ${response.status}`);

        const { data } = await response.json();
        if (isValidNote(data) === false) {
          throw new Error("Invalid note details.");
        }
        if (!controller.signal.aborted) setResult({ note: data });
      } catch {
        if (!controller.signal.aborted) {
          setResult({ error: "Could not load the note." });
        }
      }
    }

    loadNote();
    return () => controller.abort();
  }, [id, revision]);

  if (!result?.note) {
    return (
      <p className="p-4 text-white" role="status">
        {result?.error ?? "Loading note..."}
      </p>
    );
  }

  return (
    <NoteView
      note={result.note}
      refreshNote={() => setRevision((revision) => revision + 1)}
    />
  );
}

NoteDetails.propTypes = { id: PropTypes.string.isRequired };

export default function NoteRoute() {
  const { id } = useParams();
  return <NoteDetails key={id} id={id} />;
}
