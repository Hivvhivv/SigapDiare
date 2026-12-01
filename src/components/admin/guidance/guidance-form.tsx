"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { FieldShell, TextField, inputClass } from "@/components/ui/field";
import { GUIDANCE_FIELDS, GUIDANCE_SUBJECT_LABEL, GUIDANCE_SUBJECTS } from "@/content/copy/guidance";
import { initialFormState } from "@/lib/form";
import { GUIDANCE_TEXT_MAX, MAX_CHILD_AGE_MONTHS } from "@/lib/guidance/rules";
import { cn } from "@/lib/utils";
import { saveGuidanceRule } from "@/server/actions/admin-guidance";

export type GuidanceFormValues = {
  subject: string;
  minAgeMonths: string;
  maxAgeMonths: string;
  dose: string;
  howTo: string;
  notes: string;
  seekCare: string;
  references: string;
};

export function GuidanceForm({ ruleId, initial, approvalWillReset }: { ruleId?: string; initial: GuidanceFormValues; approvalWillReset?: boolean }) {
  const [state, action, pending] = useActionState(saveGuidanceRule, initialFormState);
  const values = { ...initial, ...state.values } as GuidanceFormValues;
  const errors = state.errors ?? {};

  return (
    <form action={action} className="flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface p-5">
      {ruleId && <input type="hidden" name="ruleId" value={ruleId} />}
      {state.message && <Callout variant={state.ok ? "success" : "danger"}>{state.message}</Callout>}
      {approvalWillReset && (
        <Callout variant="warning">
          Panduan ini sudah masuk tinjauan. Menyimpan perubahan akan mengembalikannya ke Draft: persetujuan lama dibatalkan dan panduan
          tidak tampil ke responden sampai disetujui & diterbitkan ulang.
        </Callout>
      )}
      <FieldShell id="field-subject" label="Jenis" errors={errors.subject}>
        <select id="field-subject" name="subject" defaultValue={values.subject} className={inputClass}>
          {GUIDANCE_SUBJECTS.map((subject) => (
            <option key={subject} value={subject}>
              {GUIDANCE_SUBJECT_LABEL[subject]}
            </option>
          ))}
        </select>
      </FieldShell>
      <div className="grid gap-4 sm:grid-cols-2">
        {(
          [
            ["minAgeMonths", "Usia awal (bulan)"],
            ["maxAgeMonths", "Usia akhir (bulan)"],
          ] as const
        ).map(([name, label]) => (
          <TextField
            key={name}
            name={name}
            label={label}
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_CHILD_AGE_MONTHS}
            step={1}
            required
            defaultValue={values[name]}
            errors={errors[name]}
            hint={name === "minAgeMonths" ? "Termasuk batasnya. Contoh: 6 sampai 59." : undefined}
          />
        ))}
      </div>
      {GUIDANCE_FIELDS.map(({ key, label, hint }) => (
        <FieldShell key={key} id={`field-${key}`} label={label} hint={hint} errors={errors[key]}>
          <textarea
            id={`field-${key}`}
            name={key}
            rows={key === "dose" ? 3 : 5}
            required={key !== "notes"}
            maxLength={GUIDANCE_TEXT_MAX}
            defaultValue={values[key]}
            aria-invalid={errors[key]?.length ? true : undefined}
            aria-describedby={errors[key]?.length ? `field-${key}-error` : `field-${key}-hint`}
            className={cn(inputClass, "h-auto py-3 leading-relaxed")}
          />
        </FieldShell>
      ))}
      <FieldShell
        id="field-references"
        label="Sumber referensi"
        hint="Satu sumber per baris, misalnya judul pedoman, penerbit, dan tahun."
        errors={errors.references}
      >
        <textarea
          id="field-references"
          name="references"
          rows={3}
          required
          defaultValue={values.references}
          aria-invalid={errors.references?.length ? true : undefined}
          aria-describedby={errors.references?.length ? "field-references-error" : "field-references-hint"}
          className={cn(inputClass, "h-auto py-3 leading-relaxed")}
        />
      </FieldShell>
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending ? "Menyimpan…" : ruleId ? "Simpan Perubahan" : "Simpan sebagai Draft"}
      </Button>
    </form>
  );
}
