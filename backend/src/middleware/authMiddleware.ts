import jwt from "jsonwebtoken";
import type { NextFunction, Response } from "express";
import { getUserById, type VerifiedUser } from "../repositories/authRepository.js";
import { readFields, type ApiRequest } from "../utils/http.js";

/**
 * Verifies a session token and looks up its account.
 * @param {unknown} token - The incoming session token.
 * @returns {Promise<VerifiedUser | undefined>} The account, if it still exists.
 * @throws {Error} If token verification or the account lookup fails.
 */
export async function getUserFromToken(token: unknown): Promise<VerifiedUser | undefined> {
  if (typeof token !== "string") throw new jwt.JsonWebTokenError("jwt must be a string");
  const decodedToken: unknown = jwt.verify(token, process.env.TOKEN_SECRET ?? "");
  const { id } = readFields(decodedToken);
  return getUserById(Number(id));
}

type AuthFailure = { message: string; success: false; type?: "TOKEN_FAILURE" };

const verifyJWT = async <Params>(
  req: ApiRequest<Params>,
  res: Response<AuthFailure>,
  next: NextFunction,
): Promise<Response<AuthFailure> | void> => {
  try {
    let incomingToken = readFields(req.cookies).noteland_token;
    if (Boolean(incomingToken) === false) {
      incomingToken = readFields(req.body).noteland_token;
    }
    if (Boolean(incomingToken) === false) {
      incomingToken = req.header("Authorization")?.replace("Bearer ", "");
    }

    if (Boolean(incomingToken) === false) {
      return res
        .status(401)
        .json({ message: "Incoming token not found", success: false });
    }

    const user = await getUserFromToken(incomingToken);

    if (user === undefined)
      return res.status(401).json({
        message: "Your session is no longer valid. Please log in again.",
        success: false,
      });

    req.user = user;

    next();
  } catch (error) {
    console.error("Error in Auth middleware:", error);

    return res.status(401).json({
      message: "Token Expired or missing",
      type: "TOKEN_FAILURE",
      success: false,
    });
  }
};

export default verifyJWT;
