import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { isStaff } from "@/lib/auth/roles";
import { isResetTokenShape } from "@/lib/validation/password-reset";
import { db } from "../db";

// Token reset password admin (AUTH-08): 32 byte acak di tautan email, hanya hash SHA-256 yang disimpan.
export const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Buat token baru; token lama yang belum dipakai milik admin ini dibatalkan. */
export async function createResetToken(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await db.adminPasswordReset.deleteMany({ where: { userId } });
  await db.adminPasswordReset.create({
    data: { userId, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS) },
  });
  return token;
}

/** Permintaan reset yang masih berlaku untuk admin aktif, atau null. */
export async function findValidReset(token: unknown) {
  if (!isResetTokenShape(token)) return null;
  const reset = await db.adminPasswordReset.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: { id: true, name: true, role: true, banned: true } } },
  });
  if (!reset || reset.usedAt || reset.expiresAt.getTime() <= Date.now()) return null;
  if (!isStaff(reset.user.role) || reset.user.banned) return null;
  return reset;
}

/** Tandai terpakai secara atomik; false bila sudah dipakai oleh permintaan lain. */
export async function consumeReset(id: string) {
  const result = await db.adminPasswordReset.updateMany({
    where: { id, OR: [{ usedAt: null }, { usedAt: { isSet: false } }] },
    data: { usedAt: new Date() },
  });
  return result.count === 1;
}
