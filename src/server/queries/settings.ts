import "server-only";
import { DEFAULT_PRIVACY_BODY, DEFAULT_PRIVACY_VERSION } from "@/content/copy/privacy";
import { asLessonBlocks, parseLessonBody, type LessonBlock } from "@/lib/content/lesson-body";
import { db } from "../db";

export const SETTING_SUPPORT_WHATSAPP = "support.whatsapp";
export const SETTING_SUPPORT_CONTACT = "support.contact";
export const SETTING_PRIVACY_POLICY = "privacy.policy";

async function readSetting(key: string) {
  return (await db.siteSetting.findUnique({ where: { key } }))?.value ?? null;
}

/** Nomor WhatsApp admin dalam format wa.me (628…), atau null bila belum diatur. */
export async function getSupportWhatsapp() {
  const value = await readSetting(SETTING_SUPPORT_WHATSAPP);
  const digits = typeof value === "string" ? value.replace(/\D/g, "") : "";
  return digits.length >= 10 ? digits : null;
}

/** Teks kontak bantuan pengelola (nama, jam layanan, dll.), atau null. */
export async function getSupportContact() {
  const value = await readSetting(SETTING_SUPPORT_CONTACT);
  return typeof value === "string" && value.trim() ? value : null;
}

export type PrivacyPolicy = { version: string; blocks: LessonBlock[]; updatedAt: Date | null; isDefault: boolean };

function defaultPrivacyPolicy(): PrivacyPolicy {
  const parsed = parseLessonBody(DEFAULT_PRIVACY_BODY);
  return { version: DEFAULT_PRIVACY_VERSION, blocks: parsed.ok ? parsed.blocks : [], updatedAt: null, isDefault: true };
}

/** Kebijakan privasi yang berlaku. Versinya dicatat di `Consent` saat responden mendaftar. */
export async function getPrivacyPolicy(): Promise<PrivacyPolicy> {
  const value = await readSetting(SETTING_PRIVACY_POLICY);
  if (!value || typeof value !== "object" || Array.isArray(value)) return defaultPrivacyPolicy();
  const { version, body, updatedAt } = value as Record<string, unknown>;
  const blocks = asLessonBlocks(body);
  if (typeof version !== "string" || blocks.length === 0) return defaultPrivacyPolicy();
  return { version, blocks, updatedAt: typeof updatedAt === "string" ? new Date(updatedAt) : null, isDefault: false };
}
