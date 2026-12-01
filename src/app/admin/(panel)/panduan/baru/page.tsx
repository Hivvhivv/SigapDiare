import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { GuidanceForm } from "@/components/admin/guidance/guidance-form";
import { requireAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "Tambah Panduan Takaran" };

export default async function NewGuidancePage() {
  await requireAdmin();

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link href="/admin/panduan" className="inline-flex w-fit items-center gap-1 text-label font-semibold text-primary-700 hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          Semua panduan
        </Link>
        <h1 className="text-h1 font-bold">Tambah Panduan Takaran</h1>
        <p className="text-body text-on-surface-variant">
          Panduan baru disimpan sebagai Draft. Ajukan untuk ditinjau, lalu terbitkan setelah disetujui peninjau klinis.
        </p>
      </div>
      <GuidanceForm
        initial={{ subject: "ORALIT", minAgeMonths: "", maxAgeMonths: "", dose: "", howTo: "", notes: "", seekCare: "", references: "" }}
      />
    </div>
  );
}
