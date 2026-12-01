import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/forms/admin-login-form";
import { AdminAuthShell } from "@/components/layout/admin-auth-shell";
import { Callout } from "@/components/ui/callout";
import { RESET_COPY } from "@/content/copy/password-reset";
import { isStaff } from "@/lib/auth/roles";
import { getSessionUser } from "@/server/session";

export const metadata: Metadata = { title: "Login Admin" };

export default async function AdminLoginPage(props: PageProps<"/admin/masuk">) {
  const user = await getSessionUser();
  if (isStaff(user?.role)) redirect("/admin");
  const { reset } = await props.searchParams;

  return (
    <AdminAuthShell title="Login Admin" intro="Khusus pengelola dan peneliti SIGAP DIARE.">
      {reset === "1" && (
        <div className="mb-5">
          <Callout variant="success">{RESET_COPY.done}</Callout>
        </div>
      )}
      <AdminLoginForm />
      <Link href="/admin/lupa-password" className="mt-4 inline-block text-label font-semibold text-primary-700 hover:underline">
        {RESET_COPY.forgotLink}
      </Link>
    </AdminAuthShell>
  );
}
