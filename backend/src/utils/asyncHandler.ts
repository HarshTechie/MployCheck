import type { NextFunction, Request, Response } from 'express';

type AsyncRouteHandler<TReq extends Request = Request> = (
  req: TReq,
  res: Response,
  next: NextFunction,
) => Promise<unknown> | unknown;

/**
 * Wraps an async route handler so thrown errors and rejected promises flow
 * into the central error middleware instead of crashing the event loop.
 */
export function asyncHandler<TReq extends Request = Request>(handler: AsyncRouteHandler<TReq>) {
  return (req: TReq, res: Response, next: NextFunction): void => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
