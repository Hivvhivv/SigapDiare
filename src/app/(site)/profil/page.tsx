import { ArrowLeftRight, BookOpen, ChevronRight, ClipboardCheck, FileText, KeyRound, ListChecks, LogOut, NotebookPen, PenLine, Trash2, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { RevealCode } from "@/components/access-code/reveal-code";
import { ChildAvatar } from "@/components/child/child-avatar";
import { SceneDecor } from "@/components/illustrations/scene";
import { Container } from "@/components/layout/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { ageInMonths, formatAge, formatDateId, formatDateTimeId, todayAsDateOnly } from "@/lib/dates";
import { PHASE_FRIENDLY_LABEL } from "@/lib/eval/window";
import { formatPhone } from "@/lib/phone";
import { initials } from "@/lib/utils";
import { logout } from "@/server/actions/auth";
import { db } from "@/server/db";
import { requireRespondent } from "@/server/guards";
import { getActivitySummary } from "@/server/queries/profile";
import { readableAccessCode } from "@/server/services/respondents";

export const metadata: Metadata = { title: "Profil Saya" };

export default async function ProfilePage() {
  const user = await requireRespondent({ allowNoChild: true });
  const account = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: {
      accessCodeEnc: true,
      participants: { take: 1, select: { code: true } },
      _count: { select: { children: true } },
    },
  });
  const activeChild = user.activeChildId
    ? await db.childProfile.findFirst({ where: { id: user.activeChildId, userId: user.id } })
    : null;
  const code = readableAccessCode(account.accessCodeEnc);
  const today = todayAsDateOnly(user.timezone);
  const activity = await getActivitySummary(user);
  const evalSummary = (["PRETEST", "POSTTEST"] as const)
    .map((phase) => {
      const at = activity.eval[phase];
      return `${PHASE_FRIENDLY_LABEL[phase]}: ${at ? `dikirim ${formatDateId(at, user.timezone)}` : "belum"}`;
    })
    .join(" · ");
  const history: { href: string; Icon: LucideIcon; title: string; summary: string; detail?: string }[] = [
    {
      href: "/edukasi",
      Icon: BookOpen,
      title: "Materi Dibaca",
      summary: `${activity.lessons.count} submateri selesai`,
      detail: activity.lessons.last
        ? `Terakhir: ${activity.lessons.last.title}, ${formatDateId(activity.lessons.last.at, user.timezone)}`
        : undefined,
    },
    {
      href: "/fitur/checklist",
      Icon: ListChecks,
      title: "Checklist Harian",
      summary: `Diisi ${activity.checklist.count} hari`,
      // Tanggal checklist disimpan sebagai tengah malam UTC, jadi diformat dalam UTC.
      detail: activity.checklist.lastDate ? `Terakhir: ${formatDateId(activity.checklist.lastDate, "UTC")}` : undefined,
    },
    {
      href: "/fitur/pelacak",
      Icon: NotebookPen,
      title: "Catatan Diare",
      summary: `${activity.tracker.count} catatan`,
      detail: activity.tracker.last
        ? `Terakhir: ${activity.tracker.last.childName}, ${formatDateTimeId(activity.tracker.last.at, user.timezone)} WIB`
        : undefined,
    },
    { href: "/evaluasi", Icon: ClipboardCheck, title: "Kuis", summary: evalSummary },
  ];

  return (
    <Container narrow>
      {/* Kepala profil: data orang tua/pengasuh. */}
      <section
        aria-labelledby="profile-title"
        className="relative isolate mb-6 flex items-center gap-4 overflow-hidden rounded-xl border border-primary-100 bg-linear-to-b from-secondary-100 via-primary-50 to-surface p-5 pb-12 sm:p-6 sm:pb-14"
      >
        <SceneDecor />
        <span
          aria-hidden
          className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary-600 text-h3 font-bold text-white ring-4 ring-white sm:size-20 sm:text-h2"
        >
          {initials(user.name)}
        </span>
        <div className="min-w-0">
          <p className="text-eyebrow font-bold tracking-[0.08em] text-primary-700 uppercase">Profil Saya</p>
          <h1 id="profile-title" className="text-h2 font-extrabold break-words text-primary-800">
            {user.name}
          </h1>
          <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-body">
            <div className="flex gap-1">
              <dt className="sr-only">Nomor HP</dt>
              <dd>{user.phoneNumber ? formatPhone(user.phoneNumber) : "–"}</dd>
            </div>
            {account.participants[0] && (
              <div className="flex gap-1">
                <dt className="text-on-surface-variant">No. Peserta</dt>
                <dd className="font-semibold">{account.participants[0].code}</dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      <section className="mb-6 rounded-xl border border-outline-variant bg-surface p-6">
        <h2 className="mb-1 flex items-center gap-2 text-h3 font-bold">
          <KeyRound aria-hidden className="size-5 text-primary-600" />
          Kode Akses
        </h2>
        <p className="mb-4 text-caption text-on-surface-variant">Kode ini dipakai setiap kali masuk. Jangan dibagikan ke orang lain.</p>
        {code && <RevealCode code={code} />}
      </section>

      <section className="mb-6 rounded-xl border border-outline-variant bg-surface p-6">
        <h2 className="mb-3 text-h3 font-bold">Profil Anak</h2>
        {activeChild ? (
          <div className="mb-4 flex items-center gap-3">
            <ChildAvatar avatarKey={activeChild.avatarKey} nickname={activeChild.nickname} decorative />
            <p className="flex flex-wrap items-center gap-2 text-body">
              <span className="font-semibold">{activeChild.nickname}</span>
              <span className="text-on-surface-variant">· {formatAge(ageInMonths(activeChild.birthDate, today))}</span>
              <Chip tone="success">Anak Aktif</Chip>
            </p>
          </div>
        ) : (
          <p className="mb-4 text-body text-on-surface-variant">Belum ada profil anak.</p>
        )}
        <p className="mb-4 text-caption text-on-surface-variant">{account._count.children} profil anak terdaftar.</p>
        <ButtonLink href="/profil/anak" variant="tonal">
          <ArrowLeftRight aria-hidden className="size-5" />
          Ganti / Tambah Anak
        </ButtonLink>
      </section>

      <section aria-labelledby="history-title" className="mb-6 rounded-xl border border-outline-variant bg-surface p-2">
        <h2 id="history-title" className="px-4 pt-4 pb-2 text-h3 font-bold">
          Riwayat Aktivitas
        </h2>
        <ul>
          {history.map(({ href, Icon, title, summary, detail }) => (
            <li key={href}>
              <Link href={href} className="flex min-h-14 items-center gap-3 rounded-lg px-4 py-3 hover:bg-surface-container">
                <Icon aria-hidden className="size-5 shrink-0 text-primary-600" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-body font-semibold">{title}</span>
                  <span className="text-caption text-on-surface-variant">{summary}</span>
                  {detail && <span className="text-caption text-on-surface-variant">{detail}</span>}
                </span>
                <ChevronRight aria-hidden className="size-5 shrink-0 text-on-surface-variant" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="account-title" className="rounded-xl border border-outline-variant bg-surface p-2">
        <h2 id="account-title" className="sr-only">
          Pengaturan Akun
        </h2>
        <Link href="/profil/akun" className="flex min-h-14 items-center gap-3 rounded-lg px-4 text-body font-semibold hover:bg-surface-container">
          <PenLine aria-hidden className="size-5 text-on-surface-variant" />
          <span className="flex-1">Ubah Nama & Nomor HP</span>
          <ChevronRight aria-hidden className="size-5 text-on-surface-variant" />
        </Link>
        <Link href="/kebijakan-privasi" className="flex min-h-14 items-center gap-3 rounded-lg px-4 text-body font-semibold hover:bg-surface-container">
          <FileText aria-hidden className="size-5 text-on-surface-variant" />
          <span className="flex-1">Kebijakan Privasi</span>
          <ChevronRight aria-hidden className="size-5 text-on-surface-variant" />
        </Link>
        <Link
          href="/profil/hapus-akun"
          className="flex min-h-14 items-center gap-3 rounded-lg px-4 text-body font-semibold text-danger-strong hover:bg-danger-soft"
        >
          <Trash2 aria-hidden className="size-5" />
          <span className="flex-1">Hapus Akun</span>
          <ChevronRight aria-hidden className="size-5" />
        </Link>
      </section>

      <form action={logout} className="mt-6">
        <button
          type="submit"
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-outline-variant bg-surface text-label font-semibold text-on-surface hover:bg-surface-container"
        >
          <LogOut aria-hidden className="size-5" />
          Keluar
        </button>
      </form>
    </Container>
  );
}
