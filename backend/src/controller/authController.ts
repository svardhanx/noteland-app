import jwt from "jsonwebtoken";
import type { CookieOptions } from "express";
import { authenticatedUser, readFields } from "../utils/http.js";
import type { UserProfile, VerifiedUser } from "../repositories/authRepository.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import { getUserFromToken } from "../middleware/authMiddleware.js";
import {
  register as registerService,
  login as loginService,
  logout as logoutService,
  updateProfile,
  type SignedInUser,
} from "../services/authService.js";

type Session = Pick<VerifiedUser, "id"> | null;

const options: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
};

export const registerController = asyncHandler<ApiResponse<VerifiedUser>>(async (req, res) => {
  const { name, email, password } = readFields(req.body, "name");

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

export const loginController = asyncHandler<ApiResponse<SignedInUser>>(async (req, res) => {
  const { email, password } = readFields(req.body, "email");

  const { token, user } = await loginService({
    email,
    password,
  });

  return res
    .status(200)
    .set("Cache-Control", "no-store")
    .cookie("noteland_token", token, options)
    .json(new ApiResponse(200, user, "Login successful."));
});

export const logoutController = asyncHandler<ApiResponse<null>>(async (req, res) => {
  await logoutService(authenticatedUser(req).id);

  return res
    .status(200)
    .set("Cache-Control", "no-store")
    .clearCookie("noteland_token", options)
    .json(new ApiResponse(200, null, "Logout successful."));
});

/**
 * Reports the account ID for a valid session, or null for a signed-out visitor.
 * @param {import("express").Request} req - Request with an optional session cookie.
 * @param {import("express").Response} res - Response to receive the session state.
 * @returns {Promise<import("express").Response>} The session response.
 */
export const sessionController = asyncHandler<ApiResponse<Session>>(async (req, res) => {
  const token = readFields(req.cookies).noteland_token;
  let session: Session = null;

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

export const meController = asyncHandler<ApiResponse<SignedInUser>>((req, res) => {
  const user = authenticatedUser(req);
  return res.status(200).set("Cache-Control", "no-store").json(
    new ApiResponse(
      200,
      {
        id: user.id,
        name: user.name,
        email: user.email,
        isLoggedIn: Boolean(user.isLoggedIn),
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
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
export const updateProfileController = asyncHandler<ApiResponse<UserProfile>>(async (req, res) => {
  const { name, email } = readFields(req.body);
  const profile = await updateProfile({
    userId: authenticatedUser(req).id,
    name,
    email,
  });

  return res.status(200).json(new ApiResponse(200, profile, "Profile updated."));
});
