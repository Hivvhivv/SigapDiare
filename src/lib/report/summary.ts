// Perhitungan laporan admin (ADMIN-10). Fungsi murni; dipakai query, ekspor, dan unit test.
// Data hanya memakai kode responden, tidak pernah nama/nomor HP/kode akses.

const DAY_MS = 24 * 60 * 60 * 1000;
export const DEFAULT_RANGE_DAYS = 30;
export const MAX_RANGE_DAYS = 366;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const toDate = (value: string) => new Date(`${value}T00:00:00.000Z`);
const toStr = (date: Date) => date.toISOString().slice(0, 10);
/** Tanggal YYYY-MM-DD yang benar-benar ada (2026-02-31 ditolak). */
const isDate = (value: unknown): value is string => {
  if (typeof value !== "string" || !DATE.test(value)) return false;
  const date = toDate(value);
  return !Number.isNaN(date.getTime()) && toStr(date) === value;
};

export type DateRange = { from: string; to: string; days: string[] };

/**
 * Rentang tanggal laporan (YYYY-MM-DD, tanggal lokal). Bawaan 30 hari terakhir; nilai tidak valid diabaikan,
 * tanggal masa depan dijepit ke hari ini, dan rentang dibatasi 366 hari.
 */
export function parseRange(from: unknown, to: unknown, today: string): DateRange {
  let end = isDate(to) ? to : today;
  if (end > today) end = today;
  const defaultStart = toStr(new Date(toDate(end).getTime() - (DEFAULT_RANGE_DAYS - 1) * DAY_MS));
  let start = isDate(from) ? from : defaultStart;
  if (start > end) start = end;
  const earliest = toStr(new Date(toDate(end).getTime() - (MAX_RANGE_DAYS - 1) * DAY_MS));
  if (start < earliest) start = earliest;

  const days: string[] = [];
  for (let t = toDate(start).getTime(); t <= toDate(end).getTime(); t += DAY_MS) days.push(toStr(new Date(t)));
  return { from: start, to: end, days };
}

export const REPORT_PERIODS = [
  { key: "7", label: "7 hari terakhir" },
  { key: "30", label: "30 hari terakhir" },
  { key: "semua", label: "Seluruhnya" },
] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number]["key"] | "kustom";
const DEFAULT_PERIOD_DAYS = 7;

/**
 * Rentang laporan dari parameter URL. Tanggal manual (`dari`/`sampai`) diutamakan; selain itu pilihan cepat
 * `periode`: 7 hari (bawaan), 30 hari, atau seluruhnya sejak `earliest` (tanggal data pertama). Tetap dibatasi
 * MAX_RANGE_DAYS; `capped` menandai data yang lebih lama tidak ikut ditampilkan.
 */
export function parseReportPeriod(
  params: { periode?: unknown; dari?: unknown; sampai?: unknown },
  today: string,
  earliest: string | null,
): DateRange & { period: ReportPeriod; capped: boolean } {
  if (isDate(params.dari) || isDate(params.sampai)) {
    const range = parseRange(params.dari, params.sampai, today);
    return { ...range, period: "kustom", capped: false };
  }
  const daysBack = (days: number) => toStr(new Date(toDate(today).getTime() - (days - 1) * DAY_MS));
  if (params.periode === "semua") {
    const start = earliest && isDate(earliest) && earliest < today ? earliest : today;
    const range = parseRange(start, today, today);
    return { ...range, period: "semua", capped: range.from > start };
  }
  const days = params.periode === "30" ? 30 : DEFAULT_PERIOD_DAYS;
  return { ...parseRange(daysBack(days), today, today), period: days === 30 ? "30" : "7", capped: false };
}

export const ACTIVITY_COLUMNS = [
  { type: "lesson.view", label: "Materi dibuka", csv: "materi_dibuka" },
  { type: "checklist.save", label: "Checklist disimpan", csv: "checklist_disimpan" },
  { type: "tracker.save", label: "Catatan diare", csv: "catatan_diare" },
  { type: "danger.alert_shown", label: "Peringatan tanda bahaya", csv: "peringatan_tanda_bahaya" },
  { type: "eval.submit", label: "Kuis selesai", csv: "kuis_selesai" },
] as const;

