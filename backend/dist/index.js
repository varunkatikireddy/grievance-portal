"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/index.ts
// must be FIRST import
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const env_1 = require("./utils/env"); // uses the new env.ts that exports { env, CORS_ORIGINS_ARR }
const grievances_1 = __importDefault(require("./routes/grievances"));
const mailer_1 = require("./utils/mailer");
const errorHandler_1 = require("./middleware/errorHandler");
const rateLimiter_1 = require("./middleware/rateLimiter");
const prisma_1 = require("./utils/prisma");
// ----------------------------------------------------------------------------
// App bootstrap
// ----------------------------------------------------------------------------
const app = (0, express_1.default)();
const PORT = env_1.env.PORT;
// Security headers (safe defaults)
app.use((0, helmet_1.default)());
// Body parsing with limits
app.use(express_1.default.json({ limit: "10mb" }));
app.use(express_1.default.urlencoded({ extended: true, limit: "10mb" }));
/**
 * CORS setup:
 * - Dev: allow localhost defaults so your FE can talk to BE
 * - Prod: allow only domains in CORS_ORIGINS (comma-separated)
 * - Tools like Postman/cURL (no Origin) are allowed in dev, blocked in prod
 */
const defaultDevOrigins = new Set([
    "http://localhost:5173", // Vite
    "http://localhost:3000", // CRA
]);
const allowedFromEnv = new Set(env_1.env.CORS_ORIGINS_ARR);
// Build the allowlist based on env
const allowedOrigins = new Set([
    ...(env_1.env.NODE_ENV === "development" ? defaultDevOrigins : []),
    ...allowedFromEnv,
]);
const corsOptions = {
    origin(origin, cb) {
        // No Origin header: block in prod, allow in dev (for Postman/curl)
        if (!origin) {
            if (env_1.env.NODE_ENV === "production") {
                return cb(new Error("CORS: Origin header required"));
            }
            return cb(null, true);
        }
        if (allowedOrigins.has(origin)) {
            return cb(null, true);
        }
        // Convenience: allow by hostname if protocol was omitted in config
        try {
            const hostname = new URL(origin).hostname;
            if (allowedOrigins.has(`https://${hostname}`) ||
                allowedOrigins.has(`http://${hostname}`)) {
                return cb(null, true);
            }
        }
        catch {
            // ignore parse errors
        }
        return cb(new Error(`CORS blocked for origin: ${origin}`));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    // credentials: true, // enable if/when you use cookies/sessions
};
app.use((0, cors_1.default)(corsOptions));
// Rate limiting (place after CORS, before routes)
app.use(rateLimiter_1.apiLimiter);
// Routes
app.use("/api/grievances", grievances_1.default);
// Health check (DB-aware)
app.get("/health", async (_req, res) => {
    try {
        const isMongo = env_1.env.DATABASE_URL.toLowerCase().startsWith("mongodb");
        if (isMongo) {
            // Prisma MongoDB provider
            // @ts-expect-error - $runCommandRaw exists for Mongo provider
            await prisma_1.prisma.$runCommandRaw({ ping: 1 });
        }
        else {
            // SQL providers (Postgres/MySQL/SQLite)
            await prisma_1.prisma.$queryRaw `SELECT 1`;
        }
        res.json({ status: "ok", database: "connected" });
    }
    catch (error) {
        res.status(503).json({ status: "error", database: "disconnected" });
    }
});
// 404 then error handlers (order matters)
app.use(errorHandler_1.notFoundHandler);
app.use(errorHandler_1.errorHandler);
// ----------------------------------------------------------------------------
// Start & graceful shutdown
// ----------------------------------------------------------------------------
let server;
(async () => {
    server = app.listen(PORT, async () => {
        console.log(`🚀 Backend running on http://localhost:${PORT}`);
        console.log(`📦 Environment: ${env_1.env.NODE_ENV}`);
        // Verify mailer once on boot (optional)
        try {
            await (0, mailer_1.verifyTransporter)();
        }
        catch (e) {
            // Don’t crash the app just because SMTP isn’t ready—log it.
            console.warn("⚠️  SMTP transporter verification failed:", e);
        }
    });
})().catch((e) => {
    console.error("Failed to start server:", e);
    process.exit(1);
});
const gracefulShutdown = async (signal) => {
    console.log(`\n${signal} received. Starting graceful shutdown...`);
    server.close(async () => {
        console.log("HTTP server closed.");
        try {
            await prisma_1.prisma.$disconnect();
            console.log("Database connection closed.");
            process.exit(0);
        }
        catch (error) {
            console.error("Error during shutdown:", error);
            process.exit(1);
        }
    });
    // Force shutdown after 10 seconds
    setTimeout(() => {
        console.error("Forced shutdown after timeout");
        process.exit(1);
    }, 10000);
};
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
// Unhandled rejections/exceptions
process.on("unhandledRejection", (reason, promise) => {
    console.error("Unhandled Rejection at:", promise, "reason:", reason);
});
process.on("uncaughtException", (error) => {
    console.error("Uncaught Exception:", error);
    void gracefulShutdown("uncaughtException");
});
/**
 * Deploy tips:
 * - Render: set CORS_ORIGINS to your Vercel URL(s),
 *   e.g. CORS_ORIGINS="https://your-frontend.vercel.app"
 * - Vercel: set VITE_API_BASE_URL to your Render backend URL
 * - Gmail SMTP: use an App Password in SMTP_PASS (no spaces)
 */
