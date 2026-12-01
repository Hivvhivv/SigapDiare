"use server";

import type { ContentStatus, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { GUIDANCE_SUBJECT_LABEL, type GuidanceSubject } from "@/content/copy/guidance";
import { nextStatus, type WorkflowAction } from "@/lib/content/workflow";
import { formString, type FormState } from "@/lib/form";
import { formatAgeRange, rangesOverlap, type AgeRange } from "@/lib/guidance/rules";
import { parseGuidanceRuleForm } from "@/lib/validation/guidance";
import { logAudit } from "../audit";
import { db } from "../db";
import { isObjectId, requireAdmin } from "../guards";

const LIST_PATH = "/admin/panduan";
const editorPath = (id: string) => `${LIST_PATH}/${id}`;
const WORKFLOW_ACTIONS = ["submit", "return", "approve", "publish", "unpublish", "archive", "restore"] as const;
const CLEAR_APPROVAL = { approvedById: null, approvedAt: null } satisfies Prisma.GuidanceRuleUpdateInput;
// Panduan takaran selalu konten klinis (ARCHITECTURE.md §10).
const KIND = "CLINICAL" as const;

function revalidateGuidance(id?: string) {
  revalidatePath(LIST_PATH);
  if (id) revalidatePath(editorPath(id));
  revalidatePath("/fitur/panduan-takaran");
}

/** Aturan lain (belum diarsipkan) dengan subject sama yang rentang usianya beririsan. */
async function findOverlap(subject: string, range: AgeRange, exceptId?: string) {
  const others = await db.guidanceRule.findMany({
    where: { subject, status: { not: "ARCHIVED" }, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { minAgeMonths: true, maxAgeMonths: true },
  });
  return others.find((other) => rangesOverlap(range, other)) ?? null;
}

const overlapMessage = (subject: string, other: AgeRange) =>
  `Rentang usia beririsan dengan panduan ${GUIDANCE_SUBJECT_LABEL[subject as GuidanceSubject] ?? subject} ${formatAgeRange(other)}. ` +
  "Ubah rentangnya atau arsipkan panduan lama lebih dulu.";

export async function saveGuidanceRule(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const ruleId = formString(formData, "ruleId");
  const values = Object.fromEntries(
    ["subject", "minAgeMonths", "maxAgeMonths", "dose", "howTo", "notes", "seekCare", "references"].map((key) => [key, formString(formData, key)]),
  );
  const parsed = parseGuidanceRuleForm(values);
  if (!parsed.ok) return { errors: parsed.errors, message: "Periksa kembali isian panduan.", values };
  const { subject, minAgeMonths, maxAgeMonths, content, references } = parsed.data;

  if (ruleId && !isObjectId(ruleId)) return { message: "Panduan tidak ditemukan." };
  const existing = ruleId ? await db.guidanceRule.findUnique({ where: { id: ruleId } }) : null;
  if (ruleId && !existing) return { message: "Panduan tidak ditemukan." };

  const overlap = await findOverlap(subject, { minAgeMonths, maxAgeMonths }, existing?.id);
  if (overlap) return { errors: { minAgeMonths: [overlapMessage(subject, overlap)] }, values };

  const data = { subject, minAgeMonths, maxAgeMonths, content, references };
  if (!existing) {
    const rule = await db.guidanceRule.create({ data: { ...data, status: "DRAFT" } });
    await logAudit(admin.id, "content.guidance.create", rule.id);
    revalidateGuidance();
    redirect(editorPath(rule.id));
  }

  // Isi klinis berubah: persetujuan lama tidak berlaku lagi (kecuali sudah diarsipkan).
  const status: ContentStatus = existing.status === "ARCHIVED" ? "ARCHIVED" : "DRAFT";
  const backToDraft = status === "DRAFT" && existing.status !== "DRAFT";
  await db.guidanceRule.update({
    where: { id: existing.id },
    data: { ...data, status, ...CLEAR_APPROVAL, ...(backToDraft ? { publishedAt: null } : {}) },
  });
  await logAudit(admin.id, "content.guidance.update", existing.id, backToDraft ? { from: existing.status, to: status } : undefined);
  revalidateGuidance(existing.id);
  return {
    ok: true,
    message: backToDraft
      ? "Disimpan. Karena isinya berubah, panduan kembali menjadi Draft dan perlu disetujui & diterbitkan ulang."
      : "Panduan disimpan.",
  };
}

/** Pindah status sesuai alur persetujuan klinis (lihat src/lib/content/workflow.ts). */
export async function guidanceWorkflow(formData: FormData) {
  const admin = await requireAdmin();
  const ruleId = formString(formData, "ruleId");
  const op = formString(formData, "op");
  if (!isObjectId(ruleId)) redirect(LIST_PATH);
  const rule = await db.guidanceRule.findUnique({ where: { id: ruleId } });
  if (!rule || !(WORKFLOW_ACTIONS as readonly string[]).includes(op)) redirect(LIST_PATH);

  const action = op as WorkflowAction;
  const status = nextStatus(action, { kind: KIND, status: rule.status }, admin);
  if (!status) redirect(`${editorPath(ruleId)}?galat=status`);
  // Lapis pengaman: panduan tidak pernah terbit tanpa persetujuan tercatat.
  if (status === "PUBLISHED" && !rule.approvedById) redirect(`${editorPath(ruleId)}?galat=status`);
  // Memulihkan dari arsip tidak boleh menghasilkan dua panduan untuk usia yang sama.
  if (action === "restore" && (await findOverlap(rule.subject, rule, rule.id))) redirect(`${editorPath(ruleId)}?galat=irisan`);

  const data: Prisma.GuidanceRuleUpdateInput = { status };
  if (action === "approve") Object.assign(data, { approvedById: admin.id, approvedAt: new Date() });
  if (action === "return" || action === "restore") Object.assign(data, CLEAR_APPROVAL);
  if (status === "PUBLISHED") data.publishedAt = new Date();

  await db.guidanceRule.update({ where: { id: rule.id }, data });
  await logAudit(admin.id, `content.guidance.${action}`, rule.id, { from: rule.status, to: status });
  revalidateGuidance(rule.id);
}

/** Hapus panduan yang tidak sedang terbit. */
export async function deleteGuidanceRule(formData: FormData) {
  const admin = await requireAdmin();
  const ruleId = formString(formData, "ruleId");
  if (!isObjectId(ruleId)) redirect(LIST_PATH);
  const rule = await db.guidanceRule.findUnique({ where: { id: ruleId } });
  if (!rule) redirect(LIST_PATH);
  if (rule.status === "PUBLISHED") redirect(`${LIST_PATH}?galat=terbit`);
  await db.guidanceRule.delete({ where: { id: rule.id } });
  await logAudit(admin.id, "content.guidance.delete", rule.id);
  revalidateGuidance();
  redirect(LIST_PATH);
}
