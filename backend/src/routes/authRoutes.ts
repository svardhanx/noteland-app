import { Router } from "express";
import {
  loginController,
  logoutController,
  meController,
  registerController,
  sessionController,
  updateProfileController,
} from "../controller/authController.js";
import verifyJWT from "../middleware/authMiddleware.js";
import { endSessionController, refreshSessionController, requireAuthOrigin, startSessionController } from "../controller/sessionController.js";

const authRouter = Router();

authRouter.post("/v1/register", registerController);
authRouter.post("/v1/login", loginController);
authRouter.post("/v1/logout", verifyJWT, logoutController);
authRouter.get("/v1/session", sessionController);
authRouter.get("/v1/me", verifyJWT, meController);
authRouter.patch("/v1/me", verifyJWT, updateProfileController);
authRouter.post("/v2/login", requireAuthOrigin, startSessionController);
authRouter.post("/v2/refresh", requireAuthOrigin, refreshSessionController);
authRouter.post("/v2/logout", requireAuthOrigin, endSessionController);

export default authRouter;
