// must be FIRST import
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import { getEnv, validateEnv } from "./utils/env";
import grievancesRouter from "./routes/grievances";
import { verifyTransporter } from "./utils/mailer";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { apiLimiter } from "./middleware/rateLimiter";
import { prisma } from "./utils/prisma";

// Validate environment variables on startup
validateEnv();
const env = getEnv();

const app = express();
const PORT = env.PORT;

/**
 * CORS setup:
 * - Local dev: allow Vite/CRA
 * - Prod: add your frontend domain(s) via CORS_ORIGINS env (comma-separated)
 *   e.g. CORS_ORIGINS="https://yourapp.vercel.app,https://preview-yourapp.vercel.app"
 * - Tools like Postman/cURL send no Origin -> allow them
 */
const defaultOrigins = [
  "http://localhost:5173", // Vite
  "http://localhost:3000", // CRA
];

const envOrigins =
  process.env.CORS_ORIGINS
    ?.split(",")
    .map((s) => s.trim())
    .filter(Boolean) ?? [];

const allowedOrigins = new Set<string>([...defaultOrigins, ...envOrigins]);

// Security headers
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin(origin, cb) {
      // In production, block requests with no origin (security risk)
      if (!origin) {
        if (env.NODE_ENV === "production") {
          return cb(new Error("CORS: Origin header required"), false);
        }
        // Allow in development for tools like Postman
        return cb(null, true);
      }

      if (allowedOrigins.has(origin)) {
        return cb(null, true);
      }

      // small convenience: if you accidentally omit protocol in CORS_ORIGINS,
      // try matching by hostname
      try {
        const hostname = new URL(origin).hostname;
        if (allowedOrigins.has(`https://${hostname}`) || allowedOrigins.has(`http://${hostname}`)) {
          return cb(null, true);
        }
      } catch {
        // ignore URL parse errors
      }

      return cb(new Error(`CORS blocked for origin: ${origin}`), false);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    // credentials: true, // enable later if you use cookies/sessions
  })
);

// Body parsing with size limits
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Rate limiting
app.use(apiLimiter);

// Routes
app.use("/api/grievances", grievancesRouter);

// Health check (should verify database connection)
app.get("/health", async (_req, res) => {
  try {
    // Verify database connection
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    res.status(503).json({ status: "error", database: "disconnected" });
  }
});

// 404 handler
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

// Graceful shutdown
let server: ReturnType<typeof app.listen>;

server = app.listen(PORT, async () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
  console.log(`📦 Environment: ${env.NODE_ENV}`);
  await verifyTransporter();
});

// Graceful shutdown handler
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
  }, 10000);
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// Handle unhandled promise rejections
process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
});

// Handle uncaught exceptions
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  gracefulShutdown("uncaughtException");
});

/**
 * Tips:
 * - On Render: set CORS_ORIGINS to your Vercel URL(s), e.g.
 *   CORS_ORIGINS="https://your-frontend.vercel.app"
 * - On Vercel: set VITE_API_URL to your Render backend URL
 * - Keep Gmail app password (no spaces) in SMTP_PASS
 */
