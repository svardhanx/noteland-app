import { Router, type Response } from "express";
import type { ApiRequest } from "../utils/http.js";

const healthCheckRoute = Router();

type HealthResponse = {
  status: "ok";
  uptime: number;
  timestamp: Date;
  currentTime: string;
  message: string;
};

healthCheckRoute.get("/health", (_req: ApiRequest, res: Response<HealthResponse>): Response<HealthResponse> => {
  return res.status(200).json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date(),
    currentTime: new Date().toDateString(),
    message: "Service is healthy",
  });
});

export default healthCheckRoute;
