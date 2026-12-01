import "server-only";
import { localDateString } from "@/lib/dates";
import {
  ACTIVITY_COLUMNS,
  buildParticipantRows,
  dailyActivity,
  parseReportPeriod,
  summarizeScores,
  type ActivityType,
} from "@/lib/report/summary";
import { db } from "../db";
import { SUBMITTED } from "./eval";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Rentang laporan dari ?periode= atau ?dari=&sampai= (tanggal WIB). "Seluruhnya" dimulai dari data pertama. */
export async function reportRange(params: { periode?: unknown; dari?: unknown; sampai?: unknown }) {
  const [firstEvent, firstRespondent] = await Promise.all([
    db.activityEvent.findFirst({ orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
    db.user.findFirst({ where: { role: "USER" }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
  ]);
  const firsts = [firstEvent?.createdAt, firstRespondent?.createdAt].filter((d): d is Date => Boolean(d));
  const earliest = firsts.length ? localDateString(new Date(Math.min(...firsts.map((d) => d.getTime())))) : null;
  const range = parseReportPeriod(params, localDateString(new Date()), earliest);
  const start = new Date(`${range.from}T00:00:00+07:00`);
  const end = new Date(new Date(`${range.to}T00:00:00+07:00`).getTime() + DAY_MS); // eksklusif
  return { ...range, start, end };
}

/** Statistik penggunaan & aktivitas harian dalam rentang. Hanya angka agregat. */
export async function getUsageReport(range: Awaited<ReturnType<typeof reportRange>>) {
  const createdAt = { gte: range.start, lt: range.end };
  const [newRespondents, events] = await Promise.all([
    db.user.count({ where: { role: "USER", createdAt } }),
    db.activityEvent.findMany({ where: { createdAt }, select: { type: true, userId: true, createdAt: true } }),
  ]);
  const daily = dailyActivity(range.days, events, (date) => localDateString(date));
  const totals = Object.fromEntries(
    ACTIVITY_COLUMNS.map((c) => [c.type, daily.reduce((sum, d) => sum + d.counts[c.type], 0)]),
  ) as Record<ActivityType, number>;
  const activeUsers = new Set(events.map((e) => e.userId).filter(Boolean)).size;
  return { newRespondents, activeUsers, totals, daily };
}

/**
 * Ringkasan evaluasi per kode responden (seluruh waktu), plus jumlah pemakaian fitur.
 * Tidak memuat nama, nomor HP, maupun kode akses.
 */
export async function getEvaluationReport() {
  const [participants, attempts, lessons, checklist, children] = await Promise.all([
    db.participant.findMany({ select: { id: true, code: true, seq: true, userId: true } }),
    db.evalAttempt.findMany({
      where: { submittedAt: SUBMITTED },
      select: { participantId: true, submittedAt: true, totalScore: true, instrument: { select: { phase: true, version: true } } },
    }),
    db.lessonProgress.groupBy({ by: ["userId"], _count: { _all: true } }),
    db.checklistDay.groupBy({ by: ["userId"], _count: { _all: true } }),
    db.childProfile.findMany({ select: { id: true, userId: true } }),
  ]);
  const entries = await db.trackerEntry.groupBy({ by: ["childId"], _count: { _all: true } });

  const usage = new Map<string, { lessonsRead: number; checklistDays: number; trackerEntries: number }>();
  const usageOf = (userId: string) => {
    let u = usage.get(userId);
    if (!u) usage.set(userId, (u = { lessonsRead: 0, checklistDays: 0, trackerEntries: 0 }));
    return u;
  };
  for (const row of lessons) usageOf(row.userId).lessonsRead = row._count._all;
  for (const row of checklist) usageOf(row.userId).checklistDays = row._count._all;
  const ownerOfChild = new Map(children.map((c) => [c.id, c.userId]));
  for (const row of entries) {
    const owner = ownerOfChild.get(row.childId);
    if (owner) usageOf(owner).trackerEntries += row._count._all;
  }

  const rows = buildParticipantRows(
    participants,
    attempts.map((a) => ({
      participantId: a.participantId,
      phase: a.instrument.phase,
      version: a.instrument.version,
      // SUBMITTED menjamin terisi
      submittedAt: a.submittedAt as Date,
      totalScore: a.totalScore ?? null,
    })),
    usage,
  );
  return { rows, summary: summarizeScores(rows) };
}
