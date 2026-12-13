import argon2 from "argon2";
import jwt from "jsonwebtoken";
import ApiError from "../utils/ApiError.js";
import {
  createUser as createUserRepository,
  getUserForLogin,
  setUserLoggedIn,
  updateUserProfile,
} from "../repositories/authRepository.js";

export const register = async ({ name, email, password }) => {
  if (!name || !email || !password) {
    throw new ApiError(400, "Name, email and password are required.");
  }

  const hashedPassword = await argon2.hash(password);

  const user = await createUserRepository({
    name,
    email,
    password: hashedPassword,
  });

  if (!user) {
    throw new ApiError(500, "Unable to create the user. Please try again.");
  }

  return user;
};

export const login = async ({ email, password }) => {
  if (!email || !password) {
    throw new ApiError(400, "Email address and password are required.");
  }

  const user = await getUserForLogin(email);

  if (!user) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const isPasswordCorrect = await argon2.verify(user.password, password);

  if (!isPasswordCorrect) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const token = jwt.sign(
    {
      id: user.id,
      emailAddress: user.email,
    },
    process.env.TOKEN_SECRET,
    {
      expiresIn: process.env.TOKEN_EXPIRY,
    },
  );

  await setUserLoggedIn(user.id, true);

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      isLoggedIn: true,
    },
  };
};

export const logout = async (userId) => {
  if (!userId) {
    throw new ApiError(401, "You're not authorized to perform this action.");
  }

  await setUserLoggedIn(userId, false);
};

/**
 * Validates and saves the authenticated user's basic account details.
 * @param {{userId: number, name: unknown, email: unknown}} details - User ID and submitted profile fields.
 * @returns {Promise<{id: number, name: string, email: string}>} The saved profile.
 * @throws {ApiError} When a field is invalid or the email is already in use.
 */
export const updateProfile = async ({ userId, name, email }) => {
  if (typeof name !== "string" || name.trim() === "") {
    throw new ApiError(400, "Name is required.");
  }

  if (
    typeof email !== "string" ||
    /^[^\s@]+@[^\s@]+$/.test(email.trim()) === false
  ) {
    throw new ApiError(400, "Enter a valid email address.");
  }

  const profile = await updateUserProfile({
    userId,
    name: name.trim(),
    email: email.trim(),
  });

  if (profile === undefined) {
    throw new ApiError(409, "The email is already in use.");
  }

  return profile;
};
