// Pemilihan GuidanceRule per usia. Fungsi murni; dipakai server dan unit test.
// Tidak ada nilai takaran bawaan: bila tidak ada aturan yang cocok, hasilnya null (CALC-06).
import { z } from "zod";
import { GUIDANCE_SUBJECTS, type GuidanceSubject } from "@/content/copy/guidance";

export const MAX_CHILD_AGE_MONTHS = 59; // balita: 0–59 bulan

export const GUIDANCE_TEXT_MAX = 1500;

const text = (min: number) => z.string().trim().min(min).max(GUIDANCE_TEXT_MAX);

export const guidanceContentSchema = z.object({
  dose: text(1),
  howTo: text(1),
  notes: z.string().trim().max(GUIDANCE_TEXT_MAX).default(""),
  seekCare: text(1),
});

export type GuidanceContent = z.infer<typeof guidanceContentSchema>;

/** Isi JSON dari database; null bila rusak/tidak lengkap (tidak ditampilkan ke responden). */
export function parseGuidanceContent(value: unknown): GuidanceContent | null {
  const parsed = guidanceContentSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export type AgeRange = { minAgeMonths: number; maxAgeMonths: number };

export function rangesOverlap(a: AgeRange, b: AgeRange) {
  return a.minAgeMonths <= b.maxAgeMonths && b.minAgeMonths <= a.maxAgeMonths;
}

export function formatAgeRange({ minAgeMonths, maxAgeMonths }: AgeRange) {
  return minAgeMonths === maxAgeMonths ? `${minAgeMonths} bulan` : `${minAgeMonths}–${maxAgeMonths} bulan`;
}

type Rule = AgeRange & { subject: string };

/** Aturan untuk usia tertentu per subject; null bila belum ada (jangan pernah memakai nilai bawaan). */
export function pickRules<T extends Rule>(rules: T[], ageMonths: number): Record<GuidanceSubject, T | null> {
  const result = {} as Record<GuidanceSubject, T | null>;
  for (const subject of GUIDANCE_SUBJECTS) {
    const matches = rules.filter((r) => r.subject === subject && r.minAgeMonths <= ageMonths && ageMonths <= r.maxAgeMonths);
    // Rentang yang tumpang tindih ditolak saat disimpan; bila tetap terjadi, jangan menebak.
    result[subject] = matches.length === 1 ? matches[0] : null;
  }
  return result;
}
