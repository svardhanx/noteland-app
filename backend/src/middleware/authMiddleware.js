import jwt from "jsonwebtoken";
import { getUserById } from "../repositories/authRepository.js";

/**
 * Verifies a session token and looks up its account.
 * @param {string} token - The signed session token.
 * @returns {Promise<object | undefined>} The account, if it still exists.
 * @throws {Error} If token verification or the account lookup fails.
 */
export async function getUserFromToken(token) {
  const decodedToken = jwt.verify(token, process.env.TOKEN_SECRET);
  return getUserById(decodedToken.id);
}

const verifyJWT = async (req, res, next) => {
  try {
    const incomingToken =
      req.cookies.noteland_token ||
      req.body?.noteland_token ||
      req.header("Authorization")?.replace("Bearer ", "");

    if (!incomingToken) {
      return res
        .status(401)
        .json({ message: "Incoming token not found", success: false });
    }

    const user = await getUserFromToken(incomingToken);

    if (!user)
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
