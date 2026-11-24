import type { Metadata } from "next";
import { LessonContent } from "@/components/education/lesson-content";
import { Container, PageHeader } from "@/components/layout/page-header";
import { Callout } from "@/components/ui/callout";
import { formatDateId } from "@/lib/dates";
import { getPrivacyPolicy } from "@/server/queries/settings";

export const metadata: Metadata = { title: "Kebijakan Privasi" };

export default async function PrivacyPage() {
  const policy = await getPrivacyPolicy();

  return (
    <Container narrow>
      <PageHeader title="Kebijakan Privasi" description="Ringkasan cara SIGAP DIARE menjaga data Ayah/Bunda dan si kecil." />
      <Callout variant="info" className="mb-8">
        Versi kebijakan: {policy.version}
        {policy.updatedAt && `, berlaku sejak ${formatDateId(policy.updatedAt)}`}.
        {policy.isDefault && " Teks final akan disesuaikan dengan persetujuan etik penelitian."}
      </Callout>
      <LessonContent blocks={policy.blocks} />
    </Container>
  );
}
