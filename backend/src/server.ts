import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import { pipelineRouter } from "./routes/pipelineRoutes.js";
import { userRouter } from "./routes/userRoutes.js";
import { videoRouter } from "./routes/videoRoutes.js";
import { repoRouter } from "./routes/repoRoutes.js";
import { adminRouter } from "./routes/adminRoutes.js";
import { QuotaService } from "./services/quotaService.js";
import { config } from "./config/env.js";
import { authenticate } from "./middleware/auth.js";
import { globalApiLimiter } from "./middleware/rateLimit.js";

dotenv.config();

const app = express();
const PORT = config.PORT || 5001;

// 1. Security Headers via Helmet
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https:"],
        mediaSrc: ["'self'", "blob:", "data:"],
        connectSrc: ["'self'", "https://bharatcode.ai"],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    frameguard: { action: "deny" },
    hidePoweredBy: true,
    hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
    noSniff: true,
  })
);

// 2. Strict CORS Configuration
const allowedOriginsList: string[] = config.ALLOWED_ORIGINS.split(",")
  .map((origin: string) => origin.trim().toLowerCase())
  .filter(Boolean);

app.use(
  cors({
    origin: (requestOrigin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      // Allow server-to-server or non-browser requests (e.g. curl, render health checks)
      if (!requestOrigin) return callback(null, true);

      const normalizedOrigin = requestOrigin.toLowerCase();

      // Check configured origins
      const isConfigured = allowedOriginsList.some(
        (allowed: string) => allowed === normalizedOrigin || (allowed.startsWith("*.") && normalizedOrigin.endsWith(allowed.slice(1)))
      );

      // In development or local preview, allow localhost/127.0.0.1
      const isLocalhost =
        config.NODE_ENV !== "production" &&
        (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalizedOrigin) ||
          normalizedOrigin.includes(".netlify.app") ||
          normalizedOrigin.includes(".onrender.com"));

      if (isConfigured || isLocalhost) {
        callback(null, true);
      } else {
        callback(new Error(`CORS blocked for untrusted origin: ${requestOrigin}`));
      }
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-user-id", "x-admin-token", "Range"],
    exposedHeaders: ["Content-Range", "Accept-Ranges", "Content-Length"],
    credentials: true,
    maxAge: 86400, // Cache preflight for 24h
  })
);

// 3. Request Body Size Limiting (Protects from payload explosion DoS)
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// 4. Rate Limiting for all API routes
app.use("/api", globalApiLimiter);

// 5. Authentication & Identity Middleware
app.use(authenticate);

// 6. Sanitized Health Check Endpoint (No internal debug disclosures)
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// 7. Mount Application & Admin Routes
app.use("/api/pipeline", pipelineRouter);
app.use("/api/user", userRouter);
app.use("/api/video", videoRouter);
app.use("/api/repo", repoRouter);
app.use("/api/admin", adminRouter);

// 8. Global Error Handler (Hides stack traces and debug info in production)
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (config.NODE_ENV !== "production" || config.DEBUG_MODE) {
    console.error("[ServerError:Debug]", err);
  } else {
    console.error("[ServerError]", err.name || "Error", err.message || "Unknown error");
  }

  if (res.headersSent) return;

  const isProduction = config.NODE_ENV === "production" && !config.DEBUG_MODE;

  res.status(err.status || 500).json({
    error: isProduction && err.status !== 400 && err.status !== 401 && err.status !== 403 && err.status !== 429
      ? "InternalServerError"
      : err.name || "ServerError",
    message: isProduction && (!err.status || err.status >= 500)
      ? "An unexpected error occurred. Please contact support if the issue persists."
      : err.message || "An error occurred processing the request.",
  });
});

// 9. Start Server
const server = app.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 GitVideo Backend API Server running on port ${PORT}`);
  console.log(`🛡️  Security Headers: Helmet Active`);
  console.log(`🚦 Rate Limiting: Active`);
  console.log(`🔐 Admin Routes: Protected via RBAC`);
  console.log(`🩺 Health: http://localhost:${PORT}/api/health`);
  console.log(`======================================================\n`);
});

// 10. Graceful Shutdown
const cleanup = () => {
  console.log("\n🛑 Gracefully shutting down GitVideo API server...");
  QuotaService.releaseAllRenderLocks();
  server.close(() => {
    console.log("✔ Server closed cleanly.");
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 3000);
};

process.on("SIGINT", cleanup);
process.on("SIGTERM", cleanup);
