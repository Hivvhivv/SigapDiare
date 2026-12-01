import { BellRing, Check, Eye, EyeOff, PenLine, Plus, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmSubmit } from "@/components/admin/eval/confirm-submit";
import { Container, PageHeader } from "@/components/layout/page-header";
import { PushToggle } from "@/components/reminders/push-toggle";
import { ButtonLink } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Chip } from "@/components/ui/chip";
import { REMINDER_INTRO, REMINDER_REPEAT_LABEL, REMINDER_TEMPLATES } from "@/content/copy/reminder";
import { formatDateTimeId } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { reminderAction } from "@/server/actions/reminder";
import { requireRespondent } from "@/server/guards";
import { listReminders } from "@/server/queries/reminders";
import { getPushPublicKey } from "@/server/services/push";

export const metadata: Metadata = { title: "Pengingat" };

type Reminder = Awaited<ReturnType<typeof listReminders>>["due"][number];

// Tombol aksi kartu: ikon + teks agar jelas bagi pengguna yang kurang akrab dengan ikon.
const actionButton = "inline-flex h-11 items-center gap-1.5 rounded-full px-2.5 text-label font-semibold hover:bg-surface-container";

export default async function RemindersPage(props: PageProps<"/fitur/pengingat">) {
  const user = await requireRespondent();
  const { due, upcoming, inactive } = await listReminders(user);
  const search = await props.searchParams;
  const empty = due.length + upcoming.length + inactive.length === 0;
  const pushKey = getPushPublicKey();

  return (
    <Container narrow>
      <PageHeader title="Pengingat SIGAP" description={REMINDER_INTRO} back={{ href: "/fitur" }} illustration="pengingat" tone="sunny" compact />
      <div className="flex flex-col gap-6">
        {search.tersimpan && <Callout variant="success">Pengingat tersimpan.</Callout>}

        <ButtonLink href="/fitur/pengingat/baru" className="w-full sm:w-fit">
          <Plus aria-hidden className="size-5" />
          Buat Pengingat
        </ButtonLink>

        {due.length > 0 && (
          <Group title="Saatnya sekarang" tone="due" reminders={due} timeZone={user.timezone} />
        )}
        {upcoming.length > 0 && <Group title="Akan datang" reminders={upcoming} timeZone={user.timezone} />}

        {pushKey && <PushToggle publicKey={pushKey} />}

        {empty && (
          <section aria-labelledby="template-title" className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface p-5">
            <h2 id="template-title" className="text-h3 font-bold">
              Mulai dari contoh
            </h2>
            <p className="text-body text-on-surface-variant">Pilih salah satu, lalu atur tanggal dan jamnya.</p>
            <ul className="flex flex-col gap-2">
              {Object.entries(REMINDER_TEMPLATES).map(([key, template]) => (
                <li key={key}>
                  <Link
                    href={`/fitur/pengingat/baru?contoh=${key}`}
                    className="flex min-h-14 items-center gap-3 rounded-lg border border-outline-variant px-4 py-3 hover:bg-surface-container"
                  >
                    <BellRing aria-hidden className="size-5 shrink-0 text-primary-600" />
                    <span className="flex flex-col">
                      <span className="text-body font-semibold">{template.title}</span>
                      <span className="text-caption text-on-surface-variant">{REMINDER_REPEAT_LABEL[template.repeat]}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {inactive.length > 0 && <Group title="Selesai / nonaktif" reminders={inactive} timeZone={user.timezone} muted />}
      </div>
    </Container>
  );
}

function Group({
  title,
  reminders,
  timeZone,
  tone,
  muted,
}: {
  title: string;
  reminders: Reminder[];
  timeZone: string;
  tone?: "due";
  muted?: boolean;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-h3 font-bold">{title}</h2>
      <ul className="flex flex-col gap-2">
        {reminders.map((reminder) => {
          const finished = Boolean(reminder.completedAt);
          return (
            <li
              key={reminder.id}
              className={
                tone === "due"
                  ? "flex flex-col gap-3 rounded-lg border-2 border-warning-border bg-warning-soft p-4"
                  : "flex flex-col gap-3 rounded-lg border border-outline-variant bg-surface p-4"
              }
            >
              <div className="min-w-0">
                <p className="mb-1 flex flex-wrap gap-1">
                  {tone === "due" && (
                    <Chip tone="warning">
                      <BellRing aria-hidden className="size-4" />
                      Saatnya
                    </Chip>
                  )}
                  <Chip tone="neutral">{REMINDER_REPEAT_LABEL[reminder.repeat]}</Chip>
                  {finished && <Chip tone="success">Selesai</Chip>}
                  {!reminder.active && <Chip tone="neutral">Nonaktif</Chip>}
                </p>
                <p className={muted ? "text-body font-semibold text-on-surface-variant" : "text-body font-semibold"}>{reminder.title}</p>
                {reminder.description && <p className="text-caption whitespace-pre-line text-on-surface-variant">{reminder.description}</p>}
                <p className="text-caption text-on-surface-variant">
                  {finished && reminder.completedAt
                    ? `Selesai ${formatDateTimeId(reminder.completedAt, timeZone)} WIB`
                    : `${reminder.repeat === "DAILY" ? "Berikutnya" : "Jadwal"} ${formatDateTimeId(reminder.dueAt, timeZone)} WIB`}
                </p>
              </div>
              <div className="-mx-1 -mb-1 flex flex-wrap items-center gap-1 border-t border-outline-variant/70 pt-2">
                {tone === "due" && (
                  <form action={reminderAction}>
                    <input type="hidden" name="reminderId" value={reminder.id} />
                    <input type="hidden" name="op" value="done" />
                    <button
                      type="submit"
                      className="inline-flex h-11 items-center gap-1.5 rounded-full bg-primary-600 px-4 text-label font-semibold text-white hover:bg-primary-700"
                    >
                      <Check aria-hidden className="size-5" />
                      Sudah
                    </button>
                  </form>
                )}
                <Link href={`/fitur/pengingat/${reminder.id}`} aria-label={`Ubah: ${reminder.title}`} className={cn(actionButton, "text-primary-700")}>
                  <PenLine aria-hidden className="size-5" />
                  Ubah
                </Link>
                {!finished && (
                  <form action={reminderAction}>
                    <input type="hidden" name="reminderId" value={reminder.id} />
                    <input type="hidden" name="op" value="toggle" />
                    <button
                      type="submit"
                      aria-label={`${reminder.active ? "Matikan" : "Nyalakan"}: ${reminder.title}`}
                      className={cn(actionButton, "text-on-surface-variant")}
                    >
                      {reminder.active ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
                      {reminder.active ? "Matikan" : "Nyalakan"}
                    </button>
                  </form>
                )}
                <form action={reminderAction}>
                  <input type="hidden" name="reminderId" value={reminder.id} />
                  <input type="hidden" name="op" value="delete" />
                  <ConfirmSubmit
                    message={`Hapus pengingat "${reminder.title}"?`}
                    aria-label={`Hapus: ${reminder.title}`}
                    className="inline-flex h-11 items-center gap-1.5 rounded-full px-2.5 text-label font-semibold text-danger-strong hover:bg-danger-soft"
                  >
                    <Trash2 aria-hidden className="size-5" />
                    Hapus
                  </ConfirmSubmit>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
