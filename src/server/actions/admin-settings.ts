"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { lessonBodyToText } from "@/lib/content/lesson-body";
import { formString, type FormState } from "@/lib/form";
import { parseSettingsForm } from "@/lib/validation/settings";
import { logAudit } from "../audit";
import { db } from "../db";
import { requireSuperAdmin } from "../guards";
import {
  SETTING_PRIVACY_POLICY,
  SETTING_SUPPORT_CONTACT,
  SETTING_SUPPORT_WHATSAPP,
  getPrivacyPolicy,
  getSupportContact,
  getSupportWhatsapp,
} from "../queries/settings";

function upsertSetting(key: string, value: Prisma.InputJsonValue) {
  return db.siteSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
}

export async function saveSiteSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireSuperAdmin();
  const values = {
    whatsapp: formString(formData, "whatsapp"),
    supportContact: formString(formData, "supportContact"),
    privacyVersion: formString(formData, "privacyVersion"),
    privacyBody: formString(formData, "privacyBody"),
  };
  const parsed = parseSettingsForm(values);
  if (!parsed.ok) return { errors: parsed.errors, message: "Periksa kembali isian pengaturan.", values };
  const data = parsed.data;

  const [currentWhatsapp, currentContact, currentPolicy] = await Promise.all([
    getSupportWhatsapp(),
    getSupportContact(),
    getPrivacyPolicy(),
  ]);
  const policyChanged = lessonBodyToText(data.privacyBody) !== lessonBodyToText(currentPolicy.blocks);
  // Persetujuan responden dicatat per versi; isi baru dengan versi lama membuat catatan itu menyesatkan.
  if (policyChanged && data.privacyVersion === currentPolicy.version) {
    return {
      errors: { privacyVersion: ["Isi kebijakan berubah. Ganti nomor versinya, misalnya dengan bulan ini (2026-12)."] },
      message: "Periksa kembali isian pengaturan.",
      values,
    };
  }

  const changed = [
    data.whatsapp !== currentWhatsapp && "whatsapp",
    data.supportContact !== currentContact && "supportContact",
    (policyChanged || data.privacyVersion !== currentPolicy.version) && "privacyPolicy",
  ].filter((key): key is string => Boolean(key));
  if (changed.length === 0) return { ok: true, message: "Tidak ada perubahan." };

  await db.$transaction([
    data.whatsapp
      ? upsertSetting(SETTING_SUPPORT_WHATSAPP, data.whatsapp)
      : db.siteSetting.deleteMany({ where: { key: SETTING_SUPPORT_WHATSAPP } }),
    data.supportContact
      ? upsertSetting(SETTING_SUPPORT_CONTACT, data.supportContact)
      : db.siteSetting.deleteMany({ where: { key: SETTING_SUPPORT_CONTACT } }),
    ...(changed.includes("privacyPolicy")
      ? [upsertSetting(SETTING_PRIVACY_POLICY, { version: data.privacyVersion, body: data.privacyBody, updatedAt: new Date().toISOString() })]
      : []),
  ]);
  // Hanya nama pengaturan yang berubah; nilainya (mis. nomor HP) tidak dicatat.
  await logAudit(admin.id, "settings.update", "site", { changed });
  for (const path of ["/admin/pengaturan", "/lupa-kode", "/kebijakan-privasi", "/faq", "/beranda"]) revalidatePath(path);
  return { ok: true, message: "Pengaturan disimpan." };
}
