import { cn } from "@/lib/utils";

const HILLS = {
  sky: ["#bbf7d0", "#86efac"],
  mint: ["#bbf7d0", "#6ee7b7"],
  warm: ["#fecdd3", "#fda4af"],
  sunny: ["#fde68a", "#fcd34d"],
} as const;

/**
 * Dekorasi latar ramah anak: awan, kilau, dan bukit. Taruh sebagai anak pertama elemen
 * `relative isolate overflow-hidden`; otomatis di belakang konten. Setiap hiasan berukuran tetap dan
 * menempel di tepi, jadi tidak membesar atau menimpa teks di layar sempit.
 */
export function SceneDecor({ tone = "sky", className }: { tone?: keyof typeof HILLS; className?: string }) {
  const [back, front] = HILLS[tone];
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10", className)}>
      <svg viewBox="0 0 160 60" className="absolute top-3 -right-4 w-28 lg:top-5 lg:right-6 lg:w-40">
        <ellipse cx="62" cy="40" rx="56" ry="15" fill="#ffffff" opacity="0.9" />
        <ellipse cx="94" cy="28" rx="36" ry="20" fill="#ffffff" opacity="0.9" />
      </svg>
      <svg viewBox="0 0 120 40" className="absolute top-16 -left-8 w-24 opacity-60 lg:top-8 lg:w-32">
        <ellipse cx="54" cy="26" rx="50" ry="11" fill="#ffffff" />
        <ellipse cx="74" cy="18" rx="28" ry="14" fill="#ffffff" />
      </svg>
      <svg viewBox="-12 -12 24 24" className="absolute top-24 right-24 hidden size-6 lg:block">
        <path d="M0 -12 C1.5 -4 4 -1.5 12 0 C4 1.5 1.5 4 0 12 C-1.5 4 -4 1.5 -12 0 C-4 -1.5 -1.5 -4 0 -12 Z" fill="#fbbf24" />
      </svg>
      <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-14 w-full sm:h-20 lg:h-24">
        <path d="M0 50 C180 -6 360 22 520 40 C700 62 880 -6 1200 22 L1200 120 L0 120 Z" fill={back} opacity="0.7" />
        <path d="M0 82 C220 44 420 72 640 82 C860 94 1000 52 1200 66 L1200 120 L0 120 Z" fill={front} opacity="0.6" />
      </svg>
    </div>
  );
}
