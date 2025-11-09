// src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { env } from "../utils/env";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(statusCode: number, message: string, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

function isZodError(err: unknown): err is ZodError {
  return err instanceof ZodError;
}

function isPrismaKnownRequestError(
  err: unknown
): err is Prisma.PrismaClientKnownRequestError {
  return err instanceof Prisma.PrismaClientKnownRequestError;
}

function isPrismaValidationError(
  err: unknown
): err is Prisma.PrismaClientValidationError {
  return err instanceof Prisma.PrismaClientValidationError;
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  // Basic log (hide stack in production)
  const isDev = env.NODE_ENV !== "production";
  const safeLog: Record<string, unknown> = {
    message: err instanceof Error ? err.message : String(err),
    path: req.path,
    method: req.method,
  };
  if (isDev && err instanceof Error) safeLog.stack = err.stack;
  // eslint-disable-next-line no-console
  console.error("Error:", safeLog);

  // AppError (your own expected errors)
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      ok: false,
      error: err.message,
    });
  }

  // Zod validation errors
  if (isZodError(err)) {
    const flat = err.flatten();
    return res.status(400).json({
      ok: false,
      error: "Validation failed",
      errors: flat.fieldErrors,
      formErrors: flat.formErrors, // include non-field errors too
    });
  }

  // Prisma known request errors
  if (isPrismaKnownRequestError(err)) {
    // https://www.prisma.io/docs/reference/api-reference/error-reference#prisma-client-known-request-error
    switch (err.code) {
      case "P2002":
        return res.status(409).json({
          ok: false,
          error: "A record with this information already exists",
          meta: err.meta,
        });
      case "P2025":
        return res.status(404).json({
          ok: false,
          error: "Record not found",
          meta: err.meta,
        });
      case "P2003":
        return res.status(409).json({
          ok: false,
          error: "Operation violates a relation constraint",
          meta: err.meta,
        });
      default:
        return res.status(400).json({
          ok: false,
          error: `Database error (${err.code})`,
          meta: err.meta,
        });
    }
  }

  // Prisma validation errors (usually bad inputs)
  if (isPrismaValidationError(err)) {
    return res.status(400).json({
      ok: false,
      error: "Invalid data for database operation",
    });
  }

  // Unknown / unhandled
  const statusCode = 500;
  const message = isDev && err instanceof Error ? err.message : "Internal Server Error";
  return res.status(statusCode).json({
    ok: false,
    error: message,
  });
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    ok: false,
    error: `Route ${req.method} ${req.path} not found`,
  });
}
