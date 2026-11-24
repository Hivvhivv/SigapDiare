// Riwayat checklist per minggu (Senin–Minggu). Semua tanggal berupa tengah malam UTC dari tanggal lokal,
// sama dengan kolom ChecklistDay.date.

const DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_WEEKS_BACK = 52;

/** Senin dari minggu yang memuat `date`. */
export function startOfWeek(date: Date): Date {
  const day = date.getUTCDay(); // 0 = Minggu
  const diff = day === 0 ? 6 : day - 1;
  return new Date(date.getTime() - diff * DAY_MS);
}

/** Tujuh tanggal (Senin–Minggu) untuk minggu ke-`offset` relatif terhadap minggu `today` (0 = minggu ini, -1 = minggu lalu). */
export function weekDays(today: Date, offset: number): Date[] {
  const monday = new Date(startOfWeek(today).getTime() + offset * 7 * DAY_MS);
  return Array.from({ length: 7 }, (_, i) => new Date(monday.getTime() + i * DAY_MS));
}

/** Offset minggu paling awal yang masih masuk akal (minggu pendaftaran, maksimal 52 minggu ke belakang). */
export function earliestWeekOffset(today: Date, firstDay: Date): number {
  const weeks = Math.round((startOfWeek(today).getTime() - startOfWeek(firstDay).getTime()) / (7 * DAY_MS));
  return 0 - Math.min(Math.max(weeks, 0), MAX_WEEKS_BACK);
}

/** Baca parameter ?minggu= dengan aman; nilai di luar rentang dijepit. */
export function parseWeekOffset(value: string | string[] | undefined, earliest: number): number {
  const n = typeof value === "string" && /^-?\d+$/.test(value) ? Number(value) : 0;
  return Math.min(0, Math.max(earliest, n));
}

export type DayStatus = "future" | "empty" | "recorded";

export type ChecklistDaySummary = { date: Date; status: DayStatus; checkedIds: string[] };

export function summarizeWeek(days: Date[], today: Date, records: Map<number, string[]>, knownIds: Set<string>) {
  const summaries: ChecklistDaySummary[] = days.map((date) => {
    if (date.getTime() > today.getTime()) return { date, status: "future", checkedIds: [] };
    const record = records.get(date.getTime());
    if (!record) return { date, status: "empty", checkedIds: [] };
    // Item yang sudah dihapus admin tidak dihitung.
    return { date, status: "recorded", checkedIds: record.filter((id) => knownIds.has(id)) };
  });
  const recorded = summaries.filter((d) => d.status === "recorded");
  return {
    days: summaries,
    recordedDays: recorded.length,
    totalChecks: recorded.reduce((sum, d) => sum + d.checkedIds.length, 0),
  };
}
