import "server-only";
import { isDue } from "@/lib/reminders/schedule";
import { db } from "../db";
import type { SessionUser } from "../session";

/** Pengingat milik pengguna, dikelompokkan: jatuh tempo, mendatang, selesai/nonaktif. */
export async function listReminders(user: SessionUser, now = new Date()) {
  const reminders = await db.reminder.findMany({ where: { userId: user.id }, orderBy: { dueAt: "asc" } });
  return {
    due: reminders.filter((r) => isDue(r, now)),
    upcoming: reminders.filter((r) => r.active && !r.completedAt && !isDue(r, now)),
    // Terbaru di atas.
    inactive: reminders.filter((r) => !r.active || r.completedAt).reverse(),
  };
}

const dueWhere = (userId: string, now: Date) => ({
  userId,
  active: true,
  dueAt: { lte: now },
  // MongoDB: field opsional bisa null atau tidak ada sama sekali.
  OR: [{ completedAt: null }, { completedAt: { isSet: false } }],
});

/** Pengingat jatuh tempo untuk beranda (REMIND-03). */
export async function getDueReminders(userId: string, now = new Date()) {
  return db.reminder.findMany({
    where: dueWhere(userId, now),
    orderBy: { dueAt: "asc" },
    select: { id: true, title: true, dueAt: true, repeat: true },
  });
}

/** Jumlah untuk tanda di ikon lonceng. */
export async function countDueReminders(userId: string, now = new Date()) {
  return db.reminder.count({ where: dueWhere(userId, now) });
}

export async function getReminder(user: SessionUser, id: string) {
  return db.reminder.findFirst({ where: { id, userId: user.id } });
}
