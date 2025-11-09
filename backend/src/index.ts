// src/index.ts
// must be FIRST import
import "dotenv/config";

import express, { Request, Response, NextFunction } from "express";
import cors, { CorsOptions } from "cors";
import helmet from "helmet";
import { Server } from "node:http";

import { env } from "./utils/env"; // uses the new env.ts that exports { env, CORS_ORIGINS_ARR }
import grievancesRouter from "./routes/grievances";
import { verifyTransporter } from "./utils/mailer";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { apiLimiter } from "./middleware/rateLimiter";
import { prisma } from "./utils/prisma";

// ----------------------------------------------------------------------------
// App bootstrap
// ----------------------------------------------------------------------------
const app = express();
const PORT = env.PORT;

// Security headers (safe defaults)
app.use(helmet());

// Body parsing with limits
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

/**
 * CORS setup:
 * - Dev: allow localhost defaults so your FE can talk to BE
 * - Prod: allow only domains in CORS_ORIGINS (comma-separated)
 * - Tools like Postman/cURL (no Origin) are allowed in dev, blocked in prod
 */
const defaultDevOrigins = new Set<string>([
  "http://localhost:5173", // Vite
  "http://localhost:3000", // CRA
]);

const allowedFromEnv = new Set<string>(env.CORS_ORIGINS_ARR);

// Build the allowlist based on env
const allowedOrigins = new Set<string>([
  ...(env.NODE_ENV === "development" ? defaultDevOrigins : []),
  ...allowedFromEnv,
]);

const corsOptions: CorsOptions = {
  origin(origin, cb) {
    // No Origin header: block in prod, allow in dev (for Postman/curl)
    if (!origin) {
      if (env.NODE_ENV === "production") {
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
      if (
        allowedOrigins.has(`https://${hostname}`) ||
        allowedOrigins.has(`http://${hostname}`)
      ) {
        return cb(null, true);
      }
    } catch {
      // ignore parse errors
    }

    return cb(new Error(`CORS blocked for origin: ${origin}`));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  // credentials: true, // enable if/when you use cookies/sessions
};

app.use(cors(corsOptions));

// Rate limiting (place after CORS, before routes)
app.use(apiLimiter);

// Routes
app.use("/api/grievances", grievancesRouter);

// Health check (DB-aware)
app.get("/health", async (_req: Request, res: Response) => {
  try {
    const isMongo = env.DATABASE_URL.toLowerCase().startsWith("mongodb");
    if (isMongo) {
      // Prisma MongoDB provider
      // @ts-expect-error - $runCommandRaw exists for Mongo provider
      await prisma.$runCommandRaw({ ping: 1 });
    } else {
      // SQL providers (Postgres/MySQL/SQLite)
      await prisma.$queryRaw`SELECT 1`;
    }
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    res.status(503).json({ status: "error", database: "disconnected" });
  }
});

// 404 then error handlers (order matters)
app.use(notFoundHandler);
app.use(errorHandler);

// ----------------------------------------------------------------------------
// Start & graceful shutdown
// ----------------------------------------------------------------------------
let server: Server;

(async () => {
  server = app.listen(PORT, async () => {
    console.log(`🚀 Backend running on http://localhost:${PORT}`);
    console.log(`📦 Environment: ${env.NODE_ENV}`);

    // Verify mailer once on boot (optional)
    try {
      await verifyTransporter();
    } catch (e) {
      // Don’t crash the app just because SMTP isn’t ready—log it.
      console.warn("⚠️  SMTP transporter verification failed:", e);
    }
  });
})().catch((e) => {
  console.error("Failed to start server:", e);
  process.exit(1);
});

const gracefulShutdown = async (signal: string) => {
  console.log(`\n${signal} received. Starting graceful shutdown...`);
  server.close(async () => {
    console.log("HTTP server closed.");
    try {
      await prisma.$disconnect();
      console.log("Database connection closed.");
      process.exit(0);
    } catch (error) {
      console.error("Error during shutdown:", error);
      process.exit(1);
    }
  });

  // Force shutdown after 10 seconds
  setTimeout(() => {
    console.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10_000);
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// Unhandled rejections/exceptions
process.on(
  "unhandledRejection",
  (reason: unknown, promise: Promise<unknown>) => {
    console.error("Unhandled Rejection at:", promise, "reason:", reason);
  }
);
process.on("uncaughtException", (error: Error) => {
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
