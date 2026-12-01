import { notFound } from "next/navigation";
import type { NextRequest } from "next/server";
import { toCsv, type CsvValue } from "@/lib/csv";
import { localDateString } from "@/lib/dates";
import { ACTIVITY_COLUMNS } from "@/lib/report/summary";
import { logAudit } from "@/server/audit";
import { requireAdmin } from "@/server/guards";
import { getEvaluationReport, getUsageReport, reportRange } from "@/server/queries/report";

// Ekspor laporan. Hanya kode responden & angka agregat, TANPA nama/nomor HP/kode akses.
export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  const params = request.nextUrl.searchParams;
  const kind = params.get("jenis");
  const stamp = localDateString(new Date()).replaceAll("-", "");
  let rows: CsvValue[][];
  let filename: string;

  if (kind === "evaluasi") {
    const { rows: participants } = await getEvaluationReport();
    rows = [
      [
        "kode_responden",
        "pretest_versi",
        "pretest_selesai",
        "pretest_skor_total",
        "posttest_versi",
        "posttest_selesai",
        "posttest_skor_total",
        "selisih_skor",
        "materi_dibaca",
        "hari_checklist",
        "catatan_diare",
        "akun_dihapus",
      ],
      ...participants.map((p) => [
        p.code,
        p.pretest?.version,
        p.pretest?.submittedAt.toISOString(),
        p.pretest?.totalScore,
        p.posttest?.version,
        p.posttest?.submittedAt.toISOString(),
        p.posttest?.totalScore,
        p.difference,
        p.usage?.lessonsRead,
        p.usage?.checklistDays,
        p.usage?.trackerEntries,
        p.usage ? "tidak" : "ya",
      ]),
    ];
    filename = `sigap-diare_ringkasan-evaluasi_${stamp}.csv`;
  } else if (kind === "aktivitas") {
    const range = await reportRange({ periode: params.get("periode"), dari: params.get("dari"), sampai: params.get("sampai") });
    const usage = await getUsageReport(range);
    rows = [
      ["tanggal", "responden_aktif", ...ACTIVITY_COLUMNS.map((c) => c.csv)],
      ...usage.daily.map((d) => [d.date, d.activeUsers, ...ACTIVITY_COLUMNS.map((c) => d.counts[c.type])]),
    ];
    filename = `sigap-diare_aktivitas_${range.from.replaceAll("-", "")}-${range.to.replaceAll("-", "")}.csv`;
  } else {
    notFound();
  }

  await logAudit(admin.id, "report.export", kind, { rows: rows.length - 1 });
  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
