import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FaqForm } from "@/components/admin/faq/faq-form";
import { FAQ_CATEGORIES } from "@/content/copy/faq";
import { requireAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "Tambah Pertanyaan" };

export default async function NewFaqPage() {
  await requireAdmin();

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link href="/admin/faq" className="inline-flex w-fit items-center gap-1 text-label font-semibold text-primary-700 hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          Semua pertanyaan
        </Link>
        <h1 className="text-h1 font-bold">Tambah Pertanyaan</h1>
        <p className="text-body text-on-surface-variant">Pertanyaan baru disimpan sebagai Draft dan belum terlihat responden.</p>
      </div>
      <FaqForm initial={{ category: FAQ_CATEGORIES[0], question: "", answer: "", kind: "GENERAL" }} />
    </div>
  );
}
