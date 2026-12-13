import db from "../db/db.js";
import { users } from "../db/schema/schema.js";
import { and, eq, notExists, or, sql } from "drizzle-orm";
import dbOperation from "../utils/dbOperation.js";

export const createUser = async ({ name, email, password }) => {
  const result = await dbOperation(() =>
    db
      .insert(users)
      .values({
        name,
        email,
        password,
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        isLoggedIn: users.isLoggedIn,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      }),
  );

  return result[0];
};

export const getUserForLogin = async (email) => {
  const result = await dbOperation(() =>
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        password: users.password,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1),
  );

  return result[0];
};

export const setUserLoggedIn = async (userId, isLoggedIn) => {
  const result = await dbOperation(() =>
    db
      .update(users)
      .set({
        isLoggedIn,
      })
      .where(eq(users.id, Number(userId)))
      .returning({
        id: users.id,
      }),
  );

  return result[0];
};

export const getUserById = async (userId) => {
  const result = await dbOperation(() =>
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        isLoggedIn: users.isLoggedIn,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(eq(users.id, Number(userId)))
      .limit(1),
  );

  return result[0];
};

/**
 * Updates a user's profile if the email is unchanged or available.
 * @param {{userId: number, name: string, email: string}} profile - Authenticated user ID and validated details.
 * @returns {Promise<{id: number, name: string, email: string} | undefined>} The saved profile, if updated.
 */
export const updateUserProfile = async ({ userId, name, email }) => {
  const emailInUse = db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email));

  const [profile] = await dbOperation(() =>
    db
      .update(users)
      .set({ name, email, updatedAt: sql`CURRENT_TIMESTAMP` })
      .where(
        and(
          eq(users.id, userId),
          or(eq(users.email, email), notExists(emailInUse)),
        ),
      )
      .returning({ id: users.id, name: users.name, email: users.email }),
  );

  return profile;
};
