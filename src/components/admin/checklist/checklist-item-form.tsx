"use client";

import { useActionState } from "react";
import { KindSelect } from "@/components/admin/content/kind-select";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { FieldShell, TextField, inputClass } from "@/components/ui/field";
import { CHECKLIST_SCOPE } from "@/content/copy/checklist";
import { initialFormState } from "@/lib/form";
import { CHECKLIST_LABEL_MAX } from "@/lib/validation/checklist";
import { saveChecklistItem } from "@/server/actions/admin-checklist";

export type ChecklistItemFormValues = { label: string; scope: "PREVENTION" | "EPISODE"; kind: "GENERAL" | "CLINICAL" };

export function ChecklistItemForm({
  itemId,
  initial,
  approvalWillReset,
}: {
  itemId?: string;
  initial: ChecklistItemFormValues;
  approvalWillReset?: boolean;
}) {
  const [state, action, pending] = useActionState(saveChecklistItem, initialFormState);
  const values = { ...initial, ...state.values };

  return (
    <form action={action} className="flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface p-5">
      {itemId && <input type="hidden" name="itemId" value={itemId} />}
      {state.message && <Callout variant={state.ok ? "success" : "danger"}>{state.message}</Callout>}
      {approvalWillReset && (
        <Callout variant="warning">
          Item klinis ini sudah masuk tinjauan. Menyimpan perubahan akan mengembalikannya ke Draft: persetujuan lama dibatalkan dan item
          tidak tampil ke responden sampai disetujui & diterbitkan ulang.
        </Callout>
      )}
      <TextField
        name="label"
        label="Teks item"
        defaultValue={values.label}
        errors={state.errors?.label}
        required
        maxLength={CHECKLIST_LABEL_MAX}
        placeholder="Contoh: Mencuci tangan dengan sabun sebelum menyiapkan makanan"
        hint="Satu kebiasaan per item, kalimat aktif. Jangan tulis angka takaran; pakai “sesuai anjuran tenaga kesehatan”."
      />
      <FieldShell id="field-scope" label="Kelompok" errors={state.errors?.scope}>
        <select id="field-scope" name="scope" defaultValue={values.scope} className={inputClass}>
          {Object.entries(CHECKLIST_SCOPE).map(([scope, { label, description }]) => (
            <option key={scope} value={scope}>
              {label}: {description}
            </option>
          ))}
        </select>
      </FieldShell>
      <KindSelect
        defaultValue={values.kind}
        errors={state.errors?.kind}
        hint="Pilih Klinis untuk item perawatan (oralit, zinc, ASI/makanan saat sakit)."
      />
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending ? "Menyimpan…" : itemId ? "Simpan Perubahan" : "Simpan sebagai Draft"}
      </Button>
    </form>
  );
}
