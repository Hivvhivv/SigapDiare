// Ringkasan Catatan Diare untuk ditunjukkan ke tenaga kesehatan (TRACK-07). Fungsi murni; teruji unit.
// Hanya menjumlahkan dan mendaftar data yang DICATAT orang tua. Tidak ada label diagnosis, derajat
// dehidrasi, atau penilaian "membaik/memburuk" (CLAUDE.md aturan 1).
import { localDateString } from "@/lib/dates";

const DAY_MS = 24 * 60 * 60 * 1000;
export const SUMMARY_DAY_OPTIONS = [7, 14, 30] as const;
const DEFAULT_DAYS = 14;

type Consistency = "NORMAL" | "SOFT" | "WATERY";
const CONSISTENCY_ORDER: Consistency[] = ["NORMAL", "SOFT", "WATERY"];

export type SummaryEntry = { recordedAt: Date; stoolCount: number; consistency: Consistency; vomitCount: number | null; dangerFlags: string[] };
export type SummaryCareLog = { type: "ORALIT" | "FLUID" | "ZINC"; amountMl: number | null; givenAt: Date };

export type SummaryDay = {
  dayKey: string;
  entryCount: number;
  stoolTotal: number;
  consistencies: Consistency[];
  /** null = tidak ada catatan muntah hari itu (bukan berarti tidak muntah). */
  vomitTotal: number | null;
  oralitMl: number;
  otherFluidMl: number;
  zinc: boolean;
  dangerEntries: number;
};

/**
 * Rentang ringkasan. `?hari=` yang valid diutamakan; tanpa itu, sejak awal pemantauan yang sedang
 * berjalan (maks. 30 hari), atau 14 hari terakhir.
 */
export function summaryRange(now: Date, episodeStartedAt: Date | null, requestedDays: unknown) {
  const days = Number(requestedDays);
  if ((SUMMARY_DAY_OPTIONS as readonly number[]).includes(days)) return { from: new Date(now.getTime() - days * DAY_MS), days };
  if (episodeStartedAt) {
    const max = new Date(now.getTime() - 30 * DAY_MS);
    return { from: episodeStartedAt > max ? episodeStartedAt : max, days: null };
  }
  return { from: new Date(now.getTime() - DEFAULT_DAYS * DAY_MS), days: DEFAULT_DAYS };
}

/** Rekap per hari (tanggal lokal), urut dari yang terlama. Hari tanpa catatan apa pun tidak ditampilkan. */
export function summarizeDays(entries: SummaryEntry[], careLogs: SummaryCareLog[], timeZone: string): SummaryDay[] {
  const days = new Map<string, SummaryDay>();
  const dayOf = (date: Date) => {
    const key = localDateString(date, timeZone);
    let day = days.get(key);
    if (!day) {
      day = { dayKey: key, entryCount: 0, stoolTotal: 0, consistencies: [], vomitTotal: null, oralitMl: 0, otherFluidMl: 0, zinc: false, dangerEntries: 0 };
      days.set(key, day);
    }
    return day;
  };

  for (const entry of entries) {
    const day = dayOf(entry.recordedAt);
    day.entryCount++;
    day.stoolTotal += entry.stoolCount;
    if (!day.consistencies.includes(entry.consistency)) day.consistencies.push(entry.consistency);
    if (entry.vomitCount !== null) day.vomitTotal = (day.vomitTotal ?? 0) + entry.vomitCount;
    if (entry.dangerFlags.length > 0) day.dangerEntries++;
  }
  for (const log of careLogs) {
    const day = dayOf(log.givenAt);
    if (log.type === "ZINC") day.zinc = true;
    else if (log.type === "ORALIT") day.oralitMl += log.amountMl ?? 0;
    else day.otherFluidMl += log.amountMl ?? 0;
  }

  return [...days.values()]
    .map((day) => ({ ...day, consistencies: CONSISTENCY_ORDER.filter((c) => day.consistencies.includes(c)) }))
    .sort((a, b) => a.dayKey.localeCompare(b.dayKey));
}
