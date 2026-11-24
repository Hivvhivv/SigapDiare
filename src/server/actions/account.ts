"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formString, type FormState } from "@/lib/form";
import { formatPhone } from "@/lib/phone";
import { DELETE_CONFIRM_WORD, isDeleteConfirmed, parseAccountForm } from "@/lib/validation/account";
import { logActivity } from "../audit";
import { db } from "../db";
import { requireRespondent } from "../guards";
import { deleteRespondentAccount } from "../services/account";
import { deleteCurrentSession } from "../session";

export async function deleteAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRespondent({ allowNoChild: true });
  const confirm = formString(formData, "confirm");
  if (!isDeleteConfirmed(confirm)) {
    return { errors: { confirm: [`Ketik ${DELETE_CONFIRM_WORD} untuk melanjutkan`] }, values: { confirm } };
  }

  await deleteRespondentAccount(user.id);
  await deleteCurrentSession();
  redirect("/?akun=dihapus");
}

const PHONE_TAKEN = "Nomor HP ini sudah dipakai akun lain. Hubungi admin bila nomor ini milik Ayah/Bunda.";

/** Ubah nama & nomor HP sendiri (AUTH-11). Kode akses dan sesi tidak berubah. */
export async function updateAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRespondent({ allowNoChild: true });
  const values = { name: formString(formData, "name"), phone: formString(formData, "phone") };
  const parsed = parseAccountForm(values);
  if (!parsed.ok) return { errors: parsed.errors, values };
  const { name, phoneNumber } = parsed.data;

  const taken = await db.user.findFirst({ where: { phoneNumber, id: { not: user.id } }, select: { id: true } });
  if (taken) return { errors: { phone: [PHONE_TAKEN] }, values };

  try {
    await db.user.update({ where: { id: user.id }, data: { name, phoneNumber } });
  } catch (error) {
    // Partial unique index phoneNumber: pendaftaran bersamaan dengan nomor yang sama.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { errors: { phone: [PHONE_TAKEN] }, values };
    }
    throw error;
  }
  await logActivity(user.id, "account.update");
  revalidatePath("/", "layout");
  return { ok: true, message: "Data akun tersimpan.", values: { name, phone: formatPhone(phoneNumber) } };
}
