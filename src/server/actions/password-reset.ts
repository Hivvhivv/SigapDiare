"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { RESET_COPY } from "@/content/copy/password-reset";
import { hashPassword } from "@/lib/auth/password";
import { isStaff } from "@/lib/auth/roles";
import { formString, type FormState } from "@/lib/form";
import { newPasswordSchema, resetRequestSchema } from "@/lib/validation/password-reset";
import { logAudit } from "../audit";
import { db } from "../db";
import { clientIp, HOUR, isRateLimited, recordAttempt } from "../rate-limit";
import { appUrl, sendEmail } from "../services/email";
import { consumeReset, createResetToken, findValidReset } from "../services/password-reset";
import { revokeAllSessions } from "../session";

/** Minta tautan reset (AUTH-08). Jawabannya selalu sama agar email admin tidak dapat ditebak. */
export async function requestAdminPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: formString(formData, "email") };
  const parsed = resetRequestSchema.safeParse(values);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };
  const sent: FormState = { ok: true, message: RESET_COPY.requestSent };

  const keys = [`reset-ip:${await clientIp()}`, `reset-email:${parsed.data.email}`];
  if (isRateLimited(keys[0], 5) || isRateLimited(keys[1], 3)) return sent;
  recordAttempt(keys[0], HOUR);
  recordAttempt(keys[1], HOUR);

  const user = await db.user.findFirst({
    where: { email: parsed.data.email },
    select: { id: true, name: true, email: true, role: true, banned: true, passwordHash: true },
  });
  if (!user?.email || !isStaff(user.role) || user.banned || !user.passwordHash) return sent;

  const base = appUrl();
  if (!base) {
    console.error("Reset password tidak dikirim: APP_URL belum diatur");
    return sent;
  }
  const token = await createResetToken(user.id);
  const link = `${base}/admin/lupa-password/atur?token=${token}`;
  await sendEmail({ to: user.email, subject: RESET_COPY.emailSubject, text: RESET_COPY.emailBody(user.name, link) });
  await logAudit(user.id, "admin.reset_password_request", user.id);
  return sent;
}

/** Simpan password baru dari tautan email. Semua sesi lama dicabut. */
export async function completeAdminPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const token = formString(formData, "token");
  const reset = await findValidReset(token);
  if (!reset) return { message: RESET_COPY.invalidLink };

  const parsed = newPasswordSchema.safeParse({ password: formString(formData, "password"), confirm: formString(formData, "confirm") });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  // Klaim token dulu: dua kiriman bersamaan tidak bisa sama-sama mengganti password.
  if (!(await consumeReset(reset.id))) return { message: RESET_COPY.invalidLink };
  await db.user.update({
    where: { id: reset.user.id },
    data: { passwordHash: await hashPassword(parsed.data.password), mustChangePassword: false },
  });
  await db.adminPasswordReset.deleteMany({ where: { userId: reset.user.id, id: { not: reset.id } } });
  await revokeAllSessions(reset.user.id);
  await logAudit(reset.user.id, "admin.reset_password_email", reset.user.id);
  redirect("/admin/masuk?reset=1");
}
