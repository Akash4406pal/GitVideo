import { Router, type Request, type Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { requireAdmin } from "../middleware/auth.js";
import { QuotaService } from "../services/quotaService.js";
import { CACHE_DIR, DIST_DIR, config } from "../config/env.js";
import { prisma, isDatabaseConfigured } from "../db/prisma.js";
import { sanitizeInput } from "../utils/security.js";

export const adminRouter = Router();

// Protect all admin endpoints with RBAC requireAdmin middleware
adminRouter.use(requireAdmin);

/**
 * GET /api/admin/metrics
 * System health, active worker locks, memory, and runtime statistics
 */
adminRouter.get("/metrics", (_req: Request, res: Response) => {
  const memoryUsage = process.memoryUsage();
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    nodeEnv: config.NODE_ENV,
    memory: {
      rssMb: (memoryUsage.rss / (1024 * 1024)).toFixed(2),
      heapTotalMb: (memoryUsage.heapTotal / (1024 * 1024)).toFixed(2),
      heapUsedMb: (memoryUsage.heapUsed / (1024 * 1024)).toFixed(2),
    },
    databaseConnected: isDatabaseConfigured(),
    cacheDir: config.CACHE_DIR,
    outputDir: config.OUTPUT_DIR,
  });
});

/**
 * POST /api/admin/quota/reset
 * Admin override: Reset quota for a specific user ID
 */
adminRouter.post("/quota/reset", async (req: Request, res: Response) => {
  const targetUserId = sanitizeInput(req.body.userId);
  if (!targetUserId) {
    return res.status(400).json({ error: "Missing required parameter 'userId'." });
  }

  if (isDatabaseConfigured()) {
    try {
      const today = new Date().toISOString().split("T")[0];
      await prisma.userQuota.upsert({
        where: { userId: targetUserId },
        update: {
          usedFreshCount: 0,
          usedCachedCount: 0,
          lastResetDate: today,
        },
        create: {
          userId: targetUserId,
          dailyFreshLimit: 3,
          usedFreshCount: 0,
          dailyCachedLimit: 10,
          usedCachedCount: 0,
          lastResetDate: today,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ error: "Failed to reset quota in database", details: err.message });
    }
  }

  const updatedQuota = await QuotaService.getQuota(targetUserId);
  return res.json({
    status: "ok",
    message: `Quota successfully reset for user ${targetUserId}`,
    quota: updatedQuota,
  });
});

/**
 * POST /api/admin/users/role
 * Admin override: Set user role ('user' | 'admin')
 */
adminRouter.post("/users/role", async (req: Request, res: Response) => {
  const targetUserId = sanitizeInput(req.body.userId);
  const targetRole = req.body.role === "admin" ? "admin" : "user";

  if (!targetUserId) {
    return res.status(400).json({ error: "Missing required parameter 'userId'." });
  }

  if (!isDatabaseConfigured()) {
    return res.status(503).json({ error: "Database not configured" });
  }

  try {
    const updatedUser = await prisma.user.update({
      where: { id: targetUserId },
      data: { role: targetRole },
      select: { id: true, name: true, email: true, role: true },
    });

    return res.json({
      status: "ok",
      message: `User ${targetUserId} role updated to ${targetRole}`,
      user: updatedUser,
    });
  } catch (err: any) {
    return res.status(500).json({ error: "Failed to update user role", details: err.message });
  }
});

/**
 * POST /api/admin/cache/clear
 * Clear temporary build artifacts and ephemeral cloned repos
 */
adminRouter.post("/cache/clear", (_req: Request, res: Response) => {
  try {
    const reposCache = path.join(CACHE_DIR, "repos");
    if (fs.existsSync(reposCache)) {
      const entries = fs.readdirSync(reposCache);
      for (const entry of entries) {
        fs.rmSync(path.join(reposCache, entry), { recursive: true, force: true });
      }
    }
    return res.json({ status: "ok", message: "Ephemeral repository cache cleared safely." });
  } catch (err: any) {
    return res.status(500).json({ error: "Failed to clear cache", details: err.message });
  }
});
