import { toast } from "react-toastify";
import Button from "../ui/button";
import { Ban, Pen } from "lucide-react";
import { Modal } from "@mui/material";
import { Controller, useForm } from "react-hook-form";
import { apiEndPoints } from "../utils/apiEndpoints";
import { useMutation } from "../hooks/use-mutation";
import type { NoteFields } from "../types";
import { getMessage } from "../utils/response";

type NewNoteProps = {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
};

const defaultValues = {
  title: "",
  content: "",
};

const NewNote = ({ open, onClose, onCreated }: NewNoteProps) => {
  const {
    control,
    formState: { errors },
    handleSubmit,
    reset,
  } = useForm<NoteFields>({ defaultValues });

  const { mutate, isLoading } = useMutation();

  const handleCreateNewNote = async (noteData: NoteFields): Promise<void> => {
    try {
      const result = await mutate(apiEndPoints.CREATE_NOTE, noteData, "POST");

      toast.success(getMessage(result));

      onCreated();
      handleClose();
    } catch (error) {
      console.error("Error while creating a new note: ", getMessage(error));
      toast.error("Unable to create a new note: ");
    }
  };

  function handleCancelNoteButton(): void {
    onClose();
    toast.info("Note cancelled.");
  }

  function handleClose(): void {
    onClose();
    reset();
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      className="flex items-center justify-center"
    >
      <form
        className="flex flex-col items-center justify-center bg-white gap-4 rounded-md p-4 w-full md:w-4/5 lg:w-3/5"
        onSubmit={handleSubmit(handleCreateNewNote)}
      >
        <h1 className="text-lg font-medium">Add a Note</h1>
        <Controller
          control={control}
          name="title"
          rules={{ required: "Title is required" }}
          render={({ field }) => {
            return (
              <div className="flex flex-col gap-1 w-full items-center">
                <input
                  {...field}
                  type="text"
                  id="input-title"
                  placeholder="Note Title"
                  name="title"
                  className="border-0 border-b-2 border-b-black p-4 outline-0 w-3/5"
                />
                {errors?.title?.message && (
                  <p className="text-error text-sm font-bold">
                    {errors?.title?.message}
                  </p>
                )}
              </div>
            );
          }}
        />
        <Controller
          control={control}
          name="content"
          rules={{ required: "Description is required" }}
          render={({ field }) => {
            return (
              <div className="flex flex-col gap-1 w-full items-center">
                <textarea
                  {...field}
                  id="input-content"
                  rows={10}
                  cols={30}
                  placeholder="Note description"
                  name="content"
                  className="border-0 border-b-2 border-b-black p-4 outline-0 w-3/5 resize-none whitespace-pre-wrap"
                ></textarea>
                {errors?.content?.message && (
                  <p className="text-error text-sm font-bold">
                    {errors?.content?.message}
                  </p>
                )}
              </div>
            );
          }}
        />
        <div className="flex items-center justify-center gap-3">
          <Button
            variant={"info"}
            isLoading={isLoading}
            type={"submit"}
            leftSection={<Pen size={14} />}
          >
            Create Note
          </Button>
          <Button
            type={"button"}
            onClick={handleCancelNoteButton}
            variant={"error"}
            disabled={isLoading}
            leftSection={<Ban size={14} />}
          >
            Cancel Note
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default NewNote;
