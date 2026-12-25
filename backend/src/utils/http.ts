import type { Request } from "express";
import type { ParamsDictionary } from "express-serve-static-core";
import type { VerifiedUser } from "../repositories/authRepository.js";

declare module "express-serve-static-core" {
  interface Request {
    user?: VerifiedUser;
  }
}

export type ApiRequest<Params = ParamsDictionary, Payload = unknown> =
  Request<Params, Payload, unknown>;

export type NoteParams = { noteId: string };
export type TaskParams = NoteParams & { taskId: string };

/**
 * Checks whether a value can be inspected for named fields.
 * @param value - The value to inspect.
 * @returns Whether the value is a non-null object.
 */
function hasFields(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Exposes fields from untrusted request data or errors as unknown values.
 * @param value - The value to read.
 * @param requiredField - The first field read by a handler that requires a body.
 * @returns The inspectable fields, or an empty record for other values.
 * @throws {TypeError} When a handler would destructure a missing body.
 */
export function readFields(value: unknown, requiredField?: string): Record<string, unknown> {
  if (hasFields(value)) return value;

  if (requiredField !== undefined && (value === undefined || value === null)) {
    throw new TypeError(`Cannot destructure property '${requiredField}' of 'req.body' as it is ${value}.`);
  }

  return {};
}

/**
 * Retrieves the account projection populated by the authentication middleware.
 * @param request - A request handled by a protected route.
 * @returns The verified account.
 * @throws {TypeError} If the request has no verified account.
 */
export function authenticatedUser(request: { user?: VerifiedUser }): VerifiedUser {
  if (request.user === undefined) {
    throw new TypeError("Cannot read properties of undefined (reading 'id')");
  }

  return request.user;
}
