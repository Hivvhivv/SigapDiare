// Validasi Pengingat SIGAP (REMIND-01). Fungsi murni; dipakai server action dan unit test.
import { z } from "zod";
import { jakartaLocalToUtc } from "@/lib/dates";
import { normalizeDueAt } from "@/lib/reminders/schedule";

export const REMINDER_TITLE_MAX = 80;
export const REMINDER_DESCRIPTION_MAX = 500;
const PAST_TOLERANCE_MS = 60 * 1000;

const reminderSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Nama pengingat minimal 3 karakter")
    .max(REMINDER_TITLE_MAX, `Nama pengingat maksimal ${REMINDER_TITLE_MAX} karakter`),
  description: z.string().trim().max(REMINDER_DESCRIPTION_MAX, `Keterangan maksimal ${REMINDER_DESCRIPTION_MAX} karakter`),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pilih tanggal"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Pilih jam"),
  repeat: z.enum(["ONCE", "DAILY"], { error: "Pilih pengulangan" }),
});

export type ReminderData = { title: string; description: string | null; dueAt: Date; repeat: "ONCE" | "DAILY" };

type Result = { ok: true; data: ReminderData } | { ok: false; errors: Record<string, string[]> };

/** Tanggal & jam dibaca sebagai WIB. Pengingat harian yang jamnya sudah lewat dimulai besok. */
export function parseReminderForm(values: Record<string, string>, now: Date): Result {
  const parsed = reminderSchema.safeParse(values);
  if (!parsed.success) return { ok: false, errors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]> };
  const { title, description, date, time, repeat } = parsed.data;

  const dueAt = jakartaLocalToUtc(`${date}T${time}`);
  if (!dueAt) return { ok: false, errors: { date: ["Tanggal atau jam tidak valid"] } };
  if (repeat === "ONCE" && dueAt.getTime() < now.getTime() - PAST_TOLERANCE_MS) {
    return { ok: false, errors: { date: ["Waktunya sudah lewat. Pilih tanggal dan jam yang akan datang."] } };
  }
  return {
    ok: true,
    data: { title, description: description.replaceAll("\r\n", "\n") || null, dueAt: normalizeDueAt(dueAt, repeat, now), repeat },
  };
}
