// Notifikasi kuis (pretest/posttest) lewat web push. Fungsi murni; dipakai cron dan unit test.
import { windowStatus } from "./window";

export type NoticeKind = "OPEN" | "CLOSING";

/** Pengingat "segera ditutup" dikirim dalam rentang ini sebelum jendela ditutup. */
export const CLOSING_NOTICE_MS = 2 * 24 * 60 * 60 * 1000;
/** Jam tenang WIB: notifikasi tidak dikirim pukul 20.00–07.00 (WIB tanpa daylight saving). */
const QUIET_FROM_HOUR = 20;
const QUIET_UNTIL_HOUR = 7;

export function isQuietHours(now: Date) {
  const hour = (now.getUTCHours() + 7) % 24;
  return hour >= QUIET_FROM_HOUR || hour < QUIET_UNTIL_HOUR;
}

/**
 * Notifikasi yang perlu dikirim untuk satu instrumen dan satu responden; null bila tidak ada.
 * Paling banyak satu per pemanggilan: "segera ditutup" didahulukan, dan bila itu terkirim,
 * "sudah dibuka" tidak dikirim lagi sesudahnya.
 */
export function pickNotice(
  instrument: { opensAt: Date | null; closesAt: Date | null },
  sent: ReadonlySet<NoticeKind>,
  now: Date,
): NoticeKind | null {
  if (windowStatus(instrument.opensAt, instrument.closesAt, now) !== "OPEN") return null;
  if (sent.has("CLOSING")) return null;
  const closingSoon = instrument.closesAt !== null && instrument.closesAt.getTime() - now.getTime() <= CLOSING_NOTICE_MS;
  if (closingSoon) return "CLOSING";
  return sent.has("OPEN") ? null : "OPEN";
}

/** Siapa yang diingatkan (EVAL-05): Kuis Akhir hanya untuk yang sudah mengirim Kuis Awal. */
export function isEligibleForNotice(phase: "PRETEST" | "POSTTEST", submitted: { pretest: boolean; posttest: boolean }) {
  return phase === "PRETEST" ? !submitted.pretest : submitted.pretest && !submitted.posttest;
}
