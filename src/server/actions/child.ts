"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { todayAsDateOnly } from "@/lib/dates";
import { formString, type FormState } from "@/lib/form";
import { parseChildForm } from "@/lib/validation/child";
import { logActivity } from "../audit";
import { db } from "../db";
import { requireChildOwnership, requireRespondent } from "../guards";

function readChildForm(formData: FormData) {
  return {
    nickname: formString(formData, "nickname"),
    birthDate: formString(formData, "birthDate"),
    sex: formString(formData, "sex"),
    weightKg: formString(formData, "weightKg"),
    avatarKey: formString(formData, "avatarKey"),
  };
}

export async function createChild(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRespondent({ allowNoChild: true });
  const values = readChildForm(formData);
  const parsed = parseChildForm(values, todayAsDateOnly(user.timezone));
  if (!parsed.ok) return { errors: parsed.errors, values };

  const child = await db.childProfile.create({ data: { ...parsed.data, userId: user.id }, select: { id: true } });
  await db.user.update({ where: { id: user.id }, data: { activeChildId: child.id } });
  redirect("/beranda");
}

/** Ubah profil anak milik sendiri (CHILD-04). */
export async function updateChild(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRespondent({ allowNoChild: true });
  const child = await requireChildOwnership(user.id, formString(formData, "childId"));
  const values = readChildForm(formData);
  const parsed = parseChildForm(values, todayAsDateOnly(user.timezone));
  if (!parsed.ok) return { errors: parsed.errors, values };

  await db.childProfile.update({ where: { id: child.id }, data: parsed.data });
  revalidatePath("/", "layout");
  redirect("/profil/anak?tersimpan=1");
}

/**
 * Hapus profil anak beserta catatan diare, episode, dan catatan pemberiannya (CHILD-04). Bila anak itu
 * sedang aktif, anak lain dijadikan aktif; tanpa anak tersisa, pengguna diarahkan ke isi profil anak.
 * Penghapusan lewat Prisma (cascade diemulasikan Prisma, bukan MongoDB).
 */
export async function deleteChild(formData: FormData) {
  const user = await requireRespondent({ allowNoChild: true });
  const child = await requireChildOwnership(user.id, formString(formData, "childId"));
  const next = await db.childProfile.findFirst({
    where: { userId: user.id, id: { not: child.id } },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  await db.$transaction([
    ...(user.activeChildId === child.id ? [db.user.update({ where: { id: user.id }, data: { activeChildId: next?.id ?? null } })] : []),
    db.childProfile.delete({ where: { id: child.id } }),
  ]);
  await logActivity(user.id, "child.delete");
  revalidatePath("/", "layout");
  redirect(next ? "/profil/anak?dihapus=1" : "/onboarding/anak");
}

export async function setActiveChild(formData: FormData) {
  const user = await requireRespondent({ allowNoChild: true });
  const child = await requireChildOwnership(user.id, formString(formData, "childId"));
  await db.user.update({ where: { id: user.id }, data: { activeChildId: child.id } });
  revalidatePath("/", "layout");
  redirect("/beranda");
}
