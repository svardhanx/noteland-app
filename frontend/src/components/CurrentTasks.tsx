import { toast } from "react-toastify";
import { apiEndPoints } from "../utils/apiEndpoints";
import { useMutation } from "../hooks/use-mutation";
import type { Task } from "../types";
import { getMessage } from "../utils/response";

const CurrentTasks = ({ task, refreshNote }: { task: Task; refreshNote: () => void }) => {
  const updateTaskMutation = useMutation();

  async function handleTaskCompletion(id: number): Promise<void> {
    if (!id) {
      toast.error("Task ID not found..");
      return;
    }

    try {
      const url = `${apiEndPoints.UPDATE_TASK}${task.noteId}/tasks/${id}`;

      const payload = { id, completed: true };

      const result = await updateTaskMutation.mutate(url, payload, "PATCH");

      toast.success(getMessage(result));

      refreshNote();
    } catch (error) {
      console.error("Error while updating the task: ", getMessage(error));
    }
  }

  return (
    <div className="flex items-center gap-2.5">
      <input
        type="checkbox"
        name="current-task"
        id="current-task"
        className="w-4 h-4 rounded-full cursor-pointer appearance-none border-[0.095rem] p-1 border-[#c09494]"
        onClick={() => handleTaskCompletion(task.id)}
        value={task?.taskName}
      />
      <label className="text-white">{task?.taskName}</label>
    </div>
  );
};

export default CurrentTasks;
