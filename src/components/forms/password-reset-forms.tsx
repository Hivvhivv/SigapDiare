"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { TextField } from "@/components/ui/field";
import { RESET_COPY } from "@/content/copy/password-reset";
import { initialFormState } from "@/lib/form";
import { completeAdminPasswordReset, requestAdminPasswordReset } from "@/server/actions/password-reset";

export function ResetRequestForm() {
  const [state, action, pending] = useActionState(requestAdminPasswordReset, initialFormState);

  if (state.ok) return <Callout variant="success">{state.message}</Callout>;

  return (
    <form action={action} className="flex flex-col gap-5">
      {state.message && <Callout variant="danger">{state.message}</Callout>}
      <TextField
        name="email"
        label="Email admin"
        type="email"
        autoComplete="username"
        defaultValue={state.values?.email}
        errors={state.errors?.email}
        required
      />
      <Button type="submit" variant="inverted" disabled={pending} className="w-full">
        {pending ? "Mengirim…" : RESET_COPY.requestSubmit}
      </Button>
    </form>
  );
}

/** `minLength` dikirim dari server: konstanta aslinya ada di modul yang memakai node:crypto. */
export function NewPasswordForm({ token, minLength }: { token: string; minLength: number }) {
  const [state, action, pending] = useActionState(completeAdminPasswordReset, initialFormState);

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="token" value={token} />
      {state.message && (
        <Callout variant="danger">
          {state.message}{" "}
          <Link href="/admin/lupa-password" className="font-semibold underline">
            Minta tautan baru
          </Link>
        </Callout>
      )}
      <TextField
        name="password"
        label="Password baru"
        type="password"
        autoComplete="new-password"
        minLength={minLength}
        hint={`Minimal ${minLength} karakter.`}
        errors={state.errors?.password}
        required
      />
      <TextField
        name="confirm"
        label="Ulangi password baru"
        type="password"
        autoComplete="new-password"
        errors={state.errors?.confirm}
        required
      />
      <Button type="submit" variant="inverted" disabled={pending} className="w-full">
        {pending ? "Menyimpan…" : RESET_COPY.setSubmit}
      </Button>
    </form>
  );
}
