import type { ReactNode } from "react";
import { Illustration, type IllustrationName } from "@/components/illustrations/illustration";
import { LogoMark } from "./logo";

/** Kartu formulir akun. Dengan `illustration`, bagian atas kartu berisi ilustrasi pada latar lembut. */
export function AuthCard({
  title,
  description,
  illustration,
  children,
}: {
  title: string;
  description?: string;
  illustration?: IllustrationName;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-[440px] px-4 py-6 lg:py-16">
      <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface shadow-[0_1px_2px_rgb(15_23_42/0.06)]">
        {illustration && (
          <div className="flex justify-center bg-linear-to-b from-secondary-100 to-primary-50 px-6 pt-4">
            <Illustration name={illustration} decorative priority className="w-full max-w-[240px]" />
          </div>
        )}
        <div className="p-6 sm:p-8">
          <div className="mb-6 flex flex-col items-center gap-3 text-center">
            {!illustration && <LogoMark className="size-14" />}
            <h1 className="text-h2 font-bold">{title}</h1>
            {description && <p className="text-body text-on-surface-variant">{description}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
