import { useState } from "react";
import { IconButton, ListItemIcon, Menu, MenuItem } from "@mui/material";
import {
  Edit,
  EllipsisVertical,
  ListPlus,
  Pin,
  PinOff,
  Trash2,
} from "lucide-react";
import PropTypes from "prop-types";
import { useNotesStore } from "../store/notesStore";

export default function NoteActionsMenu({
  onEdit,
  onDelete,
  onTogglePin,
  pinned,
  isPinning,
  isDeleting,
}) {
  const [anchor, setAnchor] = useState(null);
  const setOpenTaskDialog = useNotesStore((s) => s.setOpenTaskDialog);
  const isOpen = anchor !== null;

  return (
    <>
      <IconButton
        id="note-actions-button"
        aria-label="Note actions"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? "note-actions-menu" : undefined}
        disabled={isDeleting}
        onClick={(event) => setAnchor(event.currentTarget)}
        className="h-11 w-11 shrink-0"
        sx={{
          color: "white",
          backgroundColor: "rgba(255, 255, 255, 0.1)",
          "&:hover, &.Mui-focusVisible": {
            backgroundColor: "rgba(255, 255, 255, 0.2)",
          },
        }}
      >
        <EllipsisVertical size={21} />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={isOpen}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          list: {
            id: "note-actions-menu",
            "aria-labelledby": "note-actions-button",
          },
        }}
      >
        <MenuItem
          onClick={() => {
            setAnchor(null);
            setOpenTaskDialog(true);
          }}
        >
          <ListItemIcon>
            <ListPlus size={18} />
          </ListItemIcon>
          New Task
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            onEdit();
          }}
        >
          <ListItemIcon>
            <Edit size={18} />
          </ListItemIcon>
          Edit Note
        </MenuItem>
        <MenuItem
          disabled={isPinning}
          onClick={() => {
            setAnchor(null);
            onTogglePin();
          }}
        >
          <ListItemIcon>
            {pinned === true ? <PinOff size={18} /> : <Pin size={18} />}
          </ListItemIcon>
          {pinned === true ? "Unpin Note" : "Pin Note"}
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            onDelete();
          }}
          sx={{ color: "error.main" }}
        >
          <ListItemIcon sx={{ color: "inherit" }}>
            <Trash2 size={18} />
          </ListItemIcon>
          Delete Note
        </MenuItem>
      </Menu>
    </>
  );
}

NoteActionsMenu.propTypes = {
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  onTogglePin: PropTypes.func.isRequired,
  pinned: PropTypes.bool.isRequired,
  isPinning: PropTypes.bool.isRequired,
  isDeleting: PropTypes.bool.isRequired,
};
