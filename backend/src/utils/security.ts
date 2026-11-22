import bcrypt from "bcryptjs";
import path from "node:path";

const BCRYPT_SALT_ROUNDS = 12;

/**
 * Hash a password using bcrypt with 12 salt rounds
 */
export async function hashPassword(plainTextPassword: string): Promise<string> {
  if (!plainTextPassword || typeof plainTextPassword !== "string") {
    throw new Error("Password must be a non-empty string");
  }
  return bcrypt.hash(plainTextPassword, BCRYPT_SALT_ROUNDS);
}

/**
 * Verify a plain text password against a stored bcrypt hash using constant-time comparison
 */
export async function verifyPassword(plainTextPassword: string, storedHash: string): Promise<boolean> {
  if (!plainTextPassword || !storedHash) {
    return false;
  }
  return bcrypt.compare(plainTextPassword, storedHash);
}

/**
 * Validate password complexity:
 * - At least 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number or special character
 */
export function validatePasswordStrength(password: string): { valid: boolean; reason?: string } {
  if (typeof password !== "string" || password.length < 8) {
    return { valid: false, reason: "Password must be at least 8 characters long" };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, reason: "Password must contain at least one uppercase letter" };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, reason: "Password must contain at least one lowercase letter" };
  }
  if (!/[0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    return { valid: false, reason: "Password must contain at least one number or special character" };
  }
  return { valid: true };
}

/**
 * Sanitize untrusted text input against Cross-Site Scripting (XSS)
 * Encodes special characters and strips potential dangerous script payloads
 */
export function sanitizeInput(input: unknown): string {
  if (typeof input !== "string") {
    return "";
  }
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;")
    .trim();
}

/**
 * Sanitize file names to prevent directory traversal attacks (e.g. ../../)
 */
export function sanitizeFileName(fileName: string): string {
  const base = path.basename(fileName).replace(/[^a-zA-Z0-9_\-\.]/g, "");
  return base;
}

/**
 * Ensure resource ownership: Only the resource owner or an admin can access or mutate it
 */
export function assertOwnership(
  authenticatedUserId: string,
  targetUserId: string,
  role?: string
): boolean {
  if (role === "admin") {
    return true;
  }
  return authenticatedUserId === targetUserId;
}
