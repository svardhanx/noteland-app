import db from "../db/db.js";
import { users } from "../db/schema/schema.js";
import { and, eq, notExists, or, sql, type SQL } from "drizzle-orm";
import dbOperation from "../utils/dbOperation.js";

type User = typeof users.$inferSelect;
type NewUser = typeof users.$inferInsert;
export type VerifiedUser = Omit<User, "password">;
export type UserProfile = Pick<User, "id" | "name" | "email">;
type LoginUser = Omit<User, "isLoggedIn">;

export const createUser = async ({ name, email, password }: {
  name: NewUser["name"] | SQL;
  email: NewUser["email"] | SQL;
  password: NewUser["password"];
}): Promise<VerifiedUser | undefined> => {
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

export const getUserForLogin = async (email: NewUser["email"] | SQL): Promise<LoginUser | undefined> => {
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

export const setUserLoggedIn = async (userId: number, isLoggedIn: boolean): Promise<Pick<User, "id"> | undefined> => {
  const result = await dbOperation(() =>
    db
      .update(users)
      .set({
        isLoggedIn: Number(isLoggedIn),
      })
      .where(eq(users.id, Number(userId)))
      .returning({
        id: users.id,
      }),
  );

  return result[0];
};

export const getUserById = async (userId: number): Promise<VerifiedUser | undefined> => {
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
export const updateUserProfile = async ({ userId, name, email }: {
  userId: User["id"];
  name: NewUser["name"];
  email: NewUser["email"];
}): Promise<UserProfile | undefined> => {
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
