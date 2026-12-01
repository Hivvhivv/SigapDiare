// Validasi profil anak (CHILD-02, CHILD-04, CHILD-05). Fungsi murni; dipakai server action dan unit test.
import { z } from "zod";
import { CHILD_AVATAR_KEYS } from "@/content/copy/avatars";
import { ageInMonths, dateOnlyToUtc } from "@/lib/dates";

export const MAX_CHILD_AGE_MONTHS = 59;

const childSchema = z.object({
  nickname: z.string().trim().min(1, "Nama panggilan wajib diisi").max(40, "Nama panggilan terlalu panjang"),
  birthDate: z.iso.date("Tanggal lahir wajib diisi"),
  sex: z.enum(["MALE", "FEMALE"], { error: "Pilih jenis kelamin" }),
  weightKg: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v.replace(",", "."))))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 1 && v <= 40), "Berat badan antara 1 dan 40 kg"),
  // Kosong = tanpa avatar (huruf awal nama). Nilai di luar daftar ditolak.
  avatarKey: z.union([z.literal(""), z.enum(CHILD_AVATAR_KEYS)], { error: "Pilih avatar dari daftar" }),
});

export type ChildData = {
  nickname: string;
  birthDate: Date;
  sex: "MALE" | "FEMALE";
  weightKg: number | null;
  avatarKey: string | null;
};

type Result = { ok: true; data: ChildData } | { ok: false; errors: Record<string, string[]> };

/** `today` = tanggal lokal pengguna (tengah malam UTC). */
export function parseChildForm(values: Record<string, string>, today: Date): Result {
  const parsed = childSchema.safeParse(values);
  if (!parsed.success) return { ok: false, errors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]> };

  const birthDate = dateOnlyToUtc(parsed.data.birthDate);
  if (birthDate > today) return { ok: false, errors: { birthDate: ["Tanggal lahir tidak boleh di masa depan"] } };
  if (ageInMonths(birthDate, today) > MAX_CHILD_AGE_MONTHS) {
    return { ok: false, errors: { birthDate: ["SIGAP DIARE ditujukan untuk anak usia 0–59 bulan (balita)"] } };
  }
  return {
    ok: true,
    data: {
      nickname: parsed.data.nickname,
      birthDate,
      sex: parsed.data.sex,
      weightKg: parsed.data.weightKg,
      avatarKey: parsed.data.avatarKey || null,
    },
  };
}
