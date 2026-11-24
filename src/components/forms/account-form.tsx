"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { TextField } from "@/components/ui/field";
import { initialFormState } from "@/lib/form";
import { updateAccount } from "@/server/actions/account";

export function AccountForm({ initial }: { initial: { name: string; phone: string } }) {
  const [state, action, pending] = useActionState(updateAccount, initialFormState);
  const values = { ...initial, ...state.values };

  return (
    <form action={action} className="flex flex-col gap-5">
      {state.message && <Callout variant={state.ok ? "success" : "danger"}>{state.message}</Callout>}
      <TextField
        name="name"
        label="Nama Lengkap"
        autoComplete="name"
        defaultValue={values.name}
        errors={state.errors?.name}
        required
      />
      <TextField
        name="phone"
        label="Nomor HP"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="08xxxxxxxxxx"
        defaultValue={values.phone}
        errors={state.errors?.phone}
        hint="Pakai nomor WhatsApp aktif. Admin memakai nomor ini untuk memastikan identitas bila Ayah/Bunda lupa kode akses."
        required
      />
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending ? "Menyimpan…" : "Simpan Perubahan"}
      </Button>
    </form>
  );
}
