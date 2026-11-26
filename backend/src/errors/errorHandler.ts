import type { Request, Response, NextFunction, ErrorRequestHandler } from "express";
import { AppError } from "./AppError.js";
import { config } from "../config/env.js";

/**
 * Standardized RFC 7807-compliant JSON error structure
 */
interface FormattedErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
    stack?: string;
  };
}

/**
 * Centralized Express Error Handler Middleware.
 * Catches all operational and unexpected errors, logs appropriately,
 * sanitizes internal details in production, and guarantees consistent responses.
 */
export const globalErrorHandler: ErrorRequestHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // If response headers already sent (e.g. SSE stream), delegate to default Express handler
  if (res.headersSent) {
    return;
  }

  const isProduction = config.NODE_ENV === "production" && !config.DEBUG_MODE;

  let statusCode = 500;
  let errorCode = "INTERNAL_SERVER_ERROR";
  let errorMessage = "An unexpected error occurred";
  let details: unknown = undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    errorCode = err.code;
    errorMessage = err.message;
    details = err.details;
  } else if (err.name === "ZodError") {
    statusCode = 400;
    errorCode = "VALIDATION_ERROR";
    errorMessage = "Validation failed for request data";
    details = err.issues;
  } else if (err.status && typeof err.status === "number") {
    statusCode = err.status;
    errorMessage = err.message || errorMessage;
  }

  // Secure logging
  if (!isProduction || statusCode >= 500) {
    console.error(`[ApiError] ${statusCode} [${errorCode}]: ${err.message}`, {
      stack: isProduction ? undefined : err.stack,
      details,
    });
  }

  // In production, mask internal server error messages to prevent information leakage
  const clientMessage =
    isProduction && statusCode >= 500
      ? "An unexpected error occurred. Please try again later."
      : errorMessage;

  const responseBody: FormattedErrorResponse = {
    success: false,
    error: {
      code: errorCode,
      message: clientMessage,
      ...(details !== undefined && { details }),
      ...(!isProduction && err.stack && { stack: err.stack }),
    },
  };

  res.status(statusCode).json(responseBody);
};
