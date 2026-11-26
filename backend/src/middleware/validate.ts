import type { Request, Response, NextFunction } from "express";
import type { ZodSchema } from "zod";
import { ValidationError } from "../errors/AppError.js";

/**
 * Generic Express request body validation middleware using Zod
 */
export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      throw new ValidationError("Invalid request body payload", result.error.issues);
    }
    req.body = result.data;
    next();
  };
}

/**
 * Generic Express query parameters validation middleware using Zod
 */
export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      throw new ValidationError("Invalid query parameters", result.error.issues);
    }
    req.query = result.data as any;
    next();
  };
}

/**
 * Generic Express route parameters validation middleware using Zod
 */
export function validateParams<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      throw new ValidationError("Invalid route parameters", result.error.issues);
    }
    req.params = result.data as any;
    next();
  };
}
