import "server-only";
import { Prisma } from "@prisma/client";
import webpush from "web-push";
import { EVAL_NOTICE_COPY } from "@/content/copy/reminder";
import { isEligibleForNotice, isQuietHours, pickNotice, type NoticeKind } from "@/lib/eval/notify";
import { PHASE_FRIENDLY_LABEL } from "@/lib/eval/window";
import { PUSH_MAX_LATE_MS, pushDecision } from "@/lib/reminders/schedule";
import { db } from "../db";
import { getCurrentInstrument, SUBMITTED } from "../queries/eval";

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

const isUniqueViolation = (error: unknown) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";

/**
 * Dipanggil cron: beri tahu responden saat Kuis Awal/Akhir dibuka dan menjelang ditutup (lihat
 * src/lib/eval/notify.ts). Hanya untuk responden yang berlangganan notifikasi; banner di Beranda tetap ada
 * untuk yang lain. Tidak dikirim pada jam tenang (20.00–07.00 WIB); jadwal berikutnya mengirimkannya.
 */
export async function dispatchEvalNotices(now = new Date()) {
  const summary = { sent: 0, failed: 0, removed: 0, recipients: 0 };
  if (!ensureConfigured()) return { ...summary, skipped: "push belum diatur" };
  if (isQuietHours(now)) return { ...summary, skipped: "jam tenang" };

  const subscriptions = await db.pushSubscription.findMany({
    where: { user: { role: "USER", banned: false } },
    select: { id: true, userId: true, endpoint: true, p256dh: true, auth: true },
  });
  const userIds = [...new Set(subscriptions.map((s) => s.userId))];
  if (userIds.length === 0) return summary;

  for (const phase of ["PRETEST", "POSTTEST"] as const) {
    const instrument = await getCurrentInstrument(phase);
    if (!instrument || !pickNotice({ opensAt: instrument.opensAt ?? null, closesAt: instrument.closesAt ?? null }, new Set(), now)) continue;

    const [participants, notices] = await Promise.all([
      db.participant.findMany({
        where: { userId: { in: userIds } },
        select: { userId: true, attempts: { where: { submittedAt: SUBMITTED }, select: { instrument: { select: { phase: true } } } } },
      }),
      db.evalNotice.findMany({ where: { instrumentId: instrument.id, userId: { in: userIds } }, select: { userId: true, kind: true } }),
    ]);
    const submittedPhases = new Map(participants.map((p) => [p.userId, new Set(p.attempts.map((a) => a.instrument.phase))]));
    const sentKinds = new Map<string, Set<NoticeKind>>();
    for (const notice of notices) {
      const set = sentKinds.get(notice.userId) ?? new Set<NoticeKind>();
      set.add(notice.kind as NoticeKind);
      sentKinds.set(notice.userId, set);
    }

    for (const userId of userIds) {
      const phases = submittedPhases.get(userId) ?? new Set();
      if (!isEligibleForNotice(phase, { pretest: phases.has("PRETEST"), posttest: phases.has("POSTTEST") })) continue;
      const kind = pickNotice({ opensAt: instrument.opensAt ?? null, closesAt: instrument.closesAt ?? null }, sentKinds.get(userId) ?? new Set(), now);
      if (!kind) continue;
      // Klaim lewat unique index: proses cron lain yang berjalan bersamaan tidak mengirim dobel.
      try {
        await db.evalNotice.create({ data: { userId, instrumentId: instrument.id, kind } });
      } catch (error) {
        if (isUniqueViolation(error)) continue;
        throw error;
      }
      summary.recipients++;
      const label = PHASE_FRIENDLY_LABEL[phase];
      for (const subscription of subscriptions.filter((s) => s.userId === userId)) {
        const result = await sendTo(subscription, { title: "SIGAP DIARE", body: EVAL_NOTICE_COPY[kind](label), url: "/evaluasi", tag: `kuis-${instrument.id}` });
        summary[result]++;
      }
    }
  }
  return summary;
}
