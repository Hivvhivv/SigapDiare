import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContentStatusChip } from "@/components/admin/content/status-chip";
import { WorkflowPanel } from "@/components/admin/content/workflow-panel";
import { FaqForm } from "@/components/admin/faq/faq-form";
import { Callout } from "@/components/ui/callout";
import { faqWorkflow } from "@/server/actions/admin-faq";
import { isObjectId, requireAdmin } from "@/server/guards";
import { getFaqForAdmin } from "@/server/queries/faq";

export const metadata: Metadata = { title: "Ubah Pertanyaan" };

export default async function FaqEditorPage(props: PageProps<"/admin/faq/[id]">) {
  const admin = await requireAdmin();
  const { id } = await props.params;
  if (!isObjectId(id)) notFound();
  const item = await getFaqForAdmin(id);
  if (!item) notFound();
  const search = await props.searchParams;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link href="/admin/faq" className="inline-flex w-fit items-center gap-1 text-label font-semibold text-primary-700 hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          Semua pertanyaan
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-h1 font-bold">Ubah Pertanyaan</h1>
          <ContentStatusChip status={item.status} kind={item.kind} />
        </div>
        <p className="text-body text-on-surface-variant">{item.category}</p>
      </div>

      {search.galat === "status" && <Callout variant="danger">Status tidak dapat diubah dengan cara itu. Muat ulang halaman lalu coba lagi.</Callout>}

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_380px]">
        <FaqForm
          faqId={item.id}
          approvalWillReset={item.kind === "CLINICAL" && ["IN_REVIEW", "APPROVED", "PUBLISHED"].includes(item.status)}
          initial={{ category: item.category, question: item.question, answer: item.answer, kind: item.kind }}
        />
        <WorkflowPanel item={item} actor={admin} action={faqWorkflow} hidden={{ faqId: item.id }} />
      </div>
    </div>
  );
}
