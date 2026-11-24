// Validasi formulir Kelola Tanya Jawab. Fungsi murni; dipakai server action dan unit test.
import { z } from "zod";
import { FAQ_CATEGORIES } from "@/content/copy/faq";
import { mentionsDose } from "@/lib/content/workflow";

export const FAQ_ANSWER_MAX = 2000;

const faqSchema = z.object({
  category: z.enum(FAQ_CATEGORIES, { error: "Pilih kategori" }),
  question: z.string().trim().min(5, "Pertanyaan minimal 5 karakter").max(200, "Pertanyaan maksimal 200 karakter"),
  // Spasi di tengah dipertahankan (baris baru tampil apa adanya), hanya ujungnya yang dipangkas.
  answer: z.string().trim().min(10, "Jawaban minimal 10 karakter").max(FAQ_ANSWER_MAX, `Jawaban maksimal ${FAQ_ANSWER_MAX} karakter`),
  kind: z.enum(["GENERAL", "CLINICAL"], { error: "Pilih jenis konten" }),
});

export type FaqData = z.infer<typeof faqSchema>;

type Result = { ok: true; data: FaqData } | { ok: false; errors: Record<string, string[]> };

export function parseFaqForm(values: Record<string, string>): Result {
  const parsed = faqSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, errors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]> };
  }
  // Takaran hanya boleh muncul di jawaban klinis yang ditinjau tenaga kesehatan.
  if (parsed.data.kind === "GENERAL" && mentionsDose(`${parsed.data.question}\n${parsed.data.answer}`)) {
    return {
      ok: false,
      errors: { kind: ["Jawaban memuat angka takaran (ml, mg, sachet, dll.). Pilih jenis Klinis agar ditinjau tenaga kesehatan."] },
    };
  }
  return { ok: true, data: { ...parsed.data, answer: parsed.data.answer.replaceAll("\r\n", "\n") } };
}
