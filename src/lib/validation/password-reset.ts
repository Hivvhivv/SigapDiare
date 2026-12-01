// Validasi reset password admin lewat email (AUTH-08). Fungsi murni; dipakai server action dan unit test.
import { z } from "zod";
import { MIN_ADMIN_PASSWORD_LENGTH } from "@/lib/auth/password";

export const resetRequestSchema = z.object({
  email: z.email("Format email tidak valid").max(200).transform((v) => v.trim().toLowerCase()),
});

export const newPasswordSchema = z
  .object({
    password: z.string().min(MIN_ADMIN_PASSWORD_LENGTH, `Password minimal ${MIN_ADMIN_PASSWORD_LENGTH} karakter`).max(200, "Password terlalu panjang"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Konfirmasi password tidak sama" });

/** Token di tautan: 32 byte base64url (43 karakter). Bentuk lain langsung ditolak tanpa query database. */
export function isResetTokenShape(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
}
