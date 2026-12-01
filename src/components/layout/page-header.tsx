import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Illustration, type IllustrationName } from "@/components/illustrations/illustration";
import { SceneDecor } from "@/components/illustrations/scene";
import { cn } from "@/lib/utils";

type Tone = "sky" | "warm" | "mint" | "sunny";

const HERO_BG: Record<Tone, string> = {
  sky: "from-secondary-100 via-primary-50 to-surface border-primary-100",
  warm: "from-rose-100 via-danger-soft to-surface border-danger-border",
  mint: "from-emerald-100 via-success-soft to-surface border-success-border",
  sunny: "from-amber-100 via-tertiary-50 to-surface border-tertiary-200",
};

function BackLink({ back }: { back: { href: string; label?: string } }) {
  return (
    <Link
      href={back.href}
      className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/80 py-1 pr-3 pl-2 text-label font-semibold text-primary-700 shadow-sm hover:bg-white print:hidden"
    >
      <ArrowLeft aria-hidden className="size-5" />
      {back.label ?? "Kembali"}
    </Link>
  );
}

/**
 * Judul halaman. Dengan `illustration`, tampil sebagai kartu hero berlatar warna + ilustrasi
 * (gaya mockup); tanpa itu, tampil sebagai judul biasa. `compact`: untuk halaman alat (formulir), di HP
 * gambar kecil di samping judul agar formulir tidak terdorong jauh ke bawah.
 */
export function PageHeader({
  title,
  description,
  back,
  children,
  illustration,
  tone = "sky",
  compact,
}: {
  title: string;
  description?: ReactNode;
  back?: { href: string; label?: string };
  children?: ReactNode;
  illustration?: IllustrationName;
  tone?: Tone;
  compact?: boolean;
}) {
  if (illustration && compact) {
    return (
      <div
        className={cn(
          "relative isolate mb-6 flex flex-col gap-3 overflow-hidden rounded-xl border bg-linear-to-b p-5 pb-10 sm:flex-row sm:items-center sm:gap-6 sm:p-6 sm:pb-14 lg:p-8 lg:pb-16",
          HERO_BG[tone],
        )}
      >
        <SceneDecor tone={tone} />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {back && <BackLink back={back} />}
          <div className="flex items-center gap-3">
            <h1 className="min-w-0 flex-1 text-h2 font-extrabold text-primary-800 lg:text-h1-lg">{title}</h1>
            <Illustration name={illustration} decorative className="w-24 shrink-0 sm:hidden" />
          </div>
          {description && <p className="max-w-prose text-body text-on-surface lg:text-body-lg">{description}</p>}
          {children}
        </div>
        <Illustration name={illustration} priority className="hidden w-48 shrink-0 sm:block lg:w-60" />
      </div>
    );
  }

  if (illustration) {
    return (
      <div className={cn("relative isolate mb-8 flex flex-col gap-3 overflow-hidden rounded-xl border bg-linear-to-b p-5 pb-6 sm:p-6 lg:p-8", HERO_BG[tone])}>
        <SceneDecor tone={tone} />
        {back && <BackLink back={back} />}
        <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-6">
          <div className="flex min-w-0 flex-1 flex-col gap-3 self-stretch sm:self-center sm:pb-10 lg:pb-12">
            <h1 className="text-h1 font-extrabold text-primary-800 lg:text-display-lg">{title}</h1>
            {description && <p className="max-w-prose text-body-lg text-on-surface">{description}</p>}
            {children}
          </div>
          {/* Di HP gambar berdiri di atas bukit, di bawah teks. Halaman tanda bahaya: info lebih dulu, tanpa gambar di HP. */}
          <Illustration
            name={illustration}
            priority
            className={cn("w-52 shrink-0 sm:w-56 lg:w-80", tone === "warm" && "max-sm:hidden")}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mb-8 flex flex-col gap-3">
      {back && <BackLink back={back} />}
      <h1 className="text-h1 font-bold lg:text-h1-lg">{title}</h1>
      {description && <p className="max-w-prose text-body-lg text-on-surface-variant">{description}</p>}
      {children}
    </div>
  );
}

export function Container({ children, narrow }: { children: ReactNode; narrow?: boolean }) {
  return <div className={`mx-auto w-full px-4 py-8 lg:px-8 lg:py-12 ${narrow ? "max-w-[720px]" : "max-w-[1200px]"}`}>{children}</div>;
}
