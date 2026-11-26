import type { Request, Response, NextFunction, RequestHandler } from "express";

/**
 * Higher-order wrapper for Express async route handlers.
 * Eliminates repetitive try/catch boilerplate and automatically passes
 * rejected promises to the global Express error-handling middleware.
 */
export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
