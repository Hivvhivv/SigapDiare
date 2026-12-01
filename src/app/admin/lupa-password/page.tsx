import type { Metadata } from "next";
import { ResetRequestForm } from "@/components/forms/password-reset-forms";
import { AdminAuthShell } from "@/components/layout/admin-auth-shell";
import { RESET_COPY } from "@/content/copy/password-reset";

export const metadata: Metadata = { title: "Lupa Password Admin", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AdminAuthShell title={RESET_COPY.requestTitle} intro={RESET_COPY.requestIntro} back={{ href: "/admin/masuk", label: RESET_COPY.backToLogin }}>
      <ResetRequestForm />
    </AdminAuthShell>
  );
}
