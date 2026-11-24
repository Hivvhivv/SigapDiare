import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings/settings-form";
import { lessonBodyToText } from "@/lib/content/lesson-body";
import { formatDateTimeId } from "@/lib/dates";
import { formatPhone } from "@/lib/phone";
import { requireSuperAdmin } from "@/server/guards";
import { getPrivacyPolicy, getSupportContact, getSupportWhatsapp } from "@/server/queries/settings";

export const metadata: Metadata = { title: "Pengaturan Website" };

export default async function AdminSettingsPage() {
  await requireSuperAdmin();
  const [whatsapp, supportContact, privacy] = await Promise.all([getSupportWhatsapp(), getSupportContact(), getPrivacyPolicy()]);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-h1 font-bold">Pengaturan Website</h1>
        <p className="text-body text-on-surface-variant">
          Hanya Super Admin yang dapat mengubah pengaturan ini. Setiap perubahan dicatat di audit log.
        </p>
        <p className="mt-1 text-caption text-on-surface-variant">
          Kebijakan privasi versi {privacy.version}
          {privacy.isDefault ? " (teks bawaan, belum pernah diubah)" : privacy.updatedAt && `, diperbarui ${formatDateTimeId(privacy.updatedAt)} WIB`}
        </p>
      </div>
      <SettingsForm
        initial={{
          whatsapp: whatsapp ? formatPhone(`+${whatsapp}`) : "",
          supportContact: supportContact ?? "",
          privacyVersion: privacy.version,
          privacyBody: lessonBodyToText(privacy.blocks),
        }}
      />
    </div>
  );
}
