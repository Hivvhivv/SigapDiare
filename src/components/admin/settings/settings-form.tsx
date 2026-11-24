"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { FieldShell, TextField, inputClass } from "@/components/ui/field";
import { initialFormState } from "@/lib/form";
import { PRIVACY_BODY_MAX, SUPPORT_CONTACT_MAX } from "@/lib/validation/settings";
import { cn } from "@/lib/utils";
import { saveSiteSettings } from "@/server/actions/admin-settings";

export type SettingsFormValues = { whatsapp: string; supportContact: string; privacyVersion: string; privacyBody: string };

export function SettingsForm({ initial }: { initial: SettingsFormValues }) {
  const [state, action, pending] = useActionState(saveSiteSettings, initialFormState);
  const values = { ...initial, ...state.values };

  return (
    <form action={action} className="flex flex-col gap-6">
      {state.message && <Callout variant={state.ok ? "success" : "danger"}>{state.message}</Callout>}

      <section aria-labelledby="contact-title" className="flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface p-5">
        <h2 id="contact-title" className="text-h3 font-bold">
          Kontak Bantuan
        </h2>
        <TextField
          name="whatsapp"
          label="Nomor WhatsApp admin"
          type="tel"
          inputMode="tel"
          optional
          defaultValue={values.whatsapp}
          errors={state.errors?.whatsapp}
          placeholder="Contoh: 0812-3456-7890"
          hint="Tujuan tombol Hubungi Admin di halaman Lupa Kode, Beranda, dan Tanya Jawab. Kosongkan untuk menyembunyikan tombol."
        />
        <FieldShell
          id="field-supportContact"
          label="Keterangan kontak"
          optional
          hint={`Tampil di halaman Lupa Kode dan Tanya Jawab (maks. ${SUPPORT_CONTACT_MAX} karakter). Contoh: Tim Peneliti SIGAP DIARE, Senin–Jumat pukul 08.00–16.00 WIB.`}
          errors={state.errors?.supportContact}
        >
          <textarea
            id="field-supportContact"
            name="supportContact"
            rows={2}
            maxLength={SUPPORT_CONTACT_MAX}
            defaultValue={values.supportContact}
            aria-describedby={state.errors?.supportContact?.length ? "field-supportContact-error" : "field-supportContact-hint"}
            className={cn(inputClass, "h-auto py-3")}
          />
        </FieldShell>
      </section>

      <section aria-labelledby="privacy-title" className="flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface p-5">
        <h2 id="privacy-title" className="text-h3 font-bold">
          Kebijakan Privasi
        </h2>
        <Callout variant="info">
          Versi ini dicatat sebagai persetujuan setiap responden yang mendaftar. Bila isinya diubah, nomor versinya juga wajib diganti.
          Pastikan teks sudah sesuai persetujuan etik penelitian.
        </Callout>
        <TextField
          name="privacyVersion"
          label="Versi kebijakan"
          defaultValue={values.privacyVersion}
          errors={state.errors?.privacyVersion}
          required
          maxLength={20}
          placeholder="Contoh: 2026-12"
          hint="Disarankan memakai tahun-bulan berlaku, misalnya 2026-12."
        />
        <FieldShell
          id="field-privacyBody"
          label="Isi kebijakan"
          hint="Format sama dengan materi edukasi: ## subjudul, - butir, 1. langkah, > penting. Pisahkan paragraf dengan baris kosong."
          errors={state.errors?.privacyBody}
        >
          <textarea
            id="field-privacyBody"
            name="privacyBody"
            rows={16}
            required
            maxLength={PRIVACY_BODY_MAX}
            defaultValue={values.privacyBody}
            aria-invalid={state.errors?.privacyBody?.length ? true : undefined}
            aria-describedby={state.errors?.privacyBody?.length ? "field-privacyBody-error" : "field-privacyBody-hint"}
            className={cn(inputClass, "h-auto py-3 leading-relaxed")}
          />
        </FieldShell>
      </section>

      <Button type="submit" disabled={pending} className="w-full sm:w-fit">
        {pending ? "Menyimpan…" : "Simpan Pengaturan"}
      </Button>
    </form>
  );
}
