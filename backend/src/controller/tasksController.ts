import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";
import { authenticatedUser, readFields, type NoteParams, type TaskParams } from "../utils/http.js";
import type { Task } from "../repositories/tasksRepository.js";
import {
  createTask as createTaskService,
  updateTask as updateTaskService,
} from "../services/tasksService.js";

export const createTask = asyncHandler<ApiResponse<Task>, NoteParams>(async (req, res) => {
  const { noteId } = req.params;
  const { taskName } = readFields(req.body, "taskName");

  if (noteId === "") {
    throw new ApiError(400, "Note ID is required.");
  }

  if (Boolean(taskName) === false) {
    throw new ApiError(400, "Task name is required.");
  }

  const task = await createTaskService({
    noteId,
    userId: authenticatedUser(req).id,
    taskName: taskName,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, task, "Task successfully created."));
});

export const updateTask = asyncHandler<ApiResponse<Task>, TaskParams>(async (req, res) => {
  const { noteId, taskId } = req.params;
  const { completed } = readFields(req.body, "completed");

  if (noteId === "") {
    throw new ApiError(400, "Note ID is required.");
  }

  if (taskId === "") {
    throw new ApiError(400, "Task ID is required.");
  }

  if (typeof completed !== "boolean") {
    throw new ApiError(400, "Completed must be a boolean.");
  }

  const task = await updateTaskService({
    noteId,
    taskId,
    userId: authenticatedUser(req).id,
    completed,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, task, "Task successfully updated."));
});
