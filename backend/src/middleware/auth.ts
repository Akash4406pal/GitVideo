import type { Request, Response, NextFunction } from "express";
import crypto from "node:crypto";
import { config } from "../config/env.js";
import { prisma, isDatabaseConfigured } from "../db/prisma.js";

export interface AuthenticatedUser {
  id: string;
  role: "user" | "admin";
  email?: string;
  name?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

/**
 * Constant-time string comparison to prevent timing attacks
 */
function safeCompare(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    // Perform dummy comparison to keep constant execution time
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Authentication extraction middleware:
 * Validates bearer token, admin token, or verified user credentials
 */
export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  const adminTokenHeader = req.headers["x-admin-token"]?.toString();
  const userIdHeader = req.headers["x-user-id"]?.toString();

  // 1. Check for valid Admin Secret Key
  if (config.ADMIN_SECRET_KEY && adminTokenHeader) {
    if (safeCompare(adminTokenHeader, config.ADMIN_SECRET_KEY)) {
      req.user = {
        id: "admin_master",
        role: "admin",
        name: "System Administrator",
      };
      return next();
    }
  }

  // 2. Check for Bearer token
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.substring(7).trim();

    // Check if token matches configured internal API secret
    if (config.INTERNAL_API_SECRET && safeCompare(token, config.INTERNAL_API_SECRET)) {
      req.user = {
        id: userIdHeader || "service_worker",
        role: "admin",
      };
      return next();
    }

    // Check if token matches NextAuth secret or token verification
    if (config.NEXTAUTH_SECRET && safeCompare(token, config.NEXTAUTH_SECRET)) {
      req.user = {
        id: userIdHeader || "verified_user",
        role: "user",
      };
      return next();
    }
  }

  // 3. User ID lookup from Database if configured
  if (userIdHeader && isDatabaseConfigured()) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userIdHeader },
        select: { id: true, role: true, email: true, name: true },
      });

      if (user) {
        req.user = {
          id: user.id,
          role: (user.role as "user" | "admin") || "user",
          email: user.email || undefined,
          name: user.name || undefined,
        };
        return next();
      }
    } catch (err) {
      // ignore db error, proceed to fallback
    }
  }

  // 4. Development mode fallback (never allowed in production)
  if (config.NODE_ENV !== "production") {
    req.user = {
      id: userIdHeader || "dev_user",
      role: "user",
      name: "Local Developer",
    };
    return next();
  }

  // Unauthenticated in production
  next();
}

/**
 * Middleware: Strictly requires an authenticated user
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({
      error: "Unauthorized",
      message: "Authentication required to access this endpoint.",
    });
    return;
  }
  next();
}

/**
 * Middleware: Strictly requires admin privileges (RBAC)
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({
      error: "Unauthorized",
      message: "Authentication required.",
    });
    return;
  }

  if (req.user.role !== "admin") {
    res.status(403).json({
      error: "Forbidden",
      message: "Administrator privileges required to access this resource.",
    });
    return;
  }

  next();
}
