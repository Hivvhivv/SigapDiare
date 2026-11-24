import { z } from "zod";
import { normalizeIndonesianPhone } from "@/lib/phone";

/** Kata yang harus diketik responden untuk menghapus akunnya. */
export const DELETE_CONFIRM_WORD = "HAPUS";

export function isDeleteConfirmed(input: string) {
  return input.trim().toUpperCase() === DELETE_CONFIRM_WORD;
}

/** Nama responden; dipakai saat daftar (AUTH-02) dan ubah akun (AUTH-11). */
export const respondentNameSchema = z.string().trim().min(2, "Nama minimal 2 huruf").max(100, "Nama terlalu panjang");

export const INVALID_PHONE_MESSAGE = "Format nomor HP tidak valid. Contoh: 081234567890";

const accountSchema = z.object({
  name: respondentNameSchema,
  phone: z.string().trim().min(1, "Nomor HP wajib diisi"),
});

type Result = { ok: true; data: { name: string; phoneNumber: string } } | { ok: false; errors: Record<string, string[]> };

/** Formulir ubah nama & nomor HP. Nomor dinormalkan ke +628…. */
export function parseAccountForm(values: Record<string, string>): Result {
  const parsed = accountSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, errors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]> };
  }
  const phoneNumber = normalizeIndonesianPhone(parsed.data.phone);
  if (!phoneNumber) return { ok: false, errors: { phone: [INVALID_PHONE_MESSAGE] } };
  return { ok: true, data: { name: parsed.data.name.replace(/\s+/g, " "), phoneNumber } };
}
