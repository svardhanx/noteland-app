import { Fab } from "@mui/material";
import { Plus } from "lucide-react";
import PropTypes from "prop-types";

const NewNoteIcon = ({ onOpen }) => {
  return (
    <div className="fixed right-4 bottom-[clamp(2rem,5vh,5rem)]">
      <Fab
        color="primary"
        aria-label="add"
        size="medium"
        title="Add a note"
        onClick={onOpen}
      >
        <Plus />
      </Fab>
    </div>
  );
};

NewNoteIcon.propTypes = { onOpen: PropTypes.func.isRequired };

export default NewNoteIcon;
