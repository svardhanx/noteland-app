import { Divider } from "@mui/material";
import { Pin, PinOff } from "lucide-react";
import PropTypes from "prop-types";
import { Link } from "react-router";
import { usePinNote } from "../hooks/use-pin-note";

export default function NoteCard({ note, onPinSaved }) {
  const { setPinned, isPinning } = usePinNote(onPinSaved);

  const action = note.pinned === true ? "Unpin note" : "Pin note";

  return (
    <div className="group relative min-w-0">
      <Link
        className="flex h-32 w-full flex-col gap-2 rounded-md bg-white py-4"
        to={`/note/${note.id}`}
      >
        <p className="truncate px-13 text-center font-semibold text-black underline">
          {note.title}
        </p>
        <Divider />
        <p className="line-clamp-2 overflow-hidden px-2 text-ellipsis hyphens-auto text-black">
          {note.content}
        </p>
      </Link>
      <button
        type="button"
        aria-label={`${action}: ${note.title}`}
        title={action}
        disabled={isPinning}
        onClick={() => setPinned(note.id, note.pinned === false)}
        className={`group/pin absolute top-1.5 right-1.5 grid size-11 cursor-pointer place-items-center rounded-md text-heading hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 ${
          note.pinned === false
            ? "pointer-fine:not-any-pointer-coarse:opacity-0 pointer-fine:not-any-pointer-coarse:group-hover:opacity-100 pointer-fine:not-any-pointer-coarse:group-focus-within:opacity-100"
            : ""
        }`}
      >
        {note.pinned === true ? (
          <>
            <Pin
              size={18}
              fill="currentColor"
              className="rotate-30 group-hover/pin:hidden group-focus-visible/pin:hidden"
              aria-hidden="true"
            />
            <PinOff
              size={18}
              className="hidden rotate-30 group-hover/pin:block group-focus-visible/pin:block"
              aria-hidden="true"
            />
          </>
        ) : (
          <Pin
            size={18}
            aria-hidden="true"
            className="rotate-30 group-hover/pin:fill-current group-focus-visible/pin:fill-current"
          />
        )}
      </button>
    </div>
  );
}

NoteCard.propTypes = {
  note: PropTypes.object.isRequired,
  onPinSaved: PropTypes.func.isRequired,
};
