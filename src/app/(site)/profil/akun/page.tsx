import type { Metadata } from "next";
import { AccountForm } from "@/components/forms/account-form";
import { Container, PageHeader } from "@/components/layout/page-header";
import { formatPhone } from "@/lib/phone";
import { requireRespondent } from "@/server/guards";

export const metadata: Metadata = { title: "Ubah Data Akun" };

export default async function AccountSettingsPage() {
  const user = await requireRespondent({ allowNoChild: true });

  return (
    <Container narrow>
      <PageHeader
        title="Ubah Data Akun"
        description="Ubah nama atau nomor HP. Kode akses tetap sama."
        back={{ href: "/profil", label: "Profil Saya" }}
      />
      <div className="rounded-xl border border-outline-variant bg-surface p-6">
        <AccountForm initial={{ name: user.name, phone: user.phoneNumber ? formatPhone(user.phoneNumber) : "" }} />
      </div>
    </Container>
  );
}
