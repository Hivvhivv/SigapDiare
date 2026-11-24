import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonForm } from "@/components/admin/content/lesson-form";
import { ContentStatusChip } from "@/components/admin/content/status-chip";
import { WorkflowPanel } from "@/components/admin/content/workflow-panel";
import { LessonContent } from "@/components/education/lesson-content";
import { Callout } from "@/components/ui/callout";
import { lessonBodyToText } from "@/lib/content/lesson-body";
import { lessonWorkflow } from "@/server/actions/admin-content";
import { isObjectId, requireAdmin } from "@/server/guards";
import { DANGER_TOPIC_SLUG, getLessonForAdmin } from "@/server/queries/content";

export const metadata: Metadata = { title: "Ubah Submateri" };

export default async function LessonEditorPage(props: PageProps<"/admin/edukasi/[topicId]/[lessonId]">) {
  const admin = await requireAdmin();
  const { topicId, lessonId } = await props.params;
  if (!isObjectId(topicId) || !isObjectId(lessonId)) notFound();
  const lesson = await getLessonForAdmin(topicId, lessonId);
  if (!lesson || lesson.topic.slug === DANGER_TOPIC_SLUG) notFound();
  const search = await props.searchParams;

  const approvalWillReset = lesson.kind === "CLINICAL" && ["IN_REVIEW", "APPROVED", "PUBLISHED"].includes(lesson.status);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href={`/admin/edukasi/${lesson.topicId}`}
          className="inline-flex w-fit items-center gap-1 text-label font-semibold text-primary-700 hover:underline"
        >
          <ArrowLeft aria-hidden className="size-4" />
          {lesson.topic.title}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-h1 font-bold">{lesson.title}</h1>
          <ContentStatusChip status={lesson.status} kind={lesson.kind} />
        </div>
        <p className="text-body text-on-surface-variant">Alamat untuk responden: /edukasi/{lesson.topic.slug}/{lesson.slug}</p>
      </div>

      {search.galat === "status" && <Callout variant="danger">Status tidak dapat diubah dengan cara itu. Muat ulang halaman lalu coba lagi.</Callout>}

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_380px]">
        <LessonForm
          topicId={lesson.topicId}
          lessonId={lesson.id}
          approvalWillReset={approvalWillReset}
          initial={{
            title: lesson.title,
            body: lessonBodyToText(lesson.blocks),
            references: lesson.references.join("\n"),
            kind: lesson.kind,
          }}
        />

        <aside className="flex flex-col gap-6">
          <WorkflowPanel
            item={lesson}
            actor={admin}
            action={lessonWorkflow}
            hidden={{ topicId: lesson.topicId, lessonId: lesson.id }}
            publishedHint="Tampil ke responden (bila materinya juga terbit)."
          />

          <section aria-labelledby="preview-title" className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface p-5">
            <h2 id="preview-title" className="text-h3 font-bold">
              Pratinjau (versi tersimpan)
            </h2>
            <LessonContent blocks={lesson.blocks} />
            {lesson.references.length > 0 && (
              <div className="border-t border-outline-variant pt-3">
                <p className="text-label font-semibold">Referensi</p>
                <ul className="list-disc pl-5 text-caption text-on-surface-variant">
                  {lesson.references.map((ref) => (
                    <li key={ref}>{ref}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
