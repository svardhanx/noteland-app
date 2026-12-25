import argon2 from "argon2";
import jwt from "jsonwebtoken";
import ApiError from "../utils/ApiError.js";
import { textParameter } from "../db/textParameter.js";
import { legacySunset } from "./sessionTokens.js";
import {
  createUser as createUserRepository,
  getUserForLogin,
  setUserLoggedIn,
  updateUserProfile,
  type UserProfile,
  type VerifiedUser,
} from "../repositories/authRepository.js";

type Credentials = { email: unknown; password: unknown };
export type SignedInUser = Omit<VerifiedUser, "isLoggedIn"> & { isLoggedIn: boolean };

export const register = async ({ name, email, password }: Credentials & { name: unknown }): Promise<VerifiedUser> => {
  if (Boolean(name) === false || Boolean(email) === false || Boolean(password) === false) {
    throw new ApiError(400, "Name, email and password are required.");
  }

  // Argon2 delegates password conversion and validation to Buffer.from.
  const hashedPassword: unknown = typeof password === "string"
    ? await argon2.hash(password)
    : await Reflect.apply(argon2.hash, argon2, [password]);
  if (typeof hashedPassword !== "string") throw new TypeError("Invalid Argon2 hash.");

  const user = await createUserRepository({
    name: textParameter(name),
    email: textParameter(email),
    password: hashedPassword,
  });

  if (user === undefined) {
    throw new ApiError(500, "Unable to create the user. Please try again.");
  }

  return user;
};

/** Verifies a submitted email and password and returns the public account. */
export const verifyCredentials = async ({ email, password }: Credentials): Promise<SignedInUser> => {
  if (Boolean(email) === false || Boolean(password) === false) {
    throw new ApiError(400, "Email address and password are required.");
  }

  const user = await getUserForLogin(textParameter(email));

  if (user === undefined) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const isPasswordCorrect: unknown = typeof password === "string"
    ? await argon2.verify(user.password, password)
    : await Reflect.apply(argon2.verify, argon2, [user.password, password]);

  if (isPasswordCorrect !== true) {
    throw new ApiError(401, "Invalid email or password.");
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    isLoggedIn: true,
  };
};

export const login = async (credentials: Credentials): Promise<{
  token: string;
  user: SignedInUser;
}> => {
  const sunset = legacySunset();
  if (sunset !== null && sunset <= Date.now()) throw new ApiError(410, "Reload Noteland to sign in.");
  const user = await verifyCredentials(credentials);

  // jsonwebtoken validates the raw environment values during signing.
  const token: unknown = Reflect.apply(jwt.sign, jwt, [
    {
      id: user.id,
      emailAddress: user.email,
    },
    process.env.TOKEN_SECRET,
    {
      expiresIn: process.env.TOKEN_EXPIRY,
    },
  ]);
  if (typeof token !== "string") throw new TypeError("Invalid signed token.");

  await setUserLoggedIn(user.id, true);

  return { token, user };
};

export const logout = async (userId: number): Promise<void> => {
  if (Boolean(userId) === false) {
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
export const updateProfile = async ({ userId, name, email }: {
  userId: number;
  name: unknown;
  email: unknown;
}): Promise<UserProfile> => {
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
