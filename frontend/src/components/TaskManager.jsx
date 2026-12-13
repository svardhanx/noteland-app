import { Divider } from "@mui/material";
import CompletedTasks from "./CompletedTasks";
import CurrentTasks from "./CurrentTasks";
import PropTypes from "prop-types";

const TaskManager = ({ tasks, refreshNote }) => {
  if (tasks.length === 0) {
    return <p className="text-white/80">No tasks yet.</p>;
  }

  const pendingTasks = tasks.filter((task) => task.completed !== true);
  const completedTasks = tasks.filter((task) => task.completed === true);

  return (
    <div className="flex flex-col gap-3" data-component="task-manager">
      <h3 className="font-semibold text-white">Pending tasks</h3>
      {pendingTasks.length > 0 ? (
        pendingTasks.map((task) => (
          <div className="ongoing-tasks" key={task.id}>
            <CurrentTasks task={task} refreshNote={refreshNote} />
          </div>
        ))
      ) : (
        <p className="text-white/80">No pending tasks.</p>
      )}

      {completedTasks.length > 0 && (
        <>
          <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.2)" }} />
          <h3 className="font-semibold text-white">Completed tasks</h3>
          {completedTasks.map((task) => (
            <div className="completed-tasks" key={task.id}>
              <CompletedTasks task={task} refreshNote={refreshNote} />
            </div>
          ))}
        </>
      )}
    </div>
  );
};

TaskManager.propTypes = {
  tasks: PropTypes.array.isRequired,
  refreshNote: PropTypes.func.isRequired,
};
export default TaskManager;
