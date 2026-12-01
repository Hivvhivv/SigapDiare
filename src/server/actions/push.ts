"use server";

import { parsePushSubscription } from "@/lib/validation/push";
import { db } from "../db";
import { requireRespondent } from "../guards";
import { HOUR, isRateLimited, recordAttempt } from "../rate-limit";
import { sendTestPush } from "../services/push";

/** Simpan langganan browser ini untuk akun yang sedang masuk (REMIND-04). */
export async function savePushSubscription(input: unknown): Promise<{ ok: boolean }> {
  const user = await requireRespondent();
  const data = parsePushSubscription(input);
  if (!data) return { ok: false };
  // Endpoint unik per browser: bila sebelumnya dipakai akun lain di perangkat yang sama, pindahkan ke akun ini.
  await db.pushSubscription.upsert({
    where: { endpoint: data.endpoint },
    create: { ...data, userId: user.id },
    update: { p256dh: data.p256dh, auth: data.auth, userId: user.id },
  });
  return { ok: true };
}

export async function removePushSubscription(endpoint: unknown): Promise<{ ok: boolean }> {
  const user = await requireRespondent();
  if (typeof endpoint !== "string" || endpoint.length > 2048) return { ok: false };
  await db.pushSubscription.deleteMany({ where: { endpoint, userId: user.id } });
  return { ok: true };
}

export async function sendTestNotification(): Promise<{ sent: number; limited?: boolean }> {
  const user = await requireRespondent();
  const key = `push-test:${user.id}`;
  if (isRateLimited(key, 5)) return { sent: 0, limited: true };
  recordAttempt(key, HOUR);
  return sendTestPush(user.id);
}
