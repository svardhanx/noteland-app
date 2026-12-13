import jwt from "jsonwebtoken";
import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import { getUserFromToken } from "../middleware/authMiddleware.js";
import {
  register as registerService,
  login as loginService,
  logout as logoutService,
  updateProfile,
} from "../services/authService.js";

const options = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
};

export const registerController = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const user = await registerService({
    name,
    email,
    password,
  });

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        user,
        "Registration successful. Please login to continue.",
      ),
    );
});

export const loginController = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const { token, user } = await loginService({
    email,
    password,
  });

  return res
    .status(200)
    .cookie("noteland_token", token, options)
    .json(new ApiResponse(200, user, "Login successful."));
});

export const logoutController = asyncHandler(async (req, res) => {
  await logoutService(req.user.id);

  return res
    .status(200)
    .clearCookie("noteland_token", options)
    .json(new ApiResponse(200, null, "Logout successful."));
});

/**
 * Reports the account ID for a valid session, or null for a signed-out visitor.
 * @param {import("express").Request} req - Request with an optional session cookie.
 * @param {import("express").Response} res - Response to receive the session state.
 * @returns {Promise<import("express").Response>} The session response.
 */
export const sessionController = asyncHandler(async (req, res) => {
  const token = req.cookies.noteland_token;
  let session = null;

  if (typeof token === "string" && token !== "") {
    try {
      const user = await getUserFromToken(token);
      if (user !== undefined) session = { id: user.id };
    } catch (error) {
      if (!(error instanceof jwt.JsonWebTokenError)) throw error;
    }
  }

  return res.set("Cache-Control", "no-store").json(new ApiResponse(200, session));
});

export const meController = asyncHandler(async (req, res) => {
  return res.status(200).json(
    new ApiResponse(
      200,
      {
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
        isLoggedIn: Boolean(req.user.isLoggedIn),
        createdAt: req.user.createdAt,
        updatedAt: req.user.updatedAt,
      },
      "Authenticated user fetched successfully.",
    ),
  );
});

/**
 * Saves profile fields for the user identified by the auth middleware.
 * @param {import("express").Request} req - Authenticated request with name and email fields.
 * @param {import("express").Response} res - Response to receive the saved profile.
 * @returns {Promise<import("express").Response>} The profile response.
 */
export const updateProfileController = asyncHandler(async (req, res) => {
  const profile = await updateProfile({
    userId: req.user.id,
    name: req.body?.name,
    email: req.body?.email,
  });

  return res.status(200).json(new ApiResponse(200, profile, "Profile updated."));
});
