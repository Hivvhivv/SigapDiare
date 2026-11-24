"use server";

import type { ContentStatus, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { kindChangeError, nextStatus, statusAfterEdit, type WorkflowAction } from "@/lib/content/workflow";
import { formString, type FormState } from "@/lib/form";
import { parseFaqForm } from "@/lib/validation/faq";
import { logAudit } from "../audit";
import { db } from "../db";
import { isObjectId, requireAdmin } from "../guards";

const LIST_PATH = "/admin/faq";
const editorPath = (id: string) => `${LIST_PATH}/${id}`;
const WORKFLOW_ACTIONS = ["submit", "return", "approve", "publish", "unpublish", "archive", "restore"] as const;
const CLEAR_APPROVAL = { approvedById: null, approvedAt: null } satisfies Prisma.FaqItemUpdateInput;

function revalidateFaq(id?: string) {
  revalidatePath(LIST_PATH);
  if (id) revalidatePath(editorPath(id));
  revalidatePath("/faq");
}

async function nextOrder(category: string) {
  const last = await db.faqItem.findFirst({ where: { category }, orderBy: { order: "desc" } });
  return (last?.order ?? 0) + 1;
}

export async function saveFaq(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const faqId = formString(formData, "faqId");
  const values = {
    category: formString(formData, "category"),
    question: formString(formData, "question"),
    answer: formString(formData, "answer"),
    kind: formString(formData, "kind"),
  };
  const parsed = parseFaqForm(values);
  if (!parsed.ok) return { errors: parsed.errors, message: "Periksa kembali isian pertanyaan.", values };
  const data = parsed.data;

  if (!faqId) {
    const item = await db.faqItem.create({ data: { ...data, order: await nextOrder(data.category), status: "DRAFT" } });
    await logAudit(admin.id, "content.faq.create", item.id);
    revalidateFaq();
    redirect(editorPath(item.id));
  }

  if (!isObjectId(faqId)) return { message: "Pertanyaan tidak ditemukan." };
  const item = await db.faqItem.findUnique({ where: { id: faqId } });
  if (!item) return { message: "Pertanyaan tidak ditemukan." };
  const kindError = kindChangeError(item.kind, data.kind, admin);
  if (kindError) return { errors: { kind: [kindError] }, values };

  const status = statusAfterEdit(item, data.kind);
  const backToDraft = status === "DRAFT" && item.status !== "DRAFT";
  const order = data.category === item.category ? item.order : await nextOrder(data.category);
  await db.faqItem.update({
    where: { id: item.id },
    data: { ...data, order, status, ...(backToDraft ? { ...CLEAR_APPROVAL, publishedAt: null } : {}) },
  });
  await logAudit(admin.id, "content.faq.update", item.id, backToDraft ? { from: item.status, to: status } : undefined);
  revalidateFaq(item.id);
  return {
    ok: true,
    message: backToDraft
      ? "Disimpan. Karena isinya berubah, pertanyaan kembali menjadi Draft dan perlu ditinjau/diterbitkan ulang."
      : "Pertanyaan disimpan.",
  };
}

/** Pindah status sesuai alur persetujuan (lihat src/lib/content/workflow.ts). */
export async function faqWorkflow(formData: FormData) {
  const admin = await requireAdmin();
  const faqId = formString(formData, "faqId");
  const op = formString(formData, "op");
  if (!isObjectId(faqId)) redirect(LIST_PATH);
  const item = await db.faqItem.findUnique({ where: { id: faqId } });
  if (!item || !(WORKFLOW_ACTIONS as readonly string[]).includes(op)) redirect(LIST_PATH);

  const action = op as WorkflowAction;
  const status: ContentStatus | null = nextStatus(action, item, admin);
  if (!status) redirect(`${editorPath(faqId)}?galat=status`);
  // Lapis pengaman: jawaban klinis tidak pernah terbit tanpa persetujuan tercatat.
  if (status === "PUBLISHED" && item.kind === "CLINICAL" && !item.approvedById) redirect(`${editorPath(faqId)}?galat=status`);

  const data: Prisma.FaqItemUpdateInput = { status };
  if (action === "approve") Object.assign(data, { approvedById: admin.id, approvedAt: new Date() });
  if (action === "return" || action === "restore") Object.assign(data, CLEAR_APPROVAL);
  if (status === "PUBLISHED") data.publishedAt = new Date();

  await db.faqItem.update({ where: { id: item.id }, data });
  await logAudit(admin.id, `content.faq.${action}`, item.id, { from: item.status, to: status });
  revalidateFaq(item.id);
}

/** Aksi daftar: naik, turun (di dalam kategori), hapus. */
export async function faqListAction(formData: FormData) {
  const admin = await requireAdmin();
  const faqId = formString(formData, "faqId");
  const op = formString(formData, "op");
  if (!isObjectId(faqId)) redirect(LIST_PATH);
  const item = await db.faqItem.findUnique({ where: { id: faqId } });
  if (!item) redirect(LIST_PATH);

  if (op === "delete") {
    await db.faqItem.delete({ where: { id: item.id } });
  } else if (op === "up" || op === "down") {
    const siblings = await db.faqItem.findMany({ where: { category: item.category }, orderBy: { order: "asc" } });
    const index = siblings.findIndex((s) => s.id === item.id);
    const target = op === "up" ? index - 1 : index + 1;
    if (target >= 0 && target < siblings.length) {
      // Tukar lalu nomori ulang 1..n (nilai urutan dari seed tidak berurutan di dalam kategori).
      [siblings[index], siblings[target]] = [siblings[target], siblings[index]];
      await db.$transaction(siblings.map((s, i) => db.faqItem.update({ where: { id: s.id }, data: { order: i + 1 } })));
    }
  } else {
    redirect(LIST_PATH);
  }
  await logAudit(admin.id, `content.faq.${op}`, item.id);
  revalidateFaq();
  if (op === "delete") redirect(LIST_PATH);
}
