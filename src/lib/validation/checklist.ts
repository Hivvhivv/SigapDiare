// Validasi formulir Kelola Checklist. Fungsi murni; dipakai server action dan unit test.
import { z } from "zod";
import { mentionsDose } from "@/lib/content/workflow";

export const CHECKLIST_LABEL_MAX = 150;

const checklistItemSchema = z.object({
  label: z
    .string()
    .trim()
    .min(5, "Teks item minimal 5 karakter")
    .max(CHECKLIST_LABEL_MAX, `Teks item maksimal ${CHECKLIST_LABEL_MAX} karakter`),
  scope: z.enum(["PREVENTION", "EPISODE"], { error: "Pilih kelompok item" }),
  kind: z.enum(["GENERAL", "CLINICAL"], { error: "Pilih jenis konten" }),
});

export type ChecklistItemData = z.infer<typeof checklistItemSchema>;

type Result = { ok: true; data: ChecklistItemData } | { ok: false; errors: Record<string, string[]> };

export function parseChecklistItemForm(values: Record<string, string>): Result {
  const parsed = checklistItemSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, errors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]> };
  }
  // Item checklist tidak pernah memuat takaran, termasuk item klinis (CLAUDE.md aturan 2).
  if (mentionsDose(parsed.data.label)) {
    return {
      ok: false,
      errors: { label: ["Item checklist tidak boleh memuat angka takaran. Tulis \"sesuai anjuran tenaga kesehatan\"."] },
    };
  }
  // Item perawatan saat diare (CHECK-07) berasal dari konten klinis yang disetujui.
  if (parsed.data.scope === "EPISODE" && parsed.data.kind !== "CLINICAL") {
    return { ok: false, errors: { kind: ["Item Perawatan Saat Diare wajib berjenis Klinis agar ditinjau tenaga kesehatan."] } };
  }
  return { ok: true, data: { ...parsed.data, label: parsed.data.label.replace(/\s+/g, " ") } };
}
