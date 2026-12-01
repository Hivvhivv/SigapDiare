import type { Metadata } from "next";
import Link from "next/link";
import { NewPasswordForm } from "@/components/forms/password-reset-forms";
import { AdminAuthShell } from "@/components/layout/admin-auth-shell";
import { Callout } from "@/components/ui/callout";
import { RESET_COPY } from "@/content/copy/password-reset";
import { MIN_ADMIN_PASSWORD_LENGTH } from "@/lib/auth/password";
import { findValidReset } from "@/server/services/password-reset";

export const metadata: Metadata = { title: "Atur Password Baru", robots: { index: false } };

export default async function SetNewPasswordPage(props: PageProps<"/admin/lupa-password/atur">) {
  const { token } = await props.searchParams;
  const reset = await findValidReset(token);

  return (
    <AdminAuthShell title={RESET_COPY.setTitle} intro={RESET_COPY.setIntro} back={{ href: "/admin/masuk", label: RESET_COPY.backToLogin }}>
      {reset && typeof token === "string" ? (
        <NewPasswordForm token={token} minLength={MIN_ADMIN_PASSWORD_LENGTH} />
      ) : (
        <Callout variant="danger">
          {RESET_COPY.invalidLink}{" "}
          <Link href="/admin/lupa-password" className="font-semibold underline">
            Minta tautan baru
          </Link>
        </Callout>
      )}
    </AdminAuthShell>
  );
}
