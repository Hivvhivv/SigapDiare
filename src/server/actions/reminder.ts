"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formString, type FormState } from "@/lib/form";
import { completeReminder, normalizeDueAt } from "@/lib/reminders/schedule";
import { parseReminderForm } from "@/lib/validation/reminder";
import { logActivity } from "../audit";
import { db } from "../db";
import { isObjectId, requireRespondent } from "../guards";

const LIST_PATH = "/fitur/pengingat";

function revalidateReminders() {
  revalidatePath(LIST_PATH);
  revalidatePath("/beranda");
}

/** Buat/ubah pengingat (REMIND-01). Kepemilikan selalu dicek terhadap sesi. */
export async function saveReminder(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRespondent();
  const reminderId = formString(formData, "reminderId");
  const values = Object.fromEntries(["title", "description", "date", "time", "repeat"].map((key) => [key, formString(formData, key)]));
  const parsed = parseReminderForm(values, new Date());
  if (!parsed.ok) return { errors: parsed.errors, values };

  if (!reminderId) {
    await db.reminder.create({ data: { ...parsed.data, userId: user.id } });
    await logActivity(user.id, "reminder.create");
  } else {
    if (!isObjectId(reminderId)) return { message: "Pengingat tidak ditemukan.", values };
    const updated = await db.reminder.updateMany({
      where: { id: reminderId, userId: user.id },
      // Jadwal baru: pengingat aktif kembali dan belum selesai.
      data: { ...parsed.data, active: true, completedAt: null, lastSentAt: null },
    });
    if (updated.count === 0) return { message: "Pengingat tidak ditemukan.", values };
  }
  revalidateReminders();
  redirect(`${LIST_PATH}?tersimpan=1`);
}

/** Aksi daftar: selesai, aktif/nonaktif, hapus. */
export async function reminderAction(formData: FormData) {
  const user = await requireRespondent();
  const reminderId = formString(formData, "reminderId");
  const op = formString(formData, "op");
  if (!isObjectId(reminderId)) redirect(LIST_PATH);
  const reminder = await db.reminder.findFirst({ where: { id: reminderId, userId: user.id } });
  if (!reminder) redirect(LIST_PATH);
  const now = new Date();

  if (op === "done") {
    await db.reminder.update({ where: { id: reminder.id }, data: completeReminder(reminder, now) });
    await logActivity(user.id, "reminder.done");
  } else if (op === "toggle") {
    // Mengaktifkan lagi pengingat harian yang lama dinonaktifkan: lanjut dari jadwal berikutnya.
    const data = reminder.active ? { active: false } : { active: true, dueAt: normalizeDueAt(reminder.dueAt, reminder.repeat, now) };
    await db.reminder.update({ where: { id: reminder.id }, data });
  } else if (op === "delete") {
    await db.reminder.delete({ where: { id: reminder.id } });
  }
  revalidateReminders();
  const back = formString(formData, "back");
  redirect(back === "/beranda" ? back : LIST_PATH);
}
