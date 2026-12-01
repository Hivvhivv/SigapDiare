import type { Metadata } from "next";
import Link from "next/link";
import { FEATURE_TONE } from "@/components/home/quick-access";
import { Illustration, type IllustrationName } from "@/components/illustrations/illustration";
import { IconBubble, TONES } from "@/components/ui/icon-bubble";
import { Container, PageHeader } from "@/components/layout/page-header";
import { QUICK_ACCESS } from "@/content/copy/site";
import { requireRespondent } from "@/server/guards";

export const metadata: Metadata = { title: "Fitur & Pemantauan" };

// Fitur yang tampil di halaman ini beserta ilustrasinya.
const FEATURE_ART: Record<string, IllustrationName> = {
  "/fitur/panduan-takaran": "panduan-takaran",
  "/fitur/checklist": "checklist",
  "/fitur/pelacak": "catatan",
  "/fitur/pengingat": "pengingat",
  "/evaluasi": "kuis",
};

export default async function FeaturesPage() {
  await requireRespondent();
  const features = QUICK_ACCESS.filter((item) => Object.hasOwn(FEATURE_ART, item.href));

  return (
    <Container>
      <PageHeader
        title="Fitur & Pemantauan"
        description="Alat bantu sederhana untuk menjaga si kecil tetap sehat setiap hari."
        illustration="fitur"
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(({ href, title, description, Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className={`flex h-full items-center gap-3 rounded-xl border p-5 pr-3 transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgb(15_23_42/0.08)] ${TONES[FEATURE_TONE[href] ?? "blue"].tile}`}
            >
              <span className="flex flex-1 flex-col gap-2">
                <IconBubble Icon={Icon} tone={FEATURE_TONE[href] ?? "blue"} />
                <span className="block text-h3 font-bold">{title}</span>
                <span className="text-body text-on-surface-variant">{description}</span>
              </span>
              <Illustration name={FEATURE_ART[href]} decorative className="w-32 shrink-0 sm:w-36" />
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  );
}
