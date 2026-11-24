import { ArrowDown, ArrowUp, PenLine, Plus, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ContentStatusChip } from "@/components/admin/content/status-chip";
import { ConfirmSubmit } from "@/components/admin/eval/confirm-submit";
import { buttonClass } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { faqListAction } from "@/server/actions/admin-faq";
import { requireAdmin } from "@/server/guards";
import { listFaqForAdmin } from "@/server/queries/faq";

export const metadata: Metadata = { title: "Tanya Jawab" };

const iconButton = "flex size-11 items-center justify-center rounded-full hover:bg-surface-container disabled:opacity-30";

export default async function AdminFaqPage() {
  const admin = await requireAdmin();
  const { groups, inReview } = await listFaqForAdmin();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h1 font-bold">Tanya Jawab (FAQ)</h1>
          <p className="text-body text-on-surface-variant">
            Jawaban klinis wajib disetujui peninjau klinis sebelum dapat diterbitkan. Urutan diatur per kategori.
          </p>
        </div>
        <Link href="/admin/faq/baru" className={buttonClass("primary", "sm")}>
          <Plus aria-hidden className="size-4" />
          Tambah Pertanyaan
        </Link>
      </div>

      {inReview > 0 && (
        <Callout variant={admin.isClinicalReviewer ? "warning" : "info"}>
          {inReview} jawaban menunggu tinjauan
          {admin.isClinicalReviewer ? ". Sebagai peninjau klinis, Anda dapat menyetujuinya." : " peninjau klinis."}
        </Callout>
      )}

      {groups.length === 0 && (
        <p className="rounded-lg border border-dashed border-outline-variant p-8 text-center text-body text-on-surface-variant">
          Belum ada pertanyaan.
        </p>
      )}

      {groups.map(([category, items]) => (
        <section key={category} aria-labelledby={`cat-${category}`} className="flex flex-col gap-3">
          <h2 id={`cat-${category}`} className="text-h3 font-bold">
            {category}
          </h2>
          <ol className="flex flex-col gap-2">
            {items.map((item, index) => (
              <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-outline-variant bg-surface p-4">
                <div className="min-w-0 flex-1">
                  <div className="mb-1">
                    <ContentStatusChip status={item.status} kind={item.kind} />
                  </div>
                  <p className="text-body font-semibold">{item.question}</p>
                  <p className="line-clamp-2 text-caption text-on-surface-variant">{item.answer}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Link href={`/admin/faq/${item.id}`} aria-label={`Ubah: ${item.question}`} className={iconButton}>
                    <PenLine aria-hidden className="size-5" />
                  </Link>
                  {(
                    [
                      ["up", ArrowUp, "Naikkan", index === 0],
                      ["down", ArrowDown, "Turunkan", index === items.length - 1],
                    ] as const
                  ).map(([op, Icon, label, disabled]) => (
                    <form key={op} action={faqListAction}>
                      <input type="hidden" name="faqId" value={item.id} />
                      <input type="hidden" name="op" value={op} />
                      <button type="submit" disabled={disabled} aria-label={`${label}: ${item.question}`} className={iconButton}>
                        <Icon aria-hidden className="size-5" />
                      </button>
                    </form>
                  ))}
                  <form action={faqListAction}>
                    <input type="hidden" name="faqId" value={item.id} />
                    <input type="hidden" name="op" value="delete" />
                    <ConfirmSubmit
                      message={`Hapus pertanyaan "${item.question}"?`}
                      aria-label={`Hapus: ${item.question}`}
                      className="flex size-11 items-center justify-center rounded-full text-danger hover:bg-danger-soft"
                    >
                      <Trash2 aria-hidden className="size-5" />
                    </ConfirmSubmit>
                  </form>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
