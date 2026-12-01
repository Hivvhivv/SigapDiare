import "server-only";
import type { Prisma } from "@prisma/client";
import { GUIDANCE_SUBJECT_LABEL, GUIDANCE_SUBJECTS, type GuidanceSubject } from "@/content/copy/guidance";
import { parseGuidanceContent, pickRules } from "@/lib/guidance/rules";
import { db } from "../db";

/** Panduan yang boleh dilihat responden: terbit dan disetujui peninjau klinis (CLAUDE.md aturan 2). */
export const VISIBLE_GUIDANCE: Prisma.GuidanceRuleWhereInput = {
  status: "PUBLISHED",
  approvedById: { isSet: true, not: null },
};

export type GuidanceResultItem = {
  subject: GuidanceSubject;
  label: string;
  content: NonNullable<ReturnType<typeof parseGuidanceContent>> | null;
  references: string[];
  approvedAt: string | null;
};

/** Panduan per subject untuk usia tertentu. `content` null = belum tersedia (CALC-06). */
export async function findGuidanceForAge(ageMonths: number): Promise<GuidanceResultItem[]> {
  const rules = await db.guidanceRule.findMany({
    where: { ...VISIBLE_GUIDANCE, minAgeMonths: { lte: ageMonths }, maxAgeMonths: { gte: ageMonths } },
  });
  const picked = pickRules(rules, ageMonths);
  return GUIDANCE_SUBJECTS.map((subject) => {
    const rule = picked[subject];
    const content = rule ? parseGuidanceContent(rule.content) : null;
    return {
      subject,
      label: GUIDANCE_SUBJECT_LABEL[subject],
      content,
      references: content && rule ? rule.references : [],
      approvedAt: content && rule?.approvedAt ? rule.approvedAt.toISOString() : null,
    };
  });
}

export async function listGuidanceForAdmin() {
  const rules = await db.guidanceRule.findMany({ orderBy: [{ subject: "asc" }, { minAgeMonths: "asc" }] });
  return {
    groups: GUIDANCE_SUBJECTS.map((subject) => [subject, rules.filter((rule) => rule.subject === subject)] as const),
    inReview: rules.filter((rule) => rule.status === "IN_REVIEW").length,
  };
}

export async function getGuidanceForAdmin(id: string) {
  const rule = await db.guidanceRule.findUnique({ where: { id } });
  if (!rule) return null;
  const approver = rule.approvedById ? await db.user.findUnique({ where: { id: rule.approvedById }, select: { name: true } }) : null;
  return { ...rule, kind: "CLINICAL" as const, content: parseGuidanceContent(rule.content), approverName: approver?.name ?? null };
}
