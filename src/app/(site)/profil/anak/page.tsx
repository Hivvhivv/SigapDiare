import { Check, PenLine, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChildAvatar } from "@/components/child/child-avatar";
import { Container, PageHeader } from "@/components/layout/page-header";
import { Button, ButtonLink } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Chip } from "@/components/ui/chip";
import { ageInMonths, formatAge, todayAsDateOnly } from "@/lib/dates";
import { setActiveChild } from "@/server/actions/child";
import { db } from "@/server/db";
import { requireRespondent } from "@/server/guards";

export const metadata: Metadata = { title: "Ganti Anak" };

// Halaman tujuan tombol "Ganti Anak": hanya memilih/menambah anak, tanpa tombol keluar.
export default async function SwitchChildPage(props: PageProps<"/profil/anak">) {
  const user = await requireRespondent({ allowNoChild: true });
  const children = await db.childProfile.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } });
  const today = todayAsDateOnly(user.timezone);
  const search = await props.searchParams;

  return (
    <Container narrow>
      <PageHeader
        title="Pilih Anak"
        description="Pilih anak yang ingin dipantau. Beranda akan menampilkan data anak yang dipilih."
        back={{ href: "/beranda", label: "Kembali ke Beranda" }}
      />

      {search.tersimpan && (
        <div className="mb-4">
          <Callout variant="success">Profil anak tersimpan.</Callout>
        </div>
      )}
      {search.dihapus && (
        <div className="mb-4">
          <Callout variant="info">Profil anak sudah dihapus.</Callout>
        </div>
      )}

      <ul className="flex flex-col gap-3">
        {children.map((child) => {
          const active = child.id === user.activeChildId;
          return (
            <li
              key={child.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
                active ? "border-2 border-primary-600 bg-primary-50" : "border-outline-variant bg-surface"
              }`}
            >
              <div className="flex items-center gap-3">
                <ChildAvatar avatarKey={child.avatarKey} nickname={child.nickname} />
                <div>
                  <p className="flex flex-wrap items-center gap-2 text-body font-semibold">
                    {child.nickname}
                    {active && <Chip tone="success">Anak Aktif</Chip>}
                  </p>
                  <p className="text-caption text-on-surface-variant">
                    {formatAge(ageInMonths(child.birthDate, today))} · {child.sex === "FEMALE" ? "Perempuan" : "Laki-laki"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Link
                  href={`/profil/anak/${child.id}`}
                  aria-label={`Ubah profil ${child.nickname}`}
                  className="flex size-11 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container"
                >
                  <PenLine aria-hidden className="size-5" />
                </Link>
                {active ? (
                  <span className="inline-flex items-center gap-1 text-label font-semibold text-primary-700">
                    <Check aria-hidden className="size-5" />
                    Dipilih
                  </span>
                ) : (
                  <form action={setActiveChild}>
                    <input type="hidden" name="childId" value={child.id} />
                    <Button type="submit" variant="primary" size="sm">
                      Pilih
                    </Button>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <ButtonLink href="/onboarding/anak" variant="tonal" className="mt-6 w-full sm:w-auto">
        <Plus aria-hidden className="size-5" />
        Tambah Anak
      </ButtonLink>
    </Container>
  );
}
