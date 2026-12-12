import { toast } from "react-toastify";
import PropTypes from "prop-types";
import { Modal } from "@mui/material";
import { Controller, useForm } from "react-hook-form";
import FieldError from "./Common/FieldError.jsx";
import { useMutation } from "../hooks/use-mutation.jsx";
import { apiEndPoints } from "../utils/apiEndpoints.js";
import Button from "../ui/button.jsx";
import { useNotesStore } from "../store/notesStore.js";

const TaskCreator = ({ noteId, refreshNote }) => {
  const openTaskDialog = useNotesStore((s) => s.openTaskDialog);
  const setOpenTaskDialog = useNotesStore((s) => s.setOpenTaskDialog);

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({ defaultValues: { taskName: "" } });

  const taskMutation = useMutation();

  async function handleCreateTaskSubmission(formdata) {
    const url = `${apiEndPoints.CREATE_TASK}${noteId}/tasks`;

    try {
      const result = await taskMutation.mutate(url, formdata, "POST");

      toast.success(result?.message);

      refreshNote();
      handleClose();
    } catch (error) {
      console.error("Error while creating task: ", error.message);
      toast.error("Error while creating task");
    }
  }

  function handleClose() {
    setOpenTaskDialog(false);
    reset();
  }

  return (
    <Modal
      open={openTaskDialog}
      onClose={handleClose}
      className="flex items-center justify-center"
    >
      <form
        method="dialog"
        className="flex flex-col gap-3 p-4 bg-white border-2 border-white rounded-md w-xl"
        onSubmit={handleSubmit(handleCreateTaskSubmission)}
      >
        <h3 className="font-semibold text-xl">Enter New Task:</h3>
        <Controller
          control={control}
          name="taskName"
          rules={{
            required: "task name is required",
          }}
          render={({ field }) => {
            return (
              <div className="flex flex-col gap-1">
                <input
                  {...field}
                  type="text"
                  placeholder="Task Name"
                  className="outline-0 p-2 rounded-md text-lg border-2 border-black w-full"
                />
                {errors?.taskName?.message && (
                  <FieldError message={errors?.taskName?.message} />
                )}
              </div>
            );
          }}
        />

        <Button
          className="bg-info"
          type="submit"
          isLoading={taskMutation.isLoading}
          disabled={taskMutation.isLoading}
        >
          Create Task
        </Button>
      </form>
    </Modal>
  );
};

TaskCreator.propTypes = {
  noteId: PropTypes.number.isRequired,
  refreshNote: PropTypes.func.isRequired,
};

export default TaskCreator;
