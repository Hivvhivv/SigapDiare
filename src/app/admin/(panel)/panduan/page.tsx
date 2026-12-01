import { PenLine, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ContentStatusChip } from "@/components/admin/content/status-chip";
import { buttonClass } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { GUIDANCE_SUBJECT_LABEL } from "@/content/copy/guidance";
import { formatAgeRange } from "@/lib/guidance/rules";
import { requireAdmin } from "@/server/guards";
import { listGuidanceForAdmin } from "@/server/queries/guidance";

export const metadata: Metadata = { title: "Panduan Takaran" };

export default async function AdminGuidancePage(props: PageProps<"/admin/panduan">) {
  const admin = await requireAdmin();
  const { groups, inReview } = await listGuidanceForAdmin();
  const search = await props.searchParams;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h1 font-bold">Panduan Takaran</h1>
          <p className="text-body text-on-surface-variant">
            Informasi oralit dan zinc per kelompok usia. Isinya ditulis tenaga kesehatan dan wajib disetujui peninjau klinis sebelum
            tampil ke responden. Usia tanpa panduan terbit akan menampilkan anjuran berkonsultasi, bukan nilai bawaan.
          </p>
        </div>
        <Link href="/admin/panduan/baru" className={buttonClass("primary", "sm")}>
          <Plus aria-hidden className="size-4" />
          Tambah Panduan
        </Link>
      </div>

      {search.galat === "terbit" && <Callout variant="danger">Panduan yang sedang terbit tidak dapat dihapus. Tarik dari publikasi dulu.</Callout>}
      {inReview > 0 && (
        <Callout variant={admin.isClinicalReviewer ? "warning" : "info"}>
          {inReview} panduan menunggu tinjauan
          {admin.isClinicalReviewer ? ". Sebagai peninjau klinis, Anda dapat menyetujuinya." : " peninjau klinis."}
        </Callout>
      )}

      {groups.map(([subject, rules]) => (
        <section key={subject} aria-labelledby={`subject-${subject}`} className="flex flex-col gap-3">
          <h2 id={`subject-${subject}`} className="text-h3 font-bold">
            {GUIDANCE_SUBJECT_LABEL[subject]}
          </h2>
          {rules.length === 0 ? (
            <p className="rounded-lg border border-dashed border-outline-variant p-6 text-center text-body text-on-surface-variant">
              Belum ada panduan.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {rules.map((rule) => (
                <li key={rule.id}>
                  <Link
                    href={`/admin/panduan/${rule.id}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-outline-variant bg-surface p-4 hover:bg-surface-container"
                  >
                    <span className="flex flex-col gap-1">
                      <ContentStatusChip status={rule.status} />
                      <span className="text-body font-semibold">Usia {formatAgeRange(rule)}</span>
                    </span>
                    <PenLine aria-hidden className="size-5 shrink-0 text-on-surface-variant" />
                    <span className="sr-only">Ubah</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
