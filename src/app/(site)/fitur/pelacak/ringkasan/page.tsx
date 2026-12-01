import { TriangleExclamationPoint } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageHeader } from "@/components/layout/page-header";
import { PrintButton } from "@/components/tracker/print-button";
import { Callout } from "@/components/ui/callout";
import { DANGER_SIGN_TEXT } from "@/content/copy/danger";
import { CONDITION_LABEL, CONSISTENCY_LABEL, DRINKING_LABEL, OTHER_SIGN_OPTIONS, SUMMARY_COPY } from "@/content/copy/tracker";
import { ageInMonths, formatAge, formatDateId, formatDateTimeId, todayAsDateOnly } from "@/lib/dates";
import { SUMMARY_DAY_OPTIONS } from "@/lib/tracker/summary";
import { cn } from "@/lib/utils";
import { requireRespondent } from "@/server/guards";
import { getTrackerSummary } from "@/server/queries/tracker";

export const metadata: Metadata = { title: "Ringkasan Catatan Diare" };

const DAY = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const yesNo = (value: boolean | null) => (value === null ? "–" : value ? "Ya" : "Tidak");
const th = "border-b border-outline-variant px-3 py-2 text-left text-label font-semibold whitespace-nowrap";
const td = "border-b border-outline-variant px-3 py-2 align-top tabular-nums";

