"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppError = void 0;
exports.errorHandler = errorHandler;
exports.notFoundHandler = notFoundHandler;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
class AppError extends Error {
    constructor(statusCode, message, isOperational = true) {
        super(message);
        this.statusCode = statusCode;
        this.message = message;
        this.isOperational = isOperational;
        Object.setPrototypeOf(this, AppError.prototype);
    }
}
exports.AppError = AppError;
function errorHandler(err, req, res, next) {
    // Log error
    console.error("Error:", {
        message: err.message,
        stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
        path: req.path,
        method: req.method,
    });
    // Handle known error types
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            ok: false,
            error: err.message,
        });
    }
    if (err instanceof zod_1.ZodError) {
        return res.status(400).json({
            ok: false,
            errors: err.flatten().fieldErrors,
        });
    }
    // Prisma errors
    if (err instanceof client_1.Prisma.PrismaClientKnownRequestError) {
        if (err.code === "P2002") {
            return res.status(409).json({
                ok: false,
                error: "A record with this information already exists",
            });
        }
        if (err.code === "P2025") {
            return res.status(404).json({
                ok: false,
                error: "Record not found",
            });
        }
    }
    // Default error response
    const statusCode = err instanceof AppError ? err.statusCode : 500;
    const message = process.env.NODE_ENV === "production"
        ? "Internal Server Error"
        : err.message;
    return res.status(statusCode).json({
        ok: false,
        error: message,
    });
}
function notFoundHandler(req, res) {
    res.status(404).json({
        ok: false,
        error: `Route ${req.method} ${req.path} not found`,
    });
}
