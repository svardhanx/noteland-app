import type { NextFunction, RequestHandler, Response } from "express";
import type { ParamsDictionary } from "express-serve-static-core";
import type { ApiRequest } from "./http.js";

/**
 * Forwards async handler rejections to Express.
 * @param requestHandler - Handler with the route parameters and response payload.
 * @returns An Express handler with the same request and response types.
 */
const asyncHandler = <Payload, Params = ParamsDictionary>(
  requestHandler: (
    req: ApiRequest<Params, Payload>,
    res: Response<Payload>,
    next: NextFunction,
  ) => Response<Payload> | PromiseLike<Response<Payload>>,
): RequestHandler<Params, Payload, unknown> => {
  return (req, res, next) => {
    Promise.resolve(requestHandler(req, res, next)).catch(next);
  };
};

export default asyncHandler;
