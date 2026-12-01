import { createHash, timingSafeEqual } from "node:crypto";
import { dispatchDueReminders, dispatchEvalNotices } from "@/server/services/push";

// Dipanggil penjadwal (cron sistem / Vercel Cron) setiap 1–5 menit dengan header
// Authorization: Bearer <CRON_SECRET>. Lihat ARCHITECTURE.md §11.

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  // Bandingkan hash agar panjang sama dan waktu perbandingan konstan.
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(header), digest(`Bearer ${secret}`));
}

async function handle(request: Request) {
  if (!authorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const reminders = await dispatchDueReminders();
  const evalNotices = await dispatchEvalNotices();
  return Response.json({ reminders, evalNotices }, { headers: { "Cache-Control": "no-store" } });
}

export const GET = handle;
export const POST = handle;
