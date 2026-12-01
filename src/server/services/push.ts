import "server-only";
import webpush from "web-push";
import { PUSH_MAX_LATE_MS, pushDecision } from "@/lib/reminders/schedule";
import { db } from "../db";

// Web push Pengingat SIGAP (ARCHITECTURE.md §11). Isi notifikasi hanya judul pengingat yang diketik
// pengguna, tanpa data kesehatan lain.

let configured = false;

/** Kunci publik VAPID untuk browser; null bila web push belum diatur (tombol notifikasi disembunyikan). */
export function getPushPublicKey() {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = process.env;
  return VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY ? VAPID_PUBLIC_KEY : null;
}

function ensureConfigured() {
  if (configured) return true;
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) return false;
  webpush.setVapidDetails(VAPID_SUBJECT || "mailto:admin@sigapdiare.local", VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  configured = true;
  return true;
}

type Payload = { title: string; body: string; url: string; tag?: string };
type Subscription = { id: string; endpoint: string; p256dh: string; auth: string };

/** Kirim ke satu langganan. Langganan kedaluwarsa (404/410) dihapus. */
async function sendTo(subscription: Subscription, payload: Payload): Promise<"sent" | "removed" | "failed"> {
  try {
    await webpush.sendNotification(
      { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
      JSON.stringify(payload),
      { TTL: 60 * 60, urgency: "normal" },
    );
    return "sent";
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) {
      await db.pushSubscription.deleteMany({ where: { id: subscription.id } });
      return "removed";
    }
    // Jangan log endpoint/isi: cukup kode status.
    console.error(`web push gagal (status ${status ?? "?"})`);
    return "failed";
  }
}

/** Notifikasi uji dari halaman Pengingat. */
export async function sendTestPush(userId: string) {
  if (!ensureConfigured()) return { sent: 0 };
  const subscriptions = await db.pushSubscription.findMany({ where: { userId } });
  const results = await Promise.all(
    subscriptions.map((s) =>
      sendTo(s, { title: "SIGAP DIARE", body: "Notifikasi pengingat sudah aktif di perangkat ini.", url: "/fitur/pengingat", tag: "uji" }),
    ),
  );
  return { sent: results.filter((r) => r === "sent").length };
}

/** Dipanggil cron (/api/cron/reminders): kirim pengingat yang jatuh tempo, satu kali per jadwal. */
export async function dispatchDueReminders(now = new Date()) {
  const summary = { checked: 0, sent: 0, failed: 0, removed: 0, skipped: 0 };
  if (!ensureConfigured()) return { ...summary, configured: false };

  const candidates = await db.reminder.findMany({
    where: {
      active: true,
      dueAt: { lte: now, gte: new Date(now.getTime() - PUSH_MAX_LATE_MS) },
      OR: [{ completedAt: null }, { completedAt: { isSet: false } }],
    },
    orderBy: { dueAt: "asc" },
    take: 500,
    select: { id: true, userId: true, title: true, dueAt: true, repeat: true, active: true, completedAt: true, lastSentAt: true },
  });

  for (const reminder of candidates) {
    summary.checked++;
    if (pushDecision(reminder, now) !== "send") continue;
    // Klaim atomik: hanya satu proses cron yang mengirim jadwal ini.
    const claimed = await db.reminder.updateMany({
      where: {
        id: reminder.id,
        OR: [{ lastSentAt: null }, { lastSentAt: { isSet: false } }, { lastSentAt: { lt: reminder.dueAt } }],
      },
      data: { lastSentAt: now },
    });
    if (claimed.count === 0) {
      summary.skipped++;
      continue;
    }
    const subscriptions = await db.pushSubscription.findMany({ where: { userId: reminder.userId } });
    for (const subscription of subscriptions) {
      const result = await sendTo(subscription, { title: "Pengingat SIGAP", body: reminder.title, url: "/fitur/pengingat", tag: reminder.id });
      summary[result]++;
    }
  }
  return { ...summary, configured: true };
}
