import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { inputClass } from "@/components/ui/field";
import { ACTIVITY_COLUMNS, MAX_RANGE_DAYS, REPORT_PERIODS } from "@/lib/report/summary";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/guards";
import { getEvaluationReport, getUsageReport, reportRange } from "@/server/queries/report";

export const metadata: Metadata = { title: "Laporan" };

const UTC = "UTC"; // tanggal laporan berupa YYYY-MM-DD (tengah malam UTC)
const shortDate = new Intl.DateTimeFormat("id-ID", { timeZone: UTC, weekday: "short", day: "numeric", month: "short" });
const longDate = new Intl.DateTimeFormat("id-ID", { timeZone: UTC, day: "numeric", month: "long", year: "numeric" });
const submittedDate = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric" });
const asDate = (s: string) => new Date(`${s}T00:00:00.000Z`);
const num = (n: number | null | undefined) => (n == null ? "–" : n.toLocaleString("id-ID"));

const th = "px-3 py-2 text-left text-caption font-semibold text-on-surface-variant whitespace-nowrap";
const td = "px-3 py-2 text-body tabular-nums whitespace-nowrap";

function Score({ result }: { result: { totalScore: number | null; submittedAt: Date } | null }) {
  if (!result) return <span className="text-on-surface-variant">–</span>;
  return (
    <span className="flex flex-col">
      <span className="font-semibold">{result.totalScore ?? "Menunggu penilaian"}</span>
      <span className="text-caption text-on-surface-variant">{submittedDate.format(result.submittedAt)}</span>
    </span>
  );
}

