import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { getDb } from "./db";

export const COOKIE_NAME = "savereel_admin_session";
export const FALLBACK_COOKIE_NAME = "mediasaver_admin_session";
const JWT_SECRET = process.env.ADMIN_JWT_SECRET || "savereel_super_secret_jwt_admin_key_2026";
const SESSION_EXPIRE_HOURS = 24;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

export interface AdminUserRecord {
  id: number;
  username: string;
  password_hash: string;
  is_active: number;
  failed_login_attempts: number;
  locked_until: string | null;
  created_at: string;
  last_login: string | null;
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(plain: string, hash: string): boolean {
  try {
    return bcrypt.compareSync(plain, hash);
  } catch {
    return false;
  }
}

export function signAdminToken(username: string): string {
  return jwt.sign(
    { sub: username, role: "admin" },
    JWT_SECRET,
    { expiresIn: `${SESSION_EXPIRE_HOURS}h` }
  );
}

export function verifyAdminToken(token: string): { sub: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { sub: string };
  } catch {
    return null;
  }
}

export async function logAuditEvent(ip: string, user: string, action: string, details: string = "") {
  try {
    const db = await getDb();
    await db.run(
      "INSERT INTO audit_log (ip, user, action, details, timestamp) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)",
      [ip, user, action, details]
    );
  } catch (err) {
    console.error("Failed to log audit event:", err);
  }
}

export async function authenticateAdmin(
  username: string,
  pass: string,
  ip: string
): Promise<{ success: boolean; token?: string; user?: AdminUserRecord; message: string }> {
  const db = await getDb();
  const user = await db.get<AdminUserRecord>(
    "SELECT * FROM admin_users WHERE username = ?",
    [username]
  );

  if (!user) {
    await logAuditEvent(ip, username, "login_failed", "User not found");
    return { success: false, message: "Invalid username or password" };
  }

  const now = new Date();

  // Check lockout
  if (user.locked_until) {
    const lockedUntilDate = new Date(user.locked_until);
    if (lockedUntilDate > now) {
      const remainingMin = Math.ceil((lockedUntilDate.getTime() - now.getTime()) / 60000);
      await logAuditEvent(ip, username, "login_blocked", `Locked until ${user.locked_until}`);
      return {
        success: false,
        message: `Account is locked due to too many failed attempts. Try again in ${remainingMin} minute(s).`,
      };
    }
  }

  // Verify password
  const isValid = verifyPassword(pass, user.password_hash);

  if (!isValid) {
    const newAttempts = user.failed_login_attempts + 1;
    let lockUntilStr: string | null = null;

    if (newAttempts >= MAX_FAILED_ATTEMPTS) {
      const lockUntil = new Date(now.getTime() + LOCKOUT_MINUTES * 60000);
      lockUntilStr = lockUntil.toISOString();
      await db.run(
        "UPDATE admin_users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?",
        [newAttempts, lockUntilStr, user.id]
      );
      await logAuditEvent(ip, username, "account_locked", `Locked for ${LOCKOUT_MINUTES}m after ${newAttempts} failed attempts`);
      return {
        success: false,
        message: `Too many failed attempts. Account locked for ${LOCKOUT_MINUTES} minutes.`,
      };
    } else {
      await db.run(
        "UPDATE admin_users SET failed_login_attempts = ? WHERE id = ?",
        [newAttempts, user.id]
      );
      await logAuditEvent(ip, username, "login_failed", `Attempt ${newAttempts}/${MAX_FAILED_ATTEMPTS}`);
      return {
        success: false,
        message: `Invalid username or password (${MAX_FAILED_ATTEMPTS - newAttempts} attempts remaining)`,
      };
    }
  }

  // Successful login -> Reset lockout & failed attempts
  await db.run(
    "UPDATE admin_users SET failed_login_attempts = 0, locked_until = NULL, last_login = CURRENT_TIMESTAMP WHERE id = ?",
    [user.id]
  );

  const token = signAdminToken(user.username);
  await logAuditEvent(ip, user.username, "login_success", "Admin login successful");

  return {
    success: true,
    token,
    user,
    message: "Login successful",
  };
}

export async function getAuthenticatedAdmin(req: NextRequest | Request): Promise<AdminUserRecord | null> {
  let token: string | undefined;

  // 1. Check cookies
  if ("cookies" in req && typeof (req as any).cookies.get === "function") {
    token = (req as any).cookies.get(COOKIE_NAME)?.value || (req as any).cookies.get(FALLBACK_COOKIE_NAME)?.value;
  }

  // 2. Fallback to Authorization header
  if (!token) {
    const authHeader = req.headers.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    }
  }

  if (!token) {
    return null;
  }

  const decoded = verifyAdminToken(token);
  if (!decoded || !decoded.sub) {
    return null;
  }

  const db = await getDb();
  const user = await db.get<AdminUserRecord>(
    "SELECT * FROM admin_users WHERE username = ? AND is_active = 1",
    [decoded.sub]
  );

  return user || null;
}
