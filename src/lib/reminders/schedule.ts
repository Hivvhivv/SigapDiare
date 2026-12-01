// Jadwal Pengingat SIGAP. Fungsi murni; dipakai server dan unit test.
// WIB tidak mengenal daylight saving, jadi "setiap hari" = tepat 24 jam.

const DAY_MS = 24 * 60 * 60 * 1000;

export type ReminderRepeat = "ONCE" | "DAILY";
export type ReminderState = { dueAt: Date; repeat: ReminderRepeat; active: boolean; completedAt: Date | null };

/** Jadwal harian berikutnya yang masih di depan `now` (jam yang sama). */
export function nextDailyAfter(dueAt: Date, now: Date): Date {
  if (dueAt.getTime() > now.getTime()) return dueAt;
  const days = Math.floor((now.getTime() - dueAt.getTime()) / DAY_MS) + 1;
  return new Date(dueAt.getTime() + days * DAY_MS);
}

/** Jatuh tempo: aktif, belum selesai, dan waktunya sudah lewat (REMIND-03). */
export function isDue(reminder: ReminderState, now: Date): boolean {
  return reminder.active && !reminder.completedAt && reminder.dueAt.getTime() <= now.getTime();
}

/** Perubahan saat ditandai selesai: sekali → selesai; harian → maju ke jadwal berikutnya. */
export function completeReminder(reminder: Pick<ReminderState, "dueAt" | "repeat">, now: Date): { dueAt?: Date; completedAt?: Date } {
  if (reminder.repeat === "DAILY") return { dueAt: nextDailyAfter(reminder.dueAt, now) };
  return { completedAt: now };
}

/** Jadwal yang disimpan dari formulir: pengingat harian dengan jam yang sudah lewat dimulai besok. */
export function normalizeDueAt(dueAt: Date, repeat: ReminderRepeat, now: Date): Date {
  return repeat === "DAILY" ? nextDailyAfter(dueAt, now) : dueAt;
}

/** Notifikasi yang terlambat lebih dari ini (mis. cron sempat mati) tidak dikirim lagi, cukup tampil in-app. */
export const PUSH_MAX_LATE_MS = 12 * 60 * 60 * 1000;

/**
 * Keputusan web push untuk satu pengingat (REMIND-04). Satu kali per jadwal: `lastSentAt` sebelum `dueAt`
 * berarti jadwal ini belum dikirimi. Harian maju ke jadwal berikutnya hanya saat ditandai "Sudah", sehingga
 * pengingat tetap tampil in-app sampai ditangani.
 */
export function pushDecision(reminder: ReminderState & { lastSentAt: Date | null }, now: Date): "send" | "expire" | null {
  if (!isDue(reminder, now)) return null;
  if (reminder.lastSentAt && reminder.lastSentAt.getTime() >= reminder.dueAt.getTime()) return null;
  return now.getTime() - reminder.dueAt.getTime() > PUSH_MAX_LATE_MS ? "expire" : "send";
}
