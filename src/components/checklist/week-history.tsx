import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, CircleCheck } from "lucide-react";
import Link from "next/link";
import { Chip } from "@/components/ui/chip";
import { cn } from "@/lib/utils";
import type { getChecklistWeek } from "@/server/queries/checklist";

type Week = Awaited<ReturnType<typeof getChecklistWeek>>;

const UTC = "UTC"; // tanggal checklist disimpan sebagai tengah malam UTC dari tanggal lokal
const dayName = new Intl.DateTimeFormat("id-ID", { timeZone: UTC, weekday: "long" });
const shortDate = new Intl.DateTimeFormat("id-ID", { timeZone: UTC, day: "numeric", month: "short" });
const longDate = new Intl.DateTimeFormat("id-ID", { timeZone: UTC, day: "numeric", month: "long", year: "numeric" });

const navClass =
  "inline-flex size-11 items-center justify-center rounded-full border border-outline-variant bg-surface text-on-surface hover:bg-surface-container";

function weekLink(offset: number) {
  return offset === 0 ? "/fitur/checklist#riwayat" : `/fitur/checklist?minggu=${offset}#riwayat`;
}

export function WeekHistory({ week }: { week: Week }) {
  const { offset, earliest, days, recordedDays, activeCount, today } = week;
  const thisWeek = offset === 0;
  const range = `${shortDate.format(days[0].date)} – ${longDate.format(days[6].date)}`;

  return (
    <section id="riwayat" aria-labelledby="history-title" className="mt-8 scroll-mt-24 rounded-xl border border-outline-variant bg-surface p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="history-title" className="flex items-center gap-2 text-h3 font-bold">
            <CalendarDays aria-hidden className="size-6 text-primary-600" />
            Riwayat Mingguan
          </h2>
          <p className="text-caption text-on-surface-variant">{range}</p>
        </div>
        <nav aria-label="Pilih minggu" className="flex gap-2">
          {offset > earliest ? (
            <Link href={weekLink(offset - 1)} aria-label="Minggu sebelumnya" className={navClass}>
              <ChevronLeft aria-hidden className="size-5" />
            </Link>
          ) : (
            <span aria-hidden className={cn(navClass, "opacity-30")}>
              <ChevronLeft className="size-5" />
            </span>
          )}
          {!thisWeek ? (
            <Link href={weekLink(offset + 1)} aria-label="Minggu berikutnya" className={navClass}>
              <ChevronRight aria-hidden className="size-5" />
            </Link>
          ) : (
            <span aria-hidden className={cn(navClass, "opacity-30")}>
              <ChevronRight className="size-5" />
            </span>
          )}
        </nav>
      </div>

      <p className="mb-4 rounded-lg bg-success-soft p-3 text-body">
        {recordedDays > 0
          ? `${thisWeek ? "Minggu ini" : "Minggu itu"} Ayah/Bunda mengisi checklist di ${recordedDays} hari. ${thisWeek ? "Terus pertahankan, ya!" : "Hebat!"}`
          : thisWeek
            ? "Belum ada catatan minggu ini. Yuk, mulai dari satu kebiasaan hari ini."
            : "Tidak ada catatan di minggu itu."}
      </p>

      <ol className="flex flex-col gap-2">
        {days.map((day) => {
          const isToday = day.date.getTime() === today.getTime();
          const label = (
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <span className="font-semibold capitalize">{dayName.format(day.date)}</span>
              <span className="text-caption text-on-surface-variant">{shortDate.format(day.date)}</span>
              {isToday && <Chip tone="primary">Hari ini</Chip>}
            </span>
          );

          if (day.status !== "recorded") {
            return (
              <li key={day.date.getTime()} className="flex min-h-12 items-center gap-3 rounded-lg px-3 text-body">
                {label}
                <span className="text-caption text-on-surface-variant">{day.status === "future" ? "–" : "Belum dicatat"}</span>
              </li>
            );
          }

          const count = day.checkedIds.length;
          const percent = Math.round((count / Math.max(activeCount, count, 1)) * 100);
          return (
            <li key={day.date.getTime()}>
              <details className="group rounded-lg border border-outline-variant">
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-3 py-2 text-body [&::-webkit-details-marker]:hidden">
                  {label}
                  <span className="flex w-28 flex-col items-end gap-1 sm:w-36">
                    <span className="text-caption font-semibold text-success-strong">{count} kebiasaan</span>
                    <span aria-hidden className="h-1.5 w-full overflow-hidden rounded-full bg-success-soft">
                      <span className="block h-full rounded-full bg-success" style={{ width: `${percent}%` }} />
                    </span>
                  </span>
                  <ChevronDown aria-hidden className="size-5 shrink-0 text-on-surface-variant transition-transform group-open:rotate-180" />
                </summary>
                {count === 0 ? (
                  <p className="px-3 pb-3 text-caption text-on-surface-variant">Disimpan tanpa centang.</p>
                ) : (
                  <ul className="flex flex-col gap-1.5 px-3 pb-3">
                    {day.labels.map((text, i) => (
                      <li key={i} className="flex items-start gap-2 text-caption">
                        <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success-strong" />
                        {text}
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            </li>
          );
        })}
      </ol>

      {!thisWeek && (
        <Link href={weekLink(0)} className="mt-4 inline-flex min-h-11 items-center text-label font-semibold text-primary-700 hover:underline">
          Kembali ke minggu ini
        </Link>
      )}
    </section>
  );
}