export type ActivityType = (typeof ACTIVITY_COLUMNS)[number]["type"];
export type DailyActivity = { date: string; activeUsers: number; counts: Record<ActivityType, number> };

/** Kelompokkan event per tanggal lokal. `localDate` mengubah waktu event menjadi YYYY-MM-DD lokal. */
export function dailyActivity(
  days: string[],
  events: { type: string; userId: string | null; createdAt: Date }[],
  localDate: (date: Date) => string,
): DailyActivity[] {
  const empty = () => Object.fromEntries(ACTIVITY_COLUMNS.map((c) => [c.type, 0])) as Record<ActivityType, number>;
  const rows = new Map(days.map((date) => [date, { date, users: new Set<string>(), counts: empty() }]));
  for (const event of events) {
    const row = rows.get(localDate(event.createdAt));
    if (!row) continue;
    if (event.userId) row.users.add(event.userId);
    if (event.type in row.counts) row.counts[event.type as ActivityType] += 1;
  }
  return [...rows.values()].map(({ date, users, counts }) => ({ date, activeUsers: users.size, counts }));
}

export type Phase = "PRETEST" | "POSTTEST";
export type AttemptInput = {
  participantId: string;
  phase: Phase;
  version: number;
  submittedAt: Date;
  totalScore: number | null;
};
export type PhaseResult = { version: number; submittedAt: Date; totalScore: number | null };
export type ParticipantRow = {
  code: string;
  seq: number;
  pretest: PhaseResult | null;
  posttest: PhaseResult | null;
  /** posttest − pretest, hanya bila keduanya sudah berskor lengkap. */
  difference: number | null;
  /** null bila akun sudah dihapus (pemakaian tidak lagi dapat dihitung). */
  usage: { lessonsRead: number; checklistDays: number; trackerEntries: number } | null;
};

/** Satu baris per kode responden. Bila ada beberapa versi instrumen per fase, dipakai versi terbaru yang dikirim. */
export function buildParticipantRows(
  participants: { id: string; code: string; seq: number; userId: string | null }[],
  attempts: AttemptInput[],
  usageByUser: Map<string, { lessonsRead: number; checklistDays: number; trackerEntries: number }>,
): ParticipantRow[] {
  const latest = new Map<string, PhaseResult>();
  for (const a of attempts) {
    const key = `${a.participantId}:${a.phase}`;
    const current = latest.get(key);
    if (!current || a.version > current.version || (a.version === current.version && a.submittedAt > current.submittedAt)) {
      latest.set(key, { version: a.version, submittedAt: a.submittedAt, totalScore: a.totalScore });
    }
  }
  return [...participants]
    .sort((a, b) => a.seq - b.seq)
    .map((p) => {
      const pretest = latest.get(`${p.id}:PRETEST`) ?? null;
      const posttest = latest.get(`${p.id}:POSTTEST`) ?? null;
      const difference =
        pretest?.totalScore != null && posttest?.totalScore != null ? posttest.totalScore - pretest.totalScore : null;
      const usage = p.userId ? (usageByUser.get(p.userId) ?? { lessonsRead: 0, checklistDays: 0, trackerEntries: 0 }) : null;
      return { code: p.code, seq: p.seq, pretest, posttest, difference, usage };
    });
}

const mean = (values: number[]) => (values.length ? Math.round((values.reduce((s, v) => s + v, 0) / values.length) * 100) / 100 : null);

/** Ringkasan deskriptif (bukan uji statistik): jumlah & rata-rata skor yang sudah lengkap. */
export function summarizeScores(rows: ParticipantRow[]) {
  const pre = rows.map((r) => r.pretest?.totalScore).filter((v): v is number => v != null);
  const post = rows.map((r) => r.posttest?.totalScore).filter((v): v is number => v != null);
  const diffs = rows.map((r) => r.difference).filter((v): v is number => v != null);
  const pendingGrading = rows.filter((r) => (r.pretest && r.pretest.totalScore == null) || (r.posttest && r.posttest.totalScore == null)).length;
  return {
    pretest: { n: pre.length, mean: mean(pre) },
    posttest: { n: post.length, mean: mean(post) },
    paired: { n: diffs.length, meanDifference: mean(diffs) },
    pendingGrading,
  };
}
