import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Illustration, type IllustrationName } from "./illustration";

/** Keadaan kosong: ilustrasi kecil + teks (+ ajakan opsional) agar halaman tidak terasa sepi. */
export function EmptyState({
  illustration,
  title,
  children,
  action,
  className,
}: {
  illustration: IllustrationName;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-2 rounded-xl border border-dashed border-outline-variant bg-surface px-6 py-6 text-center", className)}>
      <Illustration name={illustration} decorative className="w-40" />
      {title && <p className="text-h3 font-bold">{title}</p>}
      <p className="max-w-prose text-body text-on-surface-variant">{children}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
