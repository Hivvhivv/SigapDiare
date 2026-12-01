// Validasi langganan web push dari browser (REMIND-04). Fungsi murni; dipakai server action dan unit test.
import { z } from "zod";

// Server mengirim POST ke endpoint ini, jadi hanya layanan push resmi yang diterima (mencegah SSRF).
const PUSH_HOST_SUFFIXES = [
  "fcm.googleapis.com", // Chrome, Edge (Android), browser Chromium
  "push.services.mozilla.com", // Firefox
  "push.apple.com", // Safari / iOS (web.push.apple.com)
  "notify.windows.com", // Edge di Windows (WNS)
];

const base64url = z.string().regex(/^[A-Za-z0-9_-]+={0,2}$/);

const subscriptionSchema = z.object({
  endpoint: z.string().max(2048),
  keys: z.object({ p256dh: base64url.min(40).max(200), auth: base64url.min(10).max(100) }),
});

export type PushSubscriptionData = { endpoint: string; p256dh: string; auth: string };

export function isAllowedPushEndpoint(endpoint: string) {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return false;
  return PUSH_HOST_SUFFIXES.some((suffix) => url.hostname === suffix || url.hostname.endsWith(`.${suffix}`));
}

/** Hasil `JSON.parse(JSON.stringify(pushSubscription))` dari browser; null bila tidak valid. */
export function parsePushSubscription(value: unknown): PushSubscriptionData | null {
  const parsed = subscriptionSchema.safeParse(value);
  if (!parsed.success || !isAllowedPushEndpoint(parsed.data.endpoint)) return null;
  return { endpoint: parsed.data.endpoint, p256dh: parsed.data.keys.p256dh, auth: parsed.data.keys.auth };
}
