import { Hourglass } from "lucide-react";
import { Illustration, type IllustrationName } from "@/components/illustrations/illustration";
import { ButtonLink } from "@/components/ui/button";

export function ComingSoon({ title, description, illustration }: { title: string; description?: string; illustration?: IllustrationName }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-outline-variant bg-surface px-6 py-10 text-center">
      {illustration ? <Illustration name={illustration} decorative className="w-44" /> : <Hourglass aria-hidden className="size-12 text-primary-300" />}
      <h2 className="text-h3 font-bold">{title}</h2>
      <p className="max-w-prose text-body text-on-surface-variant">
        {description ?? "Bagian ini sedang kami siapkan dan akan segera bisa dipakai. Terima kasih sudah menunggu!"}
      </p>
      <ButtonLink href="/beranda" variant="tonal" className="mt-2">
        Kembali ke Beranda
      </ButtonLink>
    </div>
  );
}
