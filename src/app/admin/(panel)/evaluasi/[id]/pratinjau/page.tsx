import { ArrowLeft, Eye } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { QuizRunner } from "@/components/eval/quiz-runner";
import { Callout } from "@/components/ui/callout";
import { EVAL_DEFAULT_INTRO } from "@/content/copy/eval";
import { PHASE_FRIENDLY_LABEL } from "@/lib/eval/window";
import { isObjectId, requireAdmin } from "@/server/guards";
import { getInstrumentPreview } from "@/server/queries/eval";

export const metadata: Metadata = { title: "Pratinjau Evaluasi" };

/** Pratinjau sebagai responden (ADMIN-08): komponen kuis yang sama, tanpa menyimpan jawaban. */
export default async function EvalPreviewPage(props: PageProps<"/admin/evaluasi/[id]/pratinjau">) {
  await requireAdmin();
  const { id } = await props.params;
  if (!isObjectId(id)) notFound();
  const instrument = await getInstrumentPreview(id);
  if (!instrument) notFound();

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link href={`/admin/evaluasi/${instrument.id}`} className="inline-flex w-fit items-center gap-1 text-label font-semibold text-primary-700 hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          Kembali ke penyusunan soal
        </Link>
        <h1 className="text-h1 font-bold">{PHASE_FRIENDLY_LABEL[instrument.phase]}</h1>
        <p className="text-body text-on-surface-variant">{instrument.intro ?? EVAL_DEFAULT_INTRO[instrument.phase]}</p>
      </div>
      <Callout variant="info">
        <span className="inline-flex items-center gap-2 font-semibold">
          <Eye aria-hidden className="size-5" />
          Pratinjau sebagai responden
        </span>{" "}
        Tampilan sama dengan yang dilihat responden. Jawaban di sini tidak disimpan dan tidak dikirim.
      </Callout>
      {instrument.questions.length === 0 ? (
        <p className="rounded-lg border border-dashed border-outline-variant p-8 text-center text-body text-on-surface-variant">Belum ada soal.</p>
      ) : (
        <QuizRunner attemptId="" questions={instrument.questions} initialAnswers={{}} preview />
      )}
    </div>
  );
}