export default async function TrackerSummaryPage(props: PageProps<"/fitur/pelacak/ringkasan">) {
  const user = await requireRespondent();
  const { hari } = await props.searchParams;
  const summary = await getTrackerSummary(user, hari);
  if (!summary) return null;
  const { child, perDay, entries, episodes } = summary;
  const age = ageInMonths(child.birthDate, todayAsDateOnly(user.timezone));
  const flagged = entries.filter((e) => e.signs.length > 0);

  return (
    <Container>
      <PageHeader title={SUMMARY_COPY.title} description={SUMMARY_COPY.intro} back={{ href: "/fitur/pelacak", label: "Catatan Diare" }} />

      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <nav aria-label="Rentang waktu" className="flex flex-wrap gap-2">
            {SUMMARY_DAY_OPTIONS.map((days) => (
              <Link
                key={days}
                href={`/fitur/pelacak/ringkasan?hari=${days}`}
                aria-current={summary.days === days ? "page" : undefined}
                className={cn(
                  "inline-flex h-11 items-center rounded-full border px-4 text-label font-semibold",
                  summary.days === days ? "border-primary-600 bg-primary-600 text-white" : "border-outline-variant bg-surface hover:bg-surface-container",
                )}
              >
                {days} hari
              </Link>
            ))}
          </nav>
          <PrintButton label={SUMMARY_COPY.print} />
        </div>

        <section aria-labelledby="child-title" className="rounded-xl border border-outline-variant bg-surface p-5">
          <h2 id="child-title" className="mb-3 text-h3 font-bold">
            {child.nickname}
          </h2>
          <dl className="grid gap-3 sm:grid-cols-4">
            <div>
              <dt className="text-caption text-on-surface-variant">Usia</dt>
              <dd className="text-body font-semibold">{formatAge(age)}</dd>
            </div>
            <div>
              <dt className="text-caption text-on-surface-variant">Jenis kelamin</dt>
              <dd className="text-body font-semibold">{child.sex === "FEMALE" ? "Perempuan" : "Laki-laki"}</dd>
            </div>
            <div>
              <dt className="text-caption text-on-surface-variant">Berat badan (dicatat orang tua)</dt>
              <dd className="text-body font-semibold">{child.weightKg ? `${child.weightKg.toLocaleString("id-ID")} kg` : "–"}</dd>
            </div>
            <div>
              <dt className="text-caption text-on-surface-variant">Rentang catatan</dt>
              <dd className="text-body font-semibold">
                {formatDateId(summary.from, user.timezone)} – {formatDateId(summary.to, user.timezone)}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-caption text-on-surface-variant">Dibuat {formatDateTimeId(summary.to, user.timezone)} WIB dari SIGAP DIARE.</p>
        </section>

        <Callout variant="disclaimer">{SUMMARY_COPY.forHealthWorker}</Callout>

        {episodes.length > 0 && (
          <section aria-labelledby="episode-title" className="flex flex-col gap-3">
            <h2 id="episode-title" className="text-h3 font-bold">
              Pemantauan diare
            </h2>
            <ul className="flex flex-col gap-2">
              {episodes.map((episode) => (
                <li key={episode.id} className="rounded-lg border border-outline-variant bg-surface p-4">
                  <p className="text-body font-semibold">
                    Mulai {formatDateId(episode.startedAt, user.timezone)} ·{" "}
                    {episode.endedAt ? `selesai ${formatDateId(episode.endedAt, user.timezone)}` : "masih berlangsung"}
                  </p>
                  {(episode.zincDays || episode.fluidTargetMl || episode.instructionNote) && (
                    <div className="mt-2 text-body">
                      <p className="text-caption font-semibold text-on-surface-variant">Anjuran tenaga kesehatan yang dicatat orang tua:</p>
                      <ul className="ml-5 list-disc">
                        {episode.zincDays && <li>Zinc selama {episode.zincDays} hari</li>}
                        {episode.fluidTargetMl && <li>Target cairan {episode.fluidTargetMl} ml per hari</li>}
                        {episode.instructionNote && <li className="whitespace-pre-line">{episode.instructionNote}</li>}
                      </ul>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="per-day-title" className="flex flex-col gap-3">
          <h2 id="per-day-title" className="text-h3 font-bold">
            Rekap per hari
          </h2>
          {perDay.length === 0 ? (
            <p className="rounded-lg border border-dashed border-outline-variant p-6 text-center text-body text-on-surface-variant">{SUMMARY_COPY.empty}</p>
          ) : (
            <div tabIndex={0} role="region" aria-label="Tabel rekap per hari" className="overflow-x-auto rounded-xl border border-outline-variant bg-surface">
              <table className="w-full border-collapse text-body">
                <thead className="bg-surface-container">
                  <tr>
                    <th scope="col" className={th}>Tanggal</th>
                    <th scope="col" className={th}>BAB (kali)</th>
                    <th scope="col" className={th}>Bentuk tinja</th>
                    <th scope="col" className={th}>Muntah (kali)</th>
                    <th scope="col" className={th}>Oralit (ml)</th>
                    <th scope="col" className={th}>Cairan lain (ml)</th>
                    <th scope="col" className={th}>Zinc</th>
                    <th scope="col" className={th}>Tanda bahaya</th>
                  </tr>
                </thead>
                <tbody>
                  {perDay.map((day) => (
                    <tr key={day.dayKey}>
                      <th scope="row" className={cn(td, "text-left font-semibold whitespace-nowrap")}>
                        {DAY.format(new Date(`${day.dayKey}T00:00:00Z`))}
                      </th>
                      <td className={td}>{day.entryCount ? day.stoolTotal : "–"}</td>
                      <td className={td}>{day.consistencies.map((c) => CONSISTENCY_LABEL[c]).join(", ") || "–"}</td>
                      <td className={td}>{day.vomitTotal ?? SUMMARY_COPY.vomitNotRecorded}</td>
                      <td className={td}>{day.oralitMl || "–"}</td>
                      <td className={td}>{day.otherFluidMl || "–"}</td>
                      <td className={td}>{day.zinc ? "Diberikan" : "–"}</td>
                      <td className={td}>
                        {day.dangerEntries > 0 ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-danger-strong">
                            <TriangleExclamationPoint aria-hidden className="size-4" />
                            Ada ({day.dangerEntries} catatan)
                          </span>
                        ) : (
                          "–"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {flagged.length > 0 && (
          <section aria-labelledby="danger-title" className="flex flex-col gap-3 rounded-xl border border-l-[6px] border-danger-border border-l-danger bg-danger-soft p-5">
            <h2 id="danger-title" className="flex items-center gap-2 text-h3 font-bold text-danger-strong">
              <TriangleExclamationPoint aria-hidden className="size-6" />
              Tanda bahaya yang dicatat
            </h2>
            <ul className="flex flex-col gap-2">
              {flagged.map((entry) => (
                <li key={entry.id} className="text-body">
                  <span className="font-semibold">{formatDateTimeId(entry.recordedAt, user.timezone)} WIB:</span>{" "}
                  {entry.signs.map((sign) => DANGER_SIGN_TEXT[sign].label.toLowerCase()).join(", ")}
                </li>
              ))}
            </ul>
          </section>
        )}

        {entries.length > 0 && (
          <section aria-labelledby="entries-title" className="flex flex-col gap-3 print:break-before-page">
            <h2 id="entries-title" className="text-h3 font-bold">
              Semua catatan ({entries.length})
            </h2>
            <ol className="flex flex-col gap-2">
              {entries.map((entry) => {
                const others = OTHER_SIGN_OPTIONS.filter((option) => entry[option.name]).map((option) => option.label);
                return (
                  <li key={entry.id} className="rounded-lg border border-outline-variant bg-surface p-4 break-inside-avoid">
                    <p className="mb-1 text-body font-semibold">{formatDateTimeId(entry.recordedAt, user.timezone)} WIB</p>
                    <dl className="grid gap-x-4 gap-y-1 text-body sm:grid-cols-2">
                      <div>
                        <dt className="inline text-on-surface-variant">BAB: </dt>
                        <dd className="inline">
                          {entry.stoolCount} kali, {CONSISTENCY_LABEL[entry.consistency].toLowerCase()}
                        </dd>
                      </div>
                      <div>
                        <dt className="inline text-on-surface-variant">Darah di tinja: </dt>
                        <dd className="inline">{yesNo(entry.bloodInStool ?? null)}</dd>
                      </div>
                      <div>
                        <dt className="inline text-on-surface-variant">Muntah: </dt>
                        <dd className="inline">
                          {entry.vomitCount ?? "–"}
                          {entry.vomitCount != null ? " kali" : ""}
                          {entry.persistentVomiting ? ", terus-menerus" : ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="inline text-on-surface-variant">Minum/menyusu: </dt>
                        <dd className="inline">{entry.drinkingAbility ? DRINKING_LABEL[entry.drinkingAbility] : "–"}</dd>
                      </div>
                      <div>
                        <dt className="inline text-on-surface-variant">Keadaan: </dt>
                        <dd className="inline">{entry.generalCondition ? CONDITION_LABEL[entry.generalCondition] : "–"}</dd>
                      </div>
                      <div>
                        <dt className="inline text-on-surface-variant">Tanda lain: </dt>
                        <dd className="inline">{others.length ? others.join(", ") : "–"}</dd>
                      </div>
                    </dl>
                    {entry.notes && <p className="mt-2 text-body whitespace-pre-line text-on-surface-variant">Catatan: {entry.notes}</p>}
                  </li>
                );
              })}
            </ol>
          </section>
        )}
      </div>
    </Container>
  );
}
