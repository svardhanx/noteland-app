import express from "express";
import type { NextFunction, Response } from "express";
import dotenv from "dotenv";
import notesRouter from "./routes/notesRoutes.js";
import authRouter from "./routes/authRoutes.js";
import cookieParser from "cookie-parser";
import healthCheckRoute from "./routes/healthCheckRoute.js";
import tasksRouter from "./routes/tasksRoutes.js";
import { readFields, type ApiRequest } from "./utils/http.js";

dotenv.config();


const PORT = process.env.PORT;

const app = express();

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", healthCheckRoute);
app.use("/api/auth", authRouter);
app.use("/api/notes", notesRouter);
app.use("/api/notes", tasksRouter);

type ErrorPayload = { success: false; status: number; message: unknown; stack?: unknown };

app.use((err: unknown, _req: ApiRequest, res: Response<ErrorPayload>, next: NextFunction): void => {
  if (res.headersSent) {
    return next(err);
  }

  const error = readFields(err);
  const statusCode = typeof error.statusCode === "number" && Boolean(error.statusCode) === true
    ? error.statusCode
    : 500;
  const message = Boolean(error.message) === true ? error.message : "Internal Server Error";

  res.status(statusCode).json({
    success: false,
    status: statusCode,
    message: message,
    ...(process.env.NODE_ENV === "development" && {
      stack: error.stack,
    }),
  });
});

// Passing an absent port as options lets Node choose an ephemeral TCP port.
app.listen(PORT ?? {}, () =>
  console.info(`Server started. Listening on PORT: ${PORT}`),
);

export default app;
