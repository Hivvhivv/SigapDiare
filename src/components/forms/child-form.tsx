"use client";

import { useActionState } from "react";
import { ChildAvatar } from "@/components/child/child-avatar";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { FieldError, TextField } from "@/components/ui/field";
import { CHILD_AVATAR_KEYS, CHILD_AVATARS } from "@/content/copy/avatars";
import { initialFormState } from "@/lib/form";
import { createChild, updateChild } from "@/server/actions/child";

const SEX_OPTIONS = [
  { value: "FEMALE", label: "Perempuan" },
  { value: "MALE", label: "Laki-laki" },
];

export type ChildFormValues = { nickname: string; birthDate: string; sex: string; weightKg: string; avatarKey: string };

/** Tambah anak, atau ubah bila `childId` diisi (CHILD-04). */
export function ChildForm({ maxDate, minDate, childId, initial }: { maxDate: string; minDate: string; childId?: string; initial?: ChildFormValues }) {
  const [state, action, pending] = useActionState(childId ? updateChild : createChild, initialFormState);
  const values = { ...initial, ...state.values };

  return (
    <form action={action} className="flex flex-col gap-5">
      {childId && <input type="hidden" name="childId" value={childId} />}
      {state.message && <Callout variant="danger">{state.message}</Callout>}
      <TextField
        name="nickname"
        label="Nama Panggilan Anak"
        placeholder="Contoh: Arka"
        defaultValue={values.nickname}
        errors={state.errors?.nickname}
        required
      />
      <TextField
        name="birthDate"
        label="Tanggal Lahir"
        type="date"
        min={minDate}
        max={maxDate}
        defaultValue={values.birthDate}
        errors={state.errors?.birthDate}
        required
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-label font-semibold">Jenis Kelamin</legend>
        <div className="grid grid-cols-2 gap-3">
          {SEX_OPTIONS.map((option) => (
            <label
              key={option.value}
              className="flex h-14 cursor-pointer items-center justify-center rounded-md border border-outline-variant bg-surface text-label font-semibold has-[:checked]:border-2 has-[:checked]:border-primary-600 has-[:checked]:bg-primary-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-300"
            >
              <input
                type="radio"
                name="sex"
                value={option.value}
                defaultChecked={values.sex === option.value}
                className="sr-only"
              />
              {option.label}
            </label>
          ))}
        </div>
        <FieldError id="field-sex" errors={state.errors?.sex} />
      </fieldset>
      <TextField
        name="weightKg"
        label="Berat Badan (kg)"
        optional
        inputMode="decimal"
        placeholder="Contoh: 11,5"
        defaultValue={values.weightKg}
        errors={state.errors?.weightKg}
        hint="Hanya dipakai untuk fitur yang membutuhkannya."
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-label font-semibold">
          Avatar <span className="font-normal text-on-surface-variant">(opsional)</span>
        </legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          <label className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-outline-variant bg-surface p-2 has-checked:border-2 has-checked:border-primary-600 has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-primary-300">
            <input type="radio" name="avatarKey" value="" defaultChecked={!values.avatarKey} className="sr-only" />
            <ChildAvatar nickname={values.nickname || "A"} />
            <span className="text-caption">Huruf awal</span>
          </label>
          {CHILD_AVATAR_KEYS.map((key) => (
            <label
              key={key}
              className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-outline-variant bg-surface p-2 has-checked:border-2 has-checked:border-primary-600 has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-primary-300"
            >
              <input type="radio" name="avatarKey" value={key} defaultChecked={values.avatarKey === key} className="sr-only" />
              <ChildAvatar avatarKey={key} nickname="" decorative />
              <span className="text-caption">{CHILD_AVATARS[key]}</span>
            </label>
          ))}
        </div>
        <FieldError id="field-avatarKey" errors={state.errors?.avatarKey} />
      </fieldset>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Menyimpan…" : childId ? "Simpan Perubahan" : "Simpan Profil Anak"}
      </Button>
    </form>
  );
}