export default async function AdminReportPage(props: PageProps<"/admin/laporan">) {
  await requireAdmin();
  const search = await props.searchParams;
  const range = await reportRange(search);
  const [usage, evaluation] = await Promise.all([getUsageReport(range), getEvaluationReport()]);
  const { summary } = evaluation;
  const rangeQuery = range.period === "kustom" ? `dari=${range.from}&sampai=${range.to}` : `periode=${range.period}`;

  const stats = [
    { label: "Pendaftar baru", value: usage.newRespondents },
    { label: "Responden aktif", value: usage.activeUsers },
    ...ACTIVITY_COLUMNS.map((c) => ({ label: c.label, value: usage.totals[c.type] })),
  ];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-h1 font-bold">Laporan</h1>
        <p className="text-body text-on-surface-variant">
          Hanya angka agregat dan kode responden. Nama, nomor HP, dan kode akses tidak pernah ditampilkan atau diekspor di sini.
        </p>
      </div>

      <section aria-labelledby="usage-title" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="usage-title" className="text-h2 font-bold">
              Statistik Penggunaan
            </h2>
            <p className="text-caption text-on-surface-variant">
              {longDate.format(asDate(range.from))} – {longDate.format(asDate(range.to))} (WIB)
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <nav aria-label="Rentang laporan" className="flex flex-wrap gap-2">
              {REPORT_PERIODS.map((period) => (
                <Link
                  key={period.key}
                  href={period.key === "7" ? "/admin/laporan" : `/admin/laporan?periode=${period.key}`}
                  aria-current={range.period === period.key ? "page" : undefined}
                  className={cn(
                    "inline-flex h-11 items-center rounded-full border px-4 text-label font-semibold",
                    range.period === period.key ? "border-primary-600 bg-primary-600 text-white" : "border-outline-variant bg-surface hover:bg-surface-container",
                  )}
                >
                  {period.label}
                </Link>
              ))}
            </nav>
            <form method="get" className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 text-label font-semibold">
                Dari
                <input type="date" name="dari" defaultValue={range.from} max={range.to} className={cn(inputClass, "w-auto font-normal")} />
              </label>
              <label className="flex flex-col gap-1 text-label font-semibold">
                Sampai
                <input type="date" name="sampai" defaultValue={range.to} className={cn(inputClass, "w-auto font-normal")} />
              </label>
              <button type="submit" className={buttonClass("tonal")}>
                Terapkan tanggal
              </button>
            </form>
          </div>
        </div>
        {range.capped && (
          <Callout variant="info">
            Data lebih lama dari {MAX_RANGE_DAYS} hari tidak ditampilkan. Pilih tanggal manual untuk melihat periode sebelumnya.
          </Callout>
        )}

        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <li key={stat.label} className="rounded-lg bg-surface-container p-4">
              <p className="text-h2 font-bold tabular-nums">{num(stat.value)}</p>
              <p className="text-caption text-on-surface-variant">{stat.label}</p>
            </li>
          ))}
        </ul>
        <p className="text-caption text-on-surface-variant">
          Responden aktif = responden berbeda yang membuka materi, mengisi checklist/catatan, atau mengerjakan kuis dalam rentang ini.
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-h3 font-bold">Aktivitas Harian</h3>
          <a href={`/admin/laporan/ekspor?jenis=aktivitas&${rangeQuery}`} className={buttonClass("outlined", "sm")}>
            <Download aria-hidden className="size-4" />
            Ekspor Aktivitas (CSV)
          </a>
        </div>
        <div tabIndex={0} role="region" aria-label="Tabel aktivitas harian" className="max-h-[28rem] overflow-auto rounded-lg border border-outline-variant bg-surface">
          <table className="w-full border-collapse">
            <thead className="sticky top-0 bg-surface-container">
              <tr>
                <th scope="col" className={th}>
                  Tanggal
                </th>
                <th scope="col" className={th}>
                  Responden aktif
                </th>
                {ACTIVITY_COLUMNS.map((c) => (
                  <th key={c.type} scope="col" className={th}>
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...usage.daily].reverse().map((day) => (
                <tr key={day.date} className="border-t border-outline-variant">
                  <th scope="row" className={cn(td, "text-left font-normal")}>
                    {shortDate.format(asDate(day.date))}
                  </th>
                  <td className={td}>{num(day.activeUsers)}</td>
                  {ACTIVITY_COLUMNS.map((c) => (
                    <td key={c.type} className={td}>
                      {num(day.counts[c.type])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="eval-title" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="eval-title" className="text-h2 font-bold">
              Ringkasan Evaluasi per Kode Responden
            </h2>
            <p className="text-caption text-on-surface-variant">Seluruh waktu. Bila ada beberapa versi instrumen, dipakai versi terbaru yang dikerjakan.</p>
          </div>
          <a href="/admin/laporan/ekspor?jenis=evaluasi" className={buttonClass("outlined", "sm")}>
            <Download aria-hidden className="size-4" />
            Ekspor Ringkasan (CSV)
          </a>
        </div>

        <ul className="grid gap-3 sm:grid-cols-3">
          <li className="rounded-lg bg-surface-container p-4">
            <p className="text-h2 font-bold tabular-nums">{num(summary.pretest.mean)}</p>
            <p className="text-caption text-on-surface-variant">Rata-rata Kuis Awal (n = {summary.pretest.n})</p>
          </li>
          <li className="rounded-lg bg-surface-container p-4">
            <p className="text-h2 font-bold tabular-nums">{num(summary.posttest.mean)}</p>
            <p className="text-caption text-on-surface-variant">Rata-rata Kuis Akhir (n = {summary.posttest.n})</p>
          </li>
          <li className="rounded-lg bg-surface-container p-4">
            <p className="text-h2 font-bold tabular-nums">{num(summary.paired.meanDifference)}</p>
            <p className="text-caption text-on-surface-variant">Rata-rata selisih Akhir − Awal (n berpasangan = {summary.paired.n})</p>
          </li>
        </ul>
        <p className="text-caption text-on-surface-variant">
          Statistik deskriptif saja, bukan uji signifikansi. Lakukan analisis lanjut di SPSS/Excel dari file ekspor.
        </p>
        {summary.pendingGrading > 0 && (
          <Callout variant="warning">
            {summary.pendingGrading} responden masih punya jawaban isian yang belum dinilai, sehingga skor totalnya belum dihitung.
          </Callout>
        )}

        {evaluation.rows.length === 0 ? (
          <p className="rounded-lg border border-dashed border-outline-variant p-8 text-center text-body text-on-surface-variant">Belum ada responden.</p>
        ) : (
          <div tabIndex={0} role="region" aria-label="Tabel ringkasan evaluasi per kode responden" className="max-h-[36rem] overflow-auto rounded-lg border border-outline-variant bg-surface">
            <table className="w-full border-collapse">
              <thead className="sticky top-0 bg-surface-container">
                <tr>
                  {["Kode", "Kuis Awal", "Kuis Akhir", "Selisih", "Materi dibaca", "Hari checklist", "Catatan diare"].map((label) => (
                    <th key={label} scope="col" className={th}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {evaluation.rows.map((row) => (
                  <tr key={row.code} className="border-t border-outline-variant align-top">
                    <th scope="row" className={cn(td, "text-left font-semibold")}>
                      {row.code}
                      {!row.usage && <span className="block text-caption font-normal text-on-surface-variant">akun dihapus</span>}
                    </th>
                    <td className={td}>
                      <Score result={row.pretest} />
                    </td>
                    <td className={td}>
                      <Score result={row.posttest} />
                    </td>
                    <td className={td}>{row.difference == null ? "–" : row.difference > 0 ? `+${row.difference}` : row.difference}</td>
                    <td className={td}>{num(row.usage?.lessonsRead)}</td>
                    <td className={td}>{num(row.usage?.checklistDays)}</td>
                    <td className={td}>{num(row.usage?.trackerEntries)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
