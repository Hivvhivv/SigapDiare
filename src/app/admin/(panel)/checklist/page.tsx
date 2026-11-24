import { ArrowDown, ArrowUp, Eye, EyeOff, PenLine, Plus, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ContentStatusChip } from "@/components/admin/content/status-chip";
import { ConfirmSubmit } from "@/components/admin/eval/confirm-submit";
import { buttonClass } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Chip } from "@/components/ui/chip";
import { CHECKLIST_SCOPE } from "@/content/copy/checklist";
import { checklistListAction } from "@/server/actions/admin-checklist";
import { requireAdmin } from "@/server/guards";
import { listChecklistForAdmin } from "@/server/queries/checklist";

export const metadata: Metadata = { title: "Checklist Harian" };

const iconButton = "flex size-11 items-center justify-center rounded-full hover:bg-surface-container disabled:opacity-30";

export default async function AdminChecklistPage(props: PageProps<"/admin/checklist">) {
  const admin = await requireAdmin();
  const { groups, inReview } = await listChecklistForAdmin();
  const search = await props.searchParams;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h1 font-bold">Checklist Harian</h1>
          <p className="text-body text-on-surface-variant">
            Item klinis wajib disetujui peninjau klinis sebelum dapat diterbitkan. Item nonaktif disembunyikan dari responden tanpa
            menghapus riwayatnya.
          </p>
        </div>
        <Link href="/admin/checklist/baru" className={buttonClass("primary", "sm")}>
          <Plus aria-hidden className="size-4" />
          Tambah Item
        </Link>
      </div>

      {search.galat === "terpakai" && (
        <Callout variant="danger">
          Item ini sudah pernah dicentang responden sehingga tidak dapat dihapus. Nonaktifkan atau arsipkan item agar tidak tampil lagi.
        </Callout>
      )}
      {inReview > 0 && (
        <Callout variant={admin.isClinicalReviewer ? "warning" : "info"}>
          {inReview} item menunggu tinjauan
          {admin.isClinicalReviewer ? ". Sebagai peninjau klinis, Anda dapat menyetujuinya." : " peninjau klinis."}
        </Callout>
      )}

      {groups.map(([scope, items]) => (
        <section key={scope} aria-labelledby={`scope-${scope}`} className="flex flex-col gap-3">
          <div>
            <h2 id={`scope-${scope}`} className="text-h3 font-bold">
              {CHECKLIST_SCOPE[scope].label}
            </h2>
            <p className="text-caption text-on-surface-variant">{CHECKLIST_SCOPE[scope].description}</p>
          </div>
          {items.length === 0 ? (
            <p className="rounded-lg border border-dashed border-outline-variant p-6 text-center text-body text-on-surface-variant">
              Belum ada item.
            </p>
          ) : (
            <ol className="flex flex-col gap-2">
              {items.map((item, index) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-outline-variant bg-surface p-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap gap-1">
                      <ContentStatusChip status={item.status} kind={item.kind} />
                      {!item.active && <Chip tone="neutral">Nonaktif</Chip>}
                    </div>
                    <p className={item.active ? "text-body font-semibold" : "text-body text-on-surface-variant line-through"}>{item.label}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Link href={`/admin/checklist/${item.id}`} aria-label={`Ubah: ${item.label}`} className={iconButton}>
                      <PenLine aria-hidden className="size-5" />
                    </Link>
                    <form action={checklistListAction}>
                      <input type="hidden" name="itemId" value={item.id} />
                      <input type="hidden" name="op" value="toggle" />
                      <button
                        type="submit"
                        aria-label={`${item.active ? "Nonaktifkan" : "Aktifkan"}: ${item.label}`}
                        title={item.active ? "Nonaktifkan" : "Aktifkan"}
                        className={iconButton}
                      >
                        {item.active ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
                      </button>
                    </form>
                    {(
                      [
                        ["up", ArrowUp, "Naikkan", index === 0],
                        ["down", ArrowDown, "Turunkan", index === items.length - 1],
                      ] as const
                    ).map(([op, Icon, label, disabled]) => (
                      <form key={op} action={checklistListAction}>
                        <input type="hidden" name="itemId" value={item.id} />
                        <input type="hidden" name="op" value={op} />
                        <button type="submit" disabled={disabled} aria-label={`${label}: ${item.label}`} className={iconButton}>
                          <Icon aria-hidden className="size-5" />
                        </button>
                      </form>
                    ))}
                    <form action={checklistListAction}>
                      <input type="hidden" name="itemId" value={item.id} />
                      <input type="hidden" name="op" value="delete" />
                      <ConfirmSubmit
                        message={`Hapus item "${item.label}"?`}
                        aria-label={`Hapus: ${item.label}`}
                        className="flex size-11 items-center justify-center rounded-full text-danger hover:bg-danger-soft"
                      >
                        <Trash2 aria-hidden className="size-5" />
                      </ConfirmSubmit>
                    </form>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      ))}
    </div>
  );
}
