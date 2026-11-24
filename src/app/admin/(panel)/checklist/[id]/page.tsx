import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChecklistItemForm } from "@/components/admin/checklist/checklist-item-form";
import { ContentStatusChip } from "@/components/admin/content/status-chip";
import { WorkflowPanel } from "@/components/admin/content/workflow-panel";
import { Callout } from "@/components/ui/callout";
import { CHECKLIST_SCOPE } from "@/content/copy/checklist";
import { checklistWorkflow } from "@/server/actions/admin-checklist";
import { isObjectId, requireAdmin } from "@/server/guards";
import { getChecklistItemForAdmin } from "@/server/queries/checklist";

export const metadata: Metadata = { title: "Ubah Item Checklist" };

export default async function ChecklistItemEditorPage(props: PageProps<"/admin/checklist/[id]">) {
  const admin = await requireAdmin();
  const { id } = await props.params;
  if (!isObjectId(id)) notFound();
  const item = await getChecklistItemForAdmin(id);
  if (!item) notFound();
  const search = await props.searchParams;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link href="/admin/checklist" className="inline-flex w-fit items-center gap-1 text-label font-semibold text-primary-700 hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          Semua item
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-h1 font-bold">Ubah Item Checklist</h1>
          <ContentStatusChip status={item.status} kind={item.kind} />
        </div>
        <p className="text-body text-on-surface-variant">
          {CHECKLIST_SCOPE[item.scope].label}
          {item.active ? "" : " · Nonaktif"}
          {item.usedDays > 0 ? ` · sudah dicentang pada ${item.usedDays} hari pengisian` : ""}
        </p>
      </div>

      {search.galat === "status" && <Callout variant="danger">Status tidak dapat diubah dengan cara itu. Muat ulang halaman lalu coba lagi.</Callout>}

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_380px]">
        <ChecklistItemForm
          itemId={item.id}
          approvalWillReset={item.kind === "CLINICAL" && ["IN_REVIEW", "APPROVED", "PUBLISHED"].includes(item.status)}
          initial={{ label: item.label, scope: item.scope, kind: item.kind }}
        />
        <WorkflowPanel
          item={item}
          actor={admin}
          action={checklistWorkflow}
          hidden={{ itemId: item.id }}
          publishedHint={item.active ? undefined : "Terbit, tetapi item sedang nonaktif sehingga belum tampil ke responden."}
        />
      </div>
    </div>
  );
}
