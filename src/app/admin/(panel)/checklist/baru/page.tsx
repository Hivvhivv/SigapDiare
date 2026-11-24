import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChecklistItemForm } from "@/components/admin/checklist/checklist-item-form";
import { requireAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "Tambah Item Checklist" };

export default async function NewChecklistItemPage() {
  await requireAdmin();

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link href="/admin/checklist" className="inline-flex w-fit items-center gap-1 text-label font-semibold text-primary-700 hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          Semua item
        </Link>
        <h1 className="text-h1 font-bold">Tambah Item Checklist</h1>
        <p className="text-body text-on-surface-variant">Item baru disimpan sebagai Draft dan belum terlihat responden.</p>
      </div>
      <ChecklistItemForm initial={{ label: "", scope: "PREVENTION", kind: "GENERAL" }} />
    </div>
  );
}
