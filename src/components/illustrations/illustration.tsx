import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import Image from "next/image";
import type { ComponentType } from "react";
import { cn } from "@/lib/utils";
import {
  ChartScene,
  ChecklistScene,
  ClinicScene,
  ConsultScene,
  FamilyScene,
  FeedingScene,
  GermsScene,
  HandwashScene,
  MeasureScene,
  PhoneScene,
  QuizScene,
  ReadingScene,
  ReminderScene,
  WelcomeScene,
} from "./scenes";

// Slot ilustrasi. Bila public/illustrations/<nama>.(webp|png|jpg|svg) ada, gambar itu yang tampil;
// bila belum, tampil SVG pengganti. Daftar nama & ukuran: public/illustrations/README.md.
const SLOTS = {
  keluarga: { alt: "Ilustrasi bunda menggendong si kecil di rumah", Fallback: FamilyScene },
  edukasi: { alt: "Ilustrasi bunda membacakan buku untuk si kecil", Fallback: ReadingScene },
  fitur: { alt: "Ilustrasi ayah memakai aplikasi di ponsel", Fallback: PhoneScene },
  "tanda-bahaya": { alt: "Ilustrasi bunda membawa si kecil ke Puskesmas", Fallback: ClinicScene },
  catatan: { alt: "Ilustrasi papan catatan kondisi anak", Fallback: ChartScene },
  kuis: { alt: "Ilustrasi lembar kuis", Fallback: QuizScene },
  "tanya-jawab": { alt: "Ilustrasi bunda bertanya kepada bidan", Fallback: ConsultScene },
  "mengenal-diare": { alt: "Ilustrasi kaca pembesar dan kuman", Fallback: GermsScene },
  pencegahan: { alt: "Ilustrasi mencuci tangan dengan sabun", Fallback: HandwashScene },
  penanganan: { alt: "Ilustrasi bunda memberi minum si kecil", Fallback: FeedingScene },
  pengingat: { alt: "Ilustrasi jam weker dan kalender", Fallback: ReminderScene },
  checklist: { alt: "Ilustrasi daftar kebiasaan bersih di rumah", Fallback: ChecklistScene },
  "panduan-takaran": { alt: "Ilustrasi gelas minum dan sendok", Fallback: MeasureScene },
  sambut: { alt: "Ilustrasi bunda melambai sambil memegang ponsel", Fallback: WelcomeScene },
} satisfies Record<string, { alt: string; Fallback: ComponentType<{ className?: string }> }>;

export type IllustrationName = keyof typeof SLOTS;

const EXTENSIONS = ["webp", "png", "jpg", "svg"];
const DIR = path.join(process.cwd(), "public", "illustrations");

function findFile(name: string) {
  return EXTENSIONS.map((ext) => `${name}.${ext}`).find((file) => existsSync(path.join(DIR, file))) ?? null;
}

/** `decorative`: hiasan di samping teks yang sudah menjelaskan isinya, tidak dibacakan pembaca layar. */
export function Illustration({
  name,
  className,
  priority,
  decorative,
}: {
  name: IllustrationName;
  className?: string;
  priority?: boolean;
  decorative?: boolean;
}) {
  const slot = SLOTS[name];
  const file = findFile(name);
  if (file) {
    return (
      <Image
        src={`/illustrations/${file}`}
        alt={decorative ? "" : slot.alt}
        width={800}
        height={600}
        priority={priority}
        unoptimized={file.endsWith(".svg")}
        sizes="(min-width: 1024px) 420px, 60vw"
        className={cn("h-auto w-full drop-shadow-sm", className)}
      />
    );
  }
  const { Fallback } = slot;
  return (
    <div {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": slot.alt })} className={className}>
      <Fallback />
    </div>
  );
}
