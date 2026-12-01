// Validasi Panduan Takaran: formulir admin (GuidanceRule) dan isian responden (CALC-01).
// Fungsi murni; dipakai server action dan unit test.
import { z } from "zod";
import { GUIDANCE_SUBJECTS } from "@/content/copy/guidance";
import { GUIDANCE_TEXT_MAX, MAX_CHILD_AGE_MONTHS, type GuidanceContent } from "@/lib/guidance/rules";
import type { DangerInput } from "@/lib/safety/danger-signs";
import { CONDITION, DRINKING } from "./tracker";

const REFERENCE_MAX = 300;
const REFERENCES_MAX = 10;

// String kosong = belum diisi (z.coerce akan mengubahnya menjadi 0).
const age = (label: string) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.coerce
      .number({ error: `${label} wajib diisi` })
      .int(`${label} harus bilangan bulat`)
      .min(0, `${label} minimal 0`)
      .max(MAX_CHILD_AGE_MONTHS, `${label} maksimal ${MAX_CHILD_AGE_MONTHS}`),
  );

const required = (label: string) =>
  z.string().trim().min(1, `${label} wajib diisi`).max(GUIDANCE_TEXT_MAX, `${label} maksimal ${GUIDANCE_TEXT_MAX} karakter`);

const ruleSchema = z.object({
  subject: z.enum(GUIDANCE_SUBJECTS, { error: "Pilih oralit atau zinc" }),
  minAgeMonths: age("Usia awal"),
  maxAgeMonths: age("Usia akhir"),
  dose: required("Takaran"),
  howTo: required("Cara pemberian"),
  notes: z.string().trim().max(GUIDANCE_TEXT_MAX, `Catatan maksimal ${GUIDANCE_TEXT_MAX} karakter`),
  seekCare: required("Kapan perlu pemeriksaan"),
  references: z.string(),
});

export type GuidanceRuleData = {
  subject: (typeof GUIDANCE_SUBJECTS)[number];
  minAgeMonths: number;
  maxAgeMonths: number;
  content: GuidanceContent;
  references: string[];
};

type Errors = Record<string, string[]>;
type Parsed<T> = { ok: true; data: T } | { ok: false; errors: Errors };

const tidy = (value: string) => value.replaceAll("\r\n", "\n");

export function parseGuidanceRuleForm(values: Record<string, string>): Parsed<GuidanceRuleData> {
  const parsed = ruleSchema.safeParse(values);
  if (!parsed.success) return { ok: false, errors: z.flattenError(parsed.error).fieldErrors as Errors };
  const d = parsed.data;
  if (d.minAgeMonths > d.maxAgeMonths) {
    return { ok: false, errors: { maxAgeMonths: ["Usia akhir tidak boleh lebih kecil dari usia awal"] } };
  }
  const references = tidy(d.references)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  // Materi klinis wajib mencantumkan sumber referensi (PRD §8).
  if (references.length === 0) return { ok: false, errors: { references: ["Cantumkan minimal satu sumber referensi"] } };
  if (references.length > REFERENCES_MAX) return { ok: false, errors: { references: [`Maksimal ${REFERENCES_MAX} referensi`] } };
  if (references.some((ref) => ref.length > REFERENCE_MAX)) {
    return { ok: false, errors: { references: [`Setiap referensi maksimal ${REFERENCE_MAX} karakter`] } };
  }
  return {
    ok: true,
    data: {
      subject: d.subject,
      minAgeMonths: d.minAgeMonths,
      maxAgeMonths: d.maxAgeMonths,
      content: { dose: tidy(d.dose), howTo: tidy(d.howTo), notes: tidy(d.notes), seekCare: tidy(d.seekCare) },
      references,
    },
  };
}

type Get = (key: string) => string | null;

/** Jawaban skrining tanda bahaya. Tidak dijawab = null (tidak dilaporkan). */
export function readScreening(get: Get): DangerInput {
  const pick = <T extends readonly string[]>(key: string, values: T) => {
    const raw = get(key) ?? "";
    return (values as readonly string[]).includes(raw) ? (raw as T[number]) : null;
  };
  const check = (key: string) => (get(key) === "on" ? true : null);
  return {
    generalCondition: pick("generalCondition", CONDITION),
    drinkingAbility: pick("drinkingAbility", DRINKING),
    bloodInStool: get("bloodInStool") === "ya" ? true : get("bloodInStool") === "tidak" ? false : null,
    persistentVomiting: check("persistentVomiting"),
    sunkenEyes: check("sunkenEyes"),
    dryMouth: check("dryMouth"),
    worsening: check("worsening"),
  };
}

/** Usia anak dalam bulan (CALC-01). Dibaca terpisah dari skrining: tanda bahaya tetap diperiksa walau usia salah isi. */
export function parseCheckAge(get: Get): Parsed<number> {
  const result = age("Usia anak").safeParse(get("ageMonths") ?? "");
  if (!result.success) return { ok: false, errors: { ageMonths: [result.error.issues[0]?.message ?? "Isi usia anak dalam bulan"] } };
  return { ok: true, data: result.data };
}
