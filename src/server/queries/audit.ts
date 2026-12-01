import "server-only";
import type { Prisma } from "@prisma/client";
import { GUIDANCE_SUBJECT_LABEL, type GuidanceSubject } from "@/content/copy/guidance";
import { AUDIT_GROUPS, type AuditGroup } from "@/lib/audit/describe";
import { formatAgeRange } from "@/lib/guidance/rules";
import { isObjectId } from "@/lib/ids";
import { literalPattern } from "@/lib/search";
import { db } from "../db";

export const AUDIT_PAGE_SIZE = 50;

type Target = { label: string; href?: string };

const FIXED_TARGETS: Record<string, string> = {
  respondents: "Daftar responden",
  site: "Pengaturan website",
  evaluasi: "Laporan evaluasi",
  aktivitas: "Laporan aktivitas",
};

/** Nama target yang dapat dibaca. Responden hanya ditampilkan dengan kode responden (tanpa nama/nomor HP). */
async function resolveTargets(entries: { action: string; target: string }[]) {
  const ids = (prefix: string) => [
    ...new Set(entries.filter((e) => e.action.startsWith(prefix) && isObjectId(e.target)).map((e) => e.target)),
  ];
  const userIds = [...ids("access_code."), ...ids("user."), ...ids("admin.")];
  const instrumentIds = [...ids("eval.instrument."), ...ids("eval.question."), ...ids("eval.export")];

  const [users, topics, lessons, faqs, checklist, guidance, instruments, answers] = await Promise.all([
    db.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, role: true, participants: { take: 1, select: { code: true } } },
    }),
    db.topic.findMany({ where: { id: { in: ids("content.topic.") } }, select: { id: true, title: true } }),
    db.lesson.findMany({ where: { id: { in: ids("content.lesson.") } }, select: { id: true, title: true, topicId: true } }),
    db.faqItem.findMany({ where: { id: { in: ids("content.faq.") } }, select: { id: true, question: true } }),
    db.checklistItem.findMany({ where: { id: { in: ids("content.checklist.") } }, select: { id: true, label: true } }),
    db.guidanceRule.findMany({
      where: { id: { in: ids("content.guidance.") } },
      select: { id: true, subject: true, minAgeMonths: true, maxAgeMonths: true },
    }),
    db.evalInstrument.findMany({ where: { id: { in: instrumentIds } }, select: { id: true, title: true } }),
    db.evalAnswer.findMany({
      where: { id: { in: ids("eval.answer.") } },
      select: { id: true, question: { select: { instrumentId: true, order: true } } },
    }),
  ]);

  const map = new Map<string, Target>();
  for (const u of users) {
    map.set(
      u.id,
      u.role === "USER"
        ? { label: `Responden ${u.participants[0]?.code ?? ""}`.trim(), href: u.participants[0] ? `/admin/responden?q=${u.participants[0].code}` : undefined }
        : { label: u.name, href: "/admin/admin" },
    );
  }
  for (const t of topics) map.set(t.id, { label: t.title, href: `/admin/edukasi/${t.id}` });
  for (const l of lessons) map.set(l.id, { label: l.title, href: `/admin/edukasi/${l.topicId}/${l.id}` });
  for (const f of faqs) map.set(f.id, { label: f.question, href: `/admin/faq/${f.id}` });
  for (const c of checklist) map.set(c.id, { label: c.label, href: `/admin/checklist/${c.id}` });
  for (const g of guidance) {
    const subject = GUIDANCE_SUBJECT_LABEL[g.subject as GuidanceSubject] ?? g.subject;
    map.set(g.id, { label: `${subject} · usia ${formatAgeRange(g)}`, href: `/admin/panduan/${g.id}` });
  }
  for (const i of instruments) map.set(i.id, { label: i.title, href: `/admin/evaluasi/${i.id}` });
  for (const a of answers) {
    map.set(a.id, { label: `Jawaban isian soal ${a.question.order}`, href: `/admin/evaluasi/${a.question.instrumentId}/penilaian` });
  }

  return (target: string): Target => map.get(target) ?? { label: FIXED_TARGETS[target] ?? (isObjectId(target) ? "(sudah dihapus)" : target) };
}

export async function listAuditLogs({ group, actorId, page }: { group: AuditGroup | null; actorId: string | null; page: number }) {
  const where: Prisma.AuditLogWhereInput = {
    ...(group ? { OR: AUDIT_GROUPS[group].prefixes.map((prefix) => ({ action: { startsWith: literalPattern(prefix) } })) } : {}),
    ...(actorId && isObjectId(actorId) ? { actorId } : {}),
  };
  const [total, rows, admins] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * AUDIT_PAGE_SIZE, take: AUDIT_PAGE_SIZE }),
    db.user.findMany({
      where: { role: { in: ["ADMIN", "SUPER_ADMIN"] } },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  const targetOf = await resolveTargets(rows);
  const actorName = new Map(admins.map((a) => [a.id, a.name]));

  return {
    total,
    pages: Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE)),
    admins,
    entries: rows.map((row) => ({
      id: row.id,
      createdAt: row.createdAt,
      action: row.action,
      meta: row.meta,
      actor: actorName.get(row.actorId) ?? "(admin dihapus)",
      target: targetOf(row.target),
    })),
  };
}
