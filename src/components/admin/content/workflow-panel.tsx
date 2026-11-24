import type { ContentKind, ContentStatus } from "@prisma/client";
import { ConfirmSubmit } from "@/components/admin/eval/confirm-submit";
import { buttonClass, type ButtonVariant } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { availableActions, type WorkflowAction } from "@/lib/content/workflow";
import { formatDateTimeId } from "@/lib/dates";

const ACTION_BUTTON: Record<WorkflowAction, { label: string; variant: ButtonVariant; confirm?: string }> = {
  submit: { label: "Ajukan untuk Ditinjau", variant: "primary" },
  approve: { label: "Setujui sebagai Peninjau Klinis", variant: "primary" },
  publish: { label: "Terbitkan", variant: "primary" },
  return: { label: "Kembalikan ke Draft", variant: "outlined" },
  unpublish: { label: "Tarik dari Publikasi", variant: "outlined" },
  restore: { label: "Pulihkan ke Draft", variant: "outlined" },
  archive: { label: "Arsipkan", variant: "text", confirm: "Arsipkan konten ini? Konten tidak akan tampil ke responden." },
};

const STATUS_HINT: Record<ContentStatus, string> = {
  DRAFT: "Belum terlihat responden.",
  IN_REVIEW: "Menunggu persetujuan peninjau klinis. Belum terlihat responden.",
  APPROVED: "Sudah disetujui peninjau klinis dan siap diterbitkan.",
  PUBLISHED: "Tampil ke responden.",
  ARCHIVED: "Diarsipkan, tidak tampil ke responden.",
};

type Props = {
  item: { kind: ContentKind; status: ContentStatus; approvedAt: Date | null; publishedAt: Date | null; approverName: string | null };
  actor: { isClinicalReviewer: boolean };
  /** Server action yang menerima field tersembunyi + `op`. */
  action: (formData: FormData) => Promise<void>;
  hidden: Record<string, string>;
  /** Pengganti teks status PUBLISHED (mis. syarat materi juga terbit). */
  publishedHint?: string;
};

/** Status, info persetujuan, dan tombol alur konten (lihat src/lib/content/workflow.ts). */
export function WorkflowPanel({ item, actor, action, hidden, publishedHint }: Props) {
  const actions = availableActions(item, actor);
  const hint = item.status === "PUBLISHED" && publishedHint ? publishedHint : STATUS_HINT[item.status];

  return (
    <section aria-labelledby="status-title" className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface p-5">
      <h2 id="status-title" className="text-h3 font-bold">
        Status & Persetujuan
      </h2>
      <p className="text-body">{hint}</p>
      {item.approvedAt && item.approverName && (
        <p className="text-caption text-on-surface-variant">
          Disetujui oleh {item.approverName} pada {formatDateTimeId(item.approvedAt)} WIB
        </p>
      )}
      {item.publishedAt && item.status === "PUBLISHED" && (
        <p className="text-caption text-on-surface-variant">Diterbitkan {formatDateTimeId(item.publishedAt)} WIB</p>
      )}
      {item.status === "IN_REVIEW" && !actor.isClinicalReviewer && (
        <Callout variant="info">Hanya admin dengan tanda Peninjau Klinis yang dapat menyetujui konten ini.</Callout>
      )}
      <div className="flex flex-wrap gap-2">
        {actions.map((op) => {
          const { label, variant, confirm } = ACTION_BUTTON[op];
          return (
            <form key={op} action={action}>
              {Object.entries(hidden).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
              ))}
              <input type="hidden" name="op" value={op} />
              {confirm ? (
                <ConfirmSubmit message={confirm} className={buttonClass(variant, "sm")}>
                  {label}
                </ConfirmSubmit>
              ) : (
                <button type="submit" className={buttonClass(variant, "sm")}>
                  {label}
                </button>
              )}
            </form>
          );
        })}
      </div>
    </section>
  );
}
