import "server-only";
import type { EvalPhase } from "@prisma/client";
import { db } from "../db";
import type { SessionUser } from "../session";

/** Ringkasan riwayat aktivitas di Profil (PROFILE-01). Semua query di-scope ke pemilik akun. */
export async function getActivitySummary(user: SessionUser) {
  const [lessonsRead, lastLesson, checklistDays, lastChecklist, trackerEntries, lastEntry, attempts] = await Promise.all([
    db.lessonProgress.count({ where: { userId: user.id } }),
    db.lessonProgress.findFirst({
      where: { userId: user.id },
      orderBy: { completedAt: "desc" },
      select: { completedAt: true, lesson: { select: { title: true } } },
    }),
    db.checklistDay.count({ where: { userId: user.id, checkedItems: { isEmpty: false } } }),
    db.checklistDay.findFirst({
      where: { userId: user.id, checkedItems: { isEmpty: false } },
      orderBy: { date: "desc" },
      select: { date: true },
    }),
    db.trackerEntry.count({ where: { child: { userId: user.id } } }),
    db.trackerEntry.findFirst({
      where: { child: { userId: user.id } },
      orderBy: { recordedAt: "desc" },
      select: { recordedAt: true, child: { select: { nickname: true } } },
    }),
    db.evalAttempt.findMany({
      where: { participant: { userId: user.id }, submittedAt: { isSet: true, not: null } },
      orderBy: { submittedAt: "desc" },
      select: { submittedAt: true, instrument: { select: { phase: true } } },
    }),
  ]);

  // Satu baris per fase: pengiriman terbaru.
  const submitted = new Map<EvalPhase, Date>();
  for (const attempt of attempts) {
    if (attempt.submittedAt && !submitted.has(attempt.instrument.phase)) submitted.set(attempt.instrument.phase, attempt.submittedAt);
  }

  return {
    lessons: { count: lessonsRead, last: lastLesson && { title: lastLesson.lesson.title, at: lastLesson.completedAt } },
    checklist: { count: checklistDays, lastDate: lastChecklist?.date ?? null },
    tracker: { count: trackerEntries, last: lastEntry && { childName: lastEntry.child.nickname, at: lastEntry.recordedAt } },
    eval: { PRETEST: submitted.get("PRETEST") ?? null, POSTTEST: submitted.get("POSTTEST") ?? null },
  };
}
