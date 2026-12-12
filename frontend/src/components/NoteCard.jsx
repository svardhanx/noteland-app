import { Divider } from "@mui/material";
import { Link } from "react-router";

/* eslint-disable react/prop-types */
export default function NoteCard({ note }) {
  return (
    <Link
      className="bg-white rounded-md flex flex-col gap-2 flex-auto w-full h-32 py-4 cursor-pointer"
      to={`/note/${note.id}`}
    >
      <p className="text-black pl-2 font-semibold underline text-center">
        {note?.title}
      </p>
      <Divider />
      <p className="text-black px-2 text-ellipsis overflow-hidden hyphens-auto line-clamp-2">
        {note?.content}
      </p>
    </Link>
  );
}
