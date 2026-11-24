"use server";

import type { ChecklistScope, ContentStatus, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { kindChangeError, nextStatus, statusAfterEdit, type WorkflowAction } from "@/lib/content/workflow";
import { formString, type FormState } from "@/lib/form";
import { parseChecklistItemForm } from "@/lib/validation/checklist";
import { logAudit } from "../audit";
import { db } from "../db";
import { isObjectId, requireAdmin } from "../guards";

const LIST_PATH = "/admin/checklist";
const editorPath = (id: string) => `${LIST_PATH}/${id}`;
const WORKFLOW_ACTIONS = ["submit", "return", "approve", "publish", "unpublish", "archive", "restore"] as const;
const CLEAR_APPROVAL = { approvedById: null, approvedAt: null } satisfies Prisma.ChecklistItemUpdateInput;

function revalidateChecklist(id?: string) {
  revalidatePath(LIST_PATH);
  if (id) revalidatePath(editorPath(id));
  revalidatePath("/beranda");
  revalidatePath("/fitur/checklist");
}

async function nextOrder(scope: ChecklistScope) {
  const last = await db.checklistItem.findFirst({ where: { scope }, orderBy: { order: "desc" } });
  return (last?.order ?? 0) + 1;
}

export async function saveChecklistItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const itemId = formString(formData, "itemId");
  const values = {
    label: formString(formData, "label"),
    scope: formString(formData, "scope"),
    kind: formString(formData, "kind"),
  };
  const parsed = parseChecklistItemForm(values);
  if (!parsed.ok) return { errors: parsed.errors, message: "Periksa kembali isian item.", values };
  const data = parsed.data;

  if (!itemId) {
    const item = await db.checklistItem.create({ data: { ...data, order: await nextOrder(data.scope), status: "DRAFT" } });
    await logAudit(admin.id, "content.checklist.create", item.id);
    revalidateChecklist();
    redirect(editorPath(item.id));
  }

  if (!isObjectId(itemId)) return { message: "Item tidak ditemukan." };
  const item = await db.checklistItem.findUnique({ where: { id: itemId } });
  if (!item) return { message: "Item tidak ditemukan." };
  const kindError = kindChangeError(item.kind, data.kind, admin);
  if (kindError) return { errors: { kind: [kindError] }, values };

  const status = statusAfterEdit(item, data.kind);
  const backToDraft = status === "DRAFT" && item.status !== "DRAFT";
  const order = data.scope === item.scope ? item.order : await nextOrder(data.scope);
  await db.checklistItem.update({
    where: { id: item.id },
    data: { ...data, order, status, ...(backToDraft ? { ...CLEAR_APPROVAL, publishedAt: null } : {}) },
  });
  await logAudit(admin.id, "content.checklist.update", item.id, backToDraft ? { from: item.status, to: status } : undefined);
  revalidateChecklist(item.id);
  return {
    ok: true,
    message: backToDraft
      ? "Disimpan. Karena isinya berubah, item kembali menjadi Draft dan perlu ditinjau/diterbitkan ulang."
      : "Item disimpan.",
  };
}

/** Pindah status sesuai alur persetujuan (lihat src/lib/content/workflow.ts). */
export async function checklistWorkflow(formData: FormData) {
  const admin = await requireAdmin();
  const itemId = formString(formData, "itemId");
  const op = formString(formData, "op");
  if (!isObjectId(itemId)) redirect(LIST_PATH);
  const item = await db.checklistItem.findUnique({ where: { id: itemId } });
  if (!item || !(WORKFLOW_ACTIONS as readonly string[]).includes(op)) redirect(LIST_PATH);

  const action = op as WorkflowAction;
  const status: ContentStatus | null = nextStatus(action, item, admin);
  if (!status) redirect(`${editorPath(itemId)}?galat=status`);
  // Lapis pengaman: item klinis tidak pernah terbit tanpa persetujuan tercatat.
  if (status === "PUBLISHED" && item.kind === "CLINICAL" && !item.approvedById) redirect(`${editorPath(itemId)}?galat=status`);

  const data: Prisma.ChecklistItemUpdateInput = { status };
  if (action === "approve") Object.assign(data, { approvedById: admin.id, approvedAt: new Date() });
  if (action === "return" || action === "restore") Object.assign(data, CLEAR_APPROVAL);
  if (status === "PUBLISHED") data.publishedAt = new Date();

  await db.checklistItem.update({ where: { id: item.id }, data });
  await logAudit(admin.id, `content.checklist.${action}`, item.id, { from: item.status, to: status });
  revalidateChecklist(item.id);
}

/** Aksi daftar: naik, turun (di dalam kelompok), aktif/nonaktif, hapus. */
export async function checklistListAction(formData: FormData) {
  const admin = await requireAdmin();
  const itemId = formString(formData, "itemId");
  const op = formString(formData, "op");
  if (!isObjectId(itemId)) redirect(LIST_PATH);
  const item = await db.checklistItem.findUnique({ where: { id: itemId } });
  if (!item) redirect(LIST_PATH);

  if (op === "delete") {
    // Item yang pernah dicentang tetap disimpan agar riwayat checklist responden tetap terbaca.
    const usedDays = await db.checklistDay.count({ where: { checkedItems: { has: item.id } } });
    if (usedDays > 0) redirect(`${LIST_PATH}?galat=terpakai`);
    await db.checklistItem.delete({ where: { id: item.id } });
  } else if (op === "toggle") {
    await db.checklistItem.update({ where: { id: item.id }, data: { active: !item.active } });
  } else if (op === "up" || op === "down") {
    const siblings = await db.checklistItem.findMany({ where: { scope: item.scope }, orderBy: { order: "asc" } });
    const index = siblings.findIndex((s) => s.id === item.id);
    const target = op === "up" ? index - 1 : index + 1;
    if (target >= 0 && target < siblings.length) {
      [siblings[index], siblings[target]] = [siblings[target], siblings[index]];
      await db.$transaction(siblings.map((s, i) => db.checklistItem.update({ where: { id: s.id }, data: { order: i + 1 } })));
    }
  } else {
    redirect(LIST_PATH);
  }
  await logAudit(admin.id, `content.checklist.${op}`, item.id, op === "toggle" ? { active: !item.active } : undefined);
  revalidateChecklist(op === "delete" ? undefined : item.id);
  if (op === "delete") redirect(LIST_PATH);
}
