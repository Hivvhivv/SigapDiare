import { ArrowLeft, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContentStatusChip } from "@/components/admin/content/status-chip";
import { WorkflowPanel } from "@/components/admin/content/workflow-panel";
import { ConfirmSubmit } from "@/components/admin/eval/confirm-submit";
import { GuidanceForm } from "@/components/admin/guidance/guidance-form";
import { buttonClass } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { GUIDANCE_SUBJECT_LABEL, type GuidanceSubject } from "@/content/copy/guidance";
import { formatAgeRange } from "@/lib/guidance/rules";
import { deleteGuidanceRule, guidanceWorkflow } from "@/server/actions/admin-guidance";
import { isObjectId, requireAdmin } from "@/server/guards";
import { getGuidanceForAdmin } from "@/server/queries/guidance";

export const metadata: Metadata = { title: "Ubah Panduan Takaran" };

export default async function GuidanceEditorPage(props: PageProps<"/admin/panduan/[id]">) {
  const admin = await requireAdmin();
  const { id } = await props.params;
  if (!isObjectId(id)) notFound();
  const rule = await getGuidanceForAdmin(id);
  if (!rule) notFound();
  const search = await props.searchParams;
  const label = GUIDANCE_SUBJECT_LABEL[rule.subject as GuidanceSubject] ?? rule.subject;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link href="/admin/panduan" className="inline-flex w-fit items-center gap-1 text-label font-semibold text-primary-700 hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          Semua panduan
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-h1 font-bold">
            {label} · usia {formatAgeRange(rule)}
          </h1>
          <ContentStatusChip status={rule.status} />
        </div>
      </div>

      {search.galat === "status" && <Callout variant="danger">Status tidak dapat diubah dengan cara itu. Muat ulang halaman lalu coba lagi.</Callout>}
      {search.galat === "irisan" && (
        <Callout variant="danger">Panduan tidak dapat dipulihkan karena rentang usianya beririsan dengan panduan lain yang belum diarsipkan.</Callout>
      )}
      {!rule.content && (
        <Callout variant="warning">Isi panduan ini tidak lengkap sehingga tidak akan tampil ke responden. Lengkapi lalu simpan ulang.</Callout>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_380px]">
        <GuidanceForm
          ruleId={rule.id}
          approvalWillReset={["IN_REVIEW", "APPROVED", "PUBLISHED"].includes(rule.status)}
          initial={{
            subject: rule.subject,
            minAgeMonths: String(rule.minAgeMonths),
            maxAgeMonths: String(rule.maxAgeMonths),
            dose: rule.content?.dose ?? "",
            howTo: rule.content?.howTo ?? "",
            notes: rule.content?.notes ?? "",
            seekCare: rule.content?.seekCare ?? "",
            references: rule.references.join("\n"),
          }}
        />
        <div className="flex flex-col gap-4">
          <WorkflowPanel item={rule} actor={admin} action={guidanceWorkflow} hidden={{ ruleId: rule.id }} />
          {rule.status !== "PUBLISHED" && (
            <form action={deleteGuidanceRule}>
              <input type="hidden" name="ruleId" value={rule.id} />
              <ConfirmSubmit message={`Hapus panduan ${label} usia ${formatAgeRange(rule)}?`} className={buttonClass("text", "sm")}>
                <Trash2 aria-hidden className="size-4" />
                Hapus panduan
              </ConfirmSubmit>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
