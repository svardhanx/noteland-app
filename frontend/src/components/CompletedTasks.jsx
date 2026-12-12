import { CircleCheck } from "lucide-react";
import PropTypes from "prop-types";
import { toast } from "react-toastify";
import { apiEndPoints } from "../utils/apiEndpoints";
import { useMutation } from "../hooks/use-mutation";

const CompletedTasks = ({ task, refreshNote }) => {
  const updateTaskMutation = useMutation();

  async function handleTaskCompletion(id) {
    if (!id) {
      toast.error("Task ID not found..");
      return;
    }

    try {
      const url = `${apiEndPoints.UPDATE_TASK}${task.noteId}/tasks/${id}`;

      const payload = { id, completed: false };

      const result = await updateTaskMutation.mutate(url, payload, "PATCH");

      toast.success(result?.message);

      refreshNote();
    } catch (error) {
      console.error("Error while updating the task: ", error.message);
    }
  }

  return (
    <div className="flex items-center gap-1.5" title="Mark as incomplete">
      <CircleCheck
        className="text-white bg-success rounded-full cursor-pointer"
        size={20}
        onClick={() => handleTaskCompletion(task.id)}
      />
      <span className="text-white line-through">{task?.taskName}</span>
    </div>
  );
};

CompletedTasks.propTypes = {
  task: PropTypes.object,
  refreshNote: PropTypes.func.isRequired,
};

export default CompletedTasks;
