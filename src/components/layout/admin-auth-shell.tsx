import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/layout/logo";

/** Kerangka halaman publik admin: login, lupa password, atur password baru. */
export function AdminAuthShell({
  title,
  intro,
  back = { href: "/", label: "Kembali ke website" },
  children,
}: {
  title: string;
  intro: string;
  back?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="bg-neutral-800 text-white">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center gap-3 px-4 lg:px-8">
          <LogoMark className="size-8" />
          <span className="font-bold">SIGAP DIARE · Admin</span>
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 py-12">
        <div className="w-full max-w-[400px] rounded-xl border border-outline-variant bg-surface p-6 sm:p-8">
          <h1 className="mb-1 text-h2 font-bold">{title}</h1>
          <p className="mb-6 text-body text-on-surface-variant">{intro}</p>
          {children}
          <Link href={back.href} className="mt-6 inline-flex items-center gap-1.5 text-caption text-on-surface-variant hover:underline">
            <ArrowLeft aria-hidden className="size-4" />
            {back.label}
          </Link>
        </div>
      </main>
    </div>
  );
}
