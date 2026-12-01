"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MAIN_NAV, PUBLIC_NAV } from "@/content/copy/site";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DesktopNavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu utama" className="hidden items-center gap-1 lg:flex">
      {/* 1024–1279 px: label pendek agar menu muat satu baris; label lengkap mulai xl. */}
      {MAIN_NAV.map(({ href, label, shortLabel }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full px-3 py-2 text-[0.9375rem] font-semibold whitespace-nowrap transition-colors xl:px-4",
              active ? "bg-primary-600 text-white" : "text-on-surface-variant hover:bg-surface-container",
            )}
          >
            <span className="xl:hidden">{shortLabel}</span>
            <span className="hidden xl:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Tab bar bawah di HP, menempel di tepi layar seperti aplikasi. Sebelum login berisi halaman publik
 * (Tanda Bahaya tetap satu ketukan); setelah login berisi menu utama responden.
 */
export function BottomNav({ variant }: { variant: "respondent" | "public" }) {
  const pathname = usePathname();
  const items = variant === "respondent" ? MAIN_NAV : PUBLIC_NAV;
  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_8px_rgb(15_23_42/0.06)] lg:hidden print:hidden"
    >
      <ul className="mx-auto flex max-w-[640px]">
        {items.map(({ href, shortLabel, Icon, danger }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className="flex min-h-16 flex-col items-center justify-center gap-1 py-1.5"
              >
                <span
                  className={cn(
                    "flex h-8 w-14 items-center justify-center rounded-full transition-colors",
                    danger ? (active ? "bg-danger text-white" : "text-danger") : active ? "bg-primary-100 text-primary-700" : "text-on-surface-variant",
                  )}
                >
                  <Icon aria-hidden className="size-6" />
                </span>
                <span
                  className={cn(
                    "text-[0.8125rem] font-semibold",
                    danger ? "text-danger-strong" : active ? "text-primary-700" : "text-on-surface-variant",
                  )}
                >
                  {shortLabel}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
