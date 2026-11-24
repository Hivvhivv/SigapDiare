// Validasi Pengaturan Website. Fungsi murni; dipakai server action dan unit test.
import { parseLessonBody, type LessonBlock } from "@/lib/content/lesson-body";
import { normalizeIndonesianPhone } from "@/lib/phone";

export const SUPPORT_CONTACT_MAX = 300;
export const PRIVACY_BODY_MAX = 10000;
const VERSION_PATTERN = /^[0-9A-Za-z.-]{1,20}$/;

export type SiteSettingsData = {
  /** Format wa.me: 628… tanpa tanda +, atau null bila dikosongkan. */
  whatsapp: string | null;
  supportContact: string | null;
  privacyVersion: string;
  privacyBody: LessonBlock[];
};

type Result = { ok: true; data: SiteSettingsData } | { ok: false; errors: Record<string, string[]> };

export function parseSettingsForm(values: Record<string, string>): Result {
  const errors: Record<string, string[]> = {};

  let whatsapp: string | null = null;
  if (values.whatsapp.trim()) {
    const e164 = normalizeIndonesianPhone(values.whatsapp.trim());
    if (e164) whatsapp = e164.slice(1);
    else errors.whatsapp = ["Nomor WhatsApp tidak valid. Contoh: 0812-3456-7890"];
  }

  const supportContact = values.supportContact.trim();
  if (supportContact.length > SUPPORT_CONTACT_MAX) errors.supportContact = [`Maksimal ${SUPPORT_CONTACT_MAX} karakter`];

  const privacyVersion = values.privacyVersion.trim();
  if (!VERSION_PATTERN.test(privacyVersion)) {
    errors.privacyVersion = ["Isi versi 1–20 karakter (huruf, angka, titik, tanda hubung). Contoh: 2026-12"];
  }

  let privacyBody: LessonBlock[] = [];
  if (values.privacyBody.length > PRIVACY_BODY_MAX) {
    errors.privacyBody = [`Maksimal ${PRIVACY_BODY_MAX} karakter`];
  } else {
    const parsed = parseLessonBody(values.privacyBody);
    if (parsed.ok) privacyBody = parsed.blocks;
    else errors.privacyBody = [values.privacyBody.trim() ? parsed.error : "Teks kebijakan privasi masih kosong"];
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { whatsapp, supportContact: supportContact || null, privacyVersion, privacyBody } };
}
