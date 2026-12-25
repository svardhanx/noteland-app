import { CircleCheck } from "lucide-react";
import { toast } from "react-toastify";
import { apiEndPoints } from "../utils/apiEndpoints";
import { useMutation } from "../hooks/use-mutation";
import type { Task } from "../types";
import { getMessage } from "../utils/response";

const CompletedTasks = ({ task, refreshNote }: { task: Task; refreshNote: () => void }) => {
  const updateTaskMutation = useMutation();

  async function handleTaskCompletion(id: number): Promise<void> {
    if (!id) {
      toast.error("Task ID not found..");
      return;
    }

    try {
      const url = `${apiEndPoints.UPDATE_TASK}${task.noteId}/tasks/${id}`;

      const payload = { id, completed: false };

      const result = await updateTaskMutation.mutate(url, payload, "PATCH");

      toast.success(getMessage(result));

      refreshNote();
    } catch (error) {
      console.error("Error while updating the task: ", getMessage(error));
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

export default CompletedTasks;
