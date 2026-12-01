import type { NextRequest } from "next/server";
import { toCsv } from "@/lib/csv";
import { localDateString } from "@/lib/dates";
import { logAudit } from "@/server/audit";
import { requireAdmin } from "@/server/guards";
import { listRespondents } from "@/server/queries/respondents";

const MAX_ROWS = 10_000;

/**
 * Ekspor daftar responden (ADMIN-09), mengikuti pencarian `?q=` di halaman Responden.
 * Berisi nama dan nomor HP (data pribadi) tetapi TIDAK kode akses: kode akses adalah kredensial login dan
 * hanya dilihat/disalin dari halaman admin. Setiap ekspor dicatat di audit log.
 */
export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  const query = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 100);
  const respondents = await listRespondents(query, { take: MAX_ROWS, withAccessCode: false });
  const date = (value: Date | null) => (value ? localDateString(value) : "");

  const rows = [
    ["kode_responden", "nama", "nomor_hp", "tanggal_daftar", "jumlah_anak", "kuis_awal", "kuis_akhir", "aktivitas_terakhir", "status_akun"],
    ...respondents.map((r) => [
      r.respondentCode,
      r.name,
      r.phoneNumber,
      date(r.createdAt),
      r.childCount,
      r.pretest,
      r.posttest,
      date(r.lastActiveAt),
      r.banned ? "nonaktif" : "aktif",
    ]),
  ];

  await logAudit(admin.id, "respondent.export", "respondents", { rows: respondents.length, query: query ? "ya" : "tidak" });
  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sigap-diare_responden_${localDateString(new Date()).replaceAll("-", "")}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
