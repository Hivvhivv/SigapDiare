"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { FieldError, FieldShell, TextField, inputClass } from "@/components/ui/field";
import { REMINDER_MEDICINE_NOTE, REMINDER_REPEAT_LABEL } from "@/content/copy/reminder";
import { initialFormState } from "@/lib/form";
import { cn } from "@/lib/utils";
import { REMINDER_DESCRIPTION_MAX, REMINDER_TITLE_MAX } from "@/lib/validation/reminder";
import { saveReminder } from "@/server/actions/reminder";

export type ReminderFormValues = { title: string; description: string; date: string; time: string; repeat: "ONCE" | "DAILY" };

export function ReminderForm({ reminderId, initial }: { reminderId?: string; initial: ReminderFormValues }) {
  const [state, action, pending] = useActionState(saveReminder, initialFormState);
  const values = { ...initial, ...state.values } as ReminderFormValues;
  const errors = state.errors ?? {};

  return (
    <form action={action} className="flex flex-col gap-5 rounded-xl border border-outline-variant bg-surface p-5">
      {reminderId && <input type="hidden" name="reminderId" value={reminderId} />}
      {state.message && <Callout variant="danger">{state.message}</Callout>}
      <TextField
        name="title"
        label="Nama pengingat"
        defaultValue={values.title}
        errors={errors.title}
        required
        maxLength={REMINDER_TITLE_MAX}
        placeholder="Contoh: Cuci tangan sebelum menyuapi"
      />
      <FieldShell id="field-description" label="Keterangan" optional hint={REMINDER_MEDICINE_NOTE} errors={errors.description}>
        <textarea
          id="field-description"
          name="description"
          rows={3}
          maxLength={REMINDER_DESCRIPTION_MAX}
          defaultValue={values.description}
          aria-describedby={errors.description?.length ? "field-description-error" : "field-description-hint"}
          className={cn(inputClass, "h-auto py-3 leading-relaxed")}
        />
      </FieldShell>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="date" label="Tanggal" type="date" required defaultValue={values.date} errors={errors.date} />
        <TextField name="time" label="Jam (WIB)" type="time" required defaultValue={values.time} errors={errors.time} />
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-label font-semibold">Pengulangan</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(["ONCE", "DAILY"] as const).map((repeat) => (
            <label
              key={repeat}
              className="flex min-h-14 cursor-pointer items-center gap-3 rounded-md border border-outline-variant px-4 has-checked:border-2 has-checked:border-primary-600 has-checked:bg-primary-50"
            >
              <input type="radio" name="repeat" value={repeat} defaultChecked={values.repeat === repeat} className="size-5 accent-primary-600" />
              <span className="text-body font-semibold">{REMINDER_REPEAT_LABEL[repeat]}</span>
            </label>
          ))}
        </div>
        <FieldError id="field-repeat" errors={errors.repeat} />
      </fieldset>
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending ? "Menyimpan…" : "Simpan Pengingat"}
      </Button>
    </form>
  );
}
