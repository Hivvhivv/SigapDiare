import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={cn("size-10", className)}>
      <rect width="40" height="40" rx="12" fill="#2563eb" />
      <path d="M20 8c-4.6 6-8 10.4-8 14.6A8 8 0 0 0 28 22.6C28 18.4 24.6 14 20 8Z" fill="#fff" />
      <path d="M18.6 19.5h2.8v2.6H24v2.8h-2.6v2.6h-2.8v-2.6H16v-2.8h2.6z" fill="#0ea5e9" />
    </svg>
  );
}

/**
 * Logo + nama. Nama selalu satu baris. `tagline`: "sm" tampil mulai layar kecil (header tamu), "xl" hanya
 * di layar lebar (header responden, karena berbagi tempat dengan menu), false tidak tampil.
 * `compact`: header responden; di layar < 360 px hanya ikon yang tampil (nama tetap dibacakan lewat aria-label).
 */
export function Logo({ href = "/", tagline = "sm", compact }: { href?: string; tagline?: "sm" | "xl" | false; compact?: boolean }) {
  return (
    <Link href={href} className="flex shrink-0 items-center gap-2 rounded-md whitespace-nowrap sm:gap-2.5" aria-label="SIGAP DIARE, ke halaman utama">
      <LogoMark className="size-9 sm:size-10" />
      <span className={cn("flex flex-col leading-tight", compact && "max-[359px]:hidden")}>
        <span className="text-[0.9375rem] font-extrabold tracking-tight text-primary-700 min-[400px]:text-[1.0625rem]">SIGAP DIARE</span>
        {tagline && (
          <span className={cn("hidden text-[0.75rem] text-on-surface-variant", tagline === "sm" ? "sm:block" : "xl:block")}>
            Sahabat Ayah Bunda
          </span>
        )}
      </span>
    </Link>
  );
}
