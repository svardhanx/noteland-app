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

const authRouter = Router();

authRouter.post("/register", registerController);
authRouter.post("/login", loginController);
authRouter.post("/logout", verifyJWT, logoutController);
authRouter.get("/session", sessionController);
authRouter.get("/me", verifyJWT, meController);
authRouter.patch("/me", verifyJWT, updateProfileController);

export default authRouter;
