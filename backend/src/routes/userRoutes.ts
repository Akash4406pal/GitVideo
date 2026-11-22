import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { QuotaService } from "../services/quotaService.js";
import { prisma, isDatabaseConfigured } from "../db/prisma.js";
import { authLimiter } from "../middleware/rateLimit.js";
import { hashPassword, verifyPassword, validatePasswordStrength, sanitizeInput, assertOwnership } from "../utils/security.js";

export const userRouter = Router();

// Apply auth rate limiter
userRouter.use(authLimiter);

const SyncUserSchema = z.object({
  id: z.string().min(1).max(128).optional(),
  name: z.string().max(100).optional(),
  email: z.string().email().max(150).optional(),
  image: z.string().url().max(500).optional(),
  provider: z.string().max(50).optional(),
});

const RegisterUserSchema = z.object({
  email: z.string().email().max(150),
  password: z.string().min(8).max(100),
  name: z.string().max(100).optional(),
});

const LoginUserSchema = z.object({
  email: z.string().email().max(150),
  password: z.string().min(1).max(100),
});

/**
 * GET /api/user/quota
 * Retrieves remaining daily credits for current user
 */
userRouter.get("/quota", async (req: Request, res: Response) => {
  const effectiveId = req.user?.id || req.headers["x-user-id"]?.toString() || "dev_user";
  const quota = await QuotaService.getQuota(effectiveId);

  return res.json({
    authenticated: Boolean(req.user),
    ...quota,
    remaining: quota.freshRemaining,
    total: quota.freshTotal,
  });
});

/**
 * POST /api/user/sync
 * Securely synchronize user profile from OAuth session
 */
userRouter.post("/sync", async (req: Request, res: Response) => {
  const parseResult = SyncUserSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ error: "Validation error", issues: parseResult.error.issues });
  }

  const { id, name, email, image, provider } = parseResult.data;
  const targetId = id || req.headers["x-user-id"]?.toString();

  if (!targetId) {
    return res.status(400).json({ error: "Missing user ID" });
  }

  // Authorization check: User can only sync their own record
  if (req.user && !assertOwnership(req.user.id, targetId, req.user.role)) {
    return res.status(403).json({ error: "Forbidden", message: "Cannot modify other user profiles." });
  }

  const sanitizedName = name ? sanitizeInput(name) : undefined;
  const sanitizedProvider = provider ? sanitizeInput(provider) : undefined;

  if (isDatabaseConfigured()) {
    try {
      await prisma.user.upsert({
        where: { id: targetId },
        update: {
          name: sanitizedName,
          email: email || undefined,
          image: image || undefined,
          provider: sanitizedProvider,
        },
        create: {
          id: targetId,
          name: sanitizedName || null,
          email: email || null,
          image: image || null,
          provider: sanitizedProvider || null,
          role: "user",
        },
      });
    } catch (err) {
      console.warn(`[UserRoutes] Failed to sync user ${targetId}:`, err);
    }
  }

  const quota = await QuotaService.getQuota(targetId);
  return res.json({
    status: "ok",
    userId: targetId,
    quota,
  });
});

/**
 * POST /api/user/register
 * Secure registration with salt-hashed bcrypt passwords
 */
userRouter.post("/register", async (req: Request, res: Response) => {
  const parseResult = RegisterUserSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ error: "Invalid registration payload", issues: parseResult.error.issues });
  }

  const { email, password, name } = parseResult.data;

  // Validate password strength
  const strengthCheck = validatePasswordStrength(password);
  if (!strengthCheck.valid) {
    return res.status(400).json({ error: "Weak password", message: strengthCheck.reason });
  }

  if (!isDatabaseConfigured()) {
    return res.status(503).json({ error: "Database not configured for credentials authentication" });
  }

  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: "Conflict", message: "An account with this email already exists" });
    }

    // Hash password with bcrypt cost factor 12
    const passwordHash = await hashPassword(password);
    const sanitizedName = name ? sanitizeInput(name) : email.split("@")[0];

    const newUser = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name: sanitizedName,
        provider: "credentials",
        role: "user",
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });

    return res.status(201).json({
      status: "ok",
      message: "User registered successfully",
      user: newUser,
    });
  } catch (err: any) {
    console.error("[UserRoutes] Register error:", err);
    return res.status(500).json({ error: "Internal error during registration" });
  }
});

/**
 * POST /api/user/verify-credentials
 * Constant-time password verification for NextAuth credentials provider
 */
userRouter.post("/verify-credentials", async (req: Request, res: Response) => {
  const parseResult = LoginUserSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ error: "Invalid login payload" });
  }

  const { email, password } = parseResult.data;

  if (!isDatabaseConfigured()) {
    return res.status(503).json({ error: "Database not configured" });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, name: true, image: true, role: true, passwordHash: true },
    });

    if (!user || !user.passwordHash) {
      // Fake bcrypt verify to mitigate timing attacks against non-existent users
      await verifyPassword(password, "$2a$12$e80yqR3hCj3kP4aD7qHqEuRzH7.fW4FkI8rFkR9I7iE9ZpQzO5G1S");
      return res.status(401).json({ error: "InvalidCredentials", message: "Invalid email or password" });
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: "InvalidCredentials", message: "Invalid email or password" });
    }

    return res.json({
      status: "ok",
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.image,
        role: user.role,
      },
    });
  } catch (err: any) {
    console.error("[UserRoutes] Verify credentials error:", err);
    return res.status(500).json({ error: "Authentication check failed" });
  }
});
