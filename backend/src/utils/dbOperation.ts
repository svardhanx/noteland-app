import ApiError from "./ApiError.js";
import { readFields } from "./http.js";

const dbErrorMap = [
  {
    includes: "UNIQUE constraint failed: users.email",

    statusCode: 409,
    message: "The email is already in use.",
  },
  {
    includes: "UNIQUE constraint failed",

    statusCode: 409,
    message: "This information is already in use.",
  },
  {
    includes: "NOT NULL constraint failed",

    statusCode: 400,
    message:
      "Some required information is missing. Please check your details and try again.",
  },

  {
    includes: "FOREIGN KEY constraint failed",

    statusCode: 400,
    message:
      "We couldn't complete that request. Please check the information and try again.",
  },

  {
    includes: "CHECK constraint failed",

    statusCode: 400,
    message:
      "Some of the information provided isn't valid. Please check your details and try again.",
  },
];

/**
 * Runs a database operation and maps supported SQLite constraint failures.
 * @param operation - Deferred operation, including Drizzle's thenable queries.
 * @returns The resolved result of the operation.
 * @throws {ApiError} When the cause matches a mapped constraint failure.
 * @throws {unknown} The original failure when no mapping applies.
 */
const dbOperation = async <Result>(operation: () => PromiseLike<Result>): Promise<Result> => {
  try {
    return await operation();
  } catch (error) {
    const { code, message } = readFields(readFields(error).cause);
    const mappedError = code === "SQLITE_CONSTRAINT" && typeof message === "string"
      ? dbErrorMap.find((entry) => message.includes(entry.includes))
      : undefined;

    if (mappedError !== undefined) {
      throw new ApiError(mappedError.statusCode, mappedError.message);
    }

    throw error;
  }
};

export default dbOperation;
