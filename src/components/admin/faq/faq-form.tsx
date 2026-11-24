"use client";

import { useActionState } from "react";
import { KindSelect } from "@/components/admin/content/kind-select";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { FieldShell, TextField, inputClass } from "@/components/ui/field";
import { FAQ_CATEGORIES } from "@/content/copy/faq";
import { initialFormState } from "@/lib/form";
import { cn } from "@/lib/utils";
import { FAQ_ANSWER_MAX } from "@/lib/validation/faq";
import { saveFaq } from "@/server/actions/admin-faq";

export type FaqFormValues = { category: string; question: string; answer: string; kind: "GENERAL" | "CLINICAL" };

export function FaqForm({ faqId, initial, approvalWillReset }: { faqId?: string; initial: FaqFormValues; approvalWillReset?: boolean }) {
  const [state, action, pending] = useActionState(saveFaq, initialFormState);
  const values = { ...initial, ...state.values };

  return (
    <form action={action} className="flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface p-5">
      {faqId && <input type="hidden" name="faqId" value={faqId} />}
      {state.message && <Callout variant={state.ok ? "success" : "danger"}>{state.message}</Callout>}
      {approvalWillReset && (
        <Callout variant="warning">
          Jawaban klinis ini sudah masuk tinjauan. Menyimpan perubahan akan mengembalikannya ke Draft: persetujuan lama dibatalkan dan
          jawaban tidak tampil ke responden sampai disetujui & diterbitkan ulang.
        </Callout>
      )}
      <FieldShell id="field-category" label="Kategori" errors={state.errors?.category}>
        <select id="field-category" name="category" defaultValue={values.category} className={inputClass}>
          {FAQ_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </FieldShell>
      <TextField
        name="question"
        label="Pertanyaan"
        defaultValue={values.question}
        errors={state.errors?.question}
        required
        maxLength={200}
        placeholder="Contoh: Kapan saja harus cuci tangan pakai sabun?"
        hint="Tulis seperti yang biasa ditanyakan orang tua."
      />
      <FieldShell
        id="field-answer"
        label="Jawaban"
        hint={`Bahasa sederhana, maks. ${FAQ_ANSWER_MAX} karakter. Baris baru tampil apa adanya. Contoh: Sebelum menyiapkan makanan, sebelum menyuapi anak, dan setelah mengganti popok.`}
        errors={state.errors?.answer}
      >
        <textarea
          id="field-answer"
          name="answer"
          rows={8}
          required
          maxLength={FAQ_ANSWER_MAX}
          defaultValue={values.answer}
          aria-invalid={state.errors?.answer?.length ? true : undefined}
          aria-describedby={state.errors?.answer?.length ? "field-answer-error" : "field-answer-hint"}
          className={cn(inputClass, "h-auto py-3 leading-relaxed")}
        />
      </FieldShell>
      <KindSelect
        defaultValue={values.kind}
        errors={state.errors?.kind}
        hint="Pilih Klinis untuk jawaban tentang oralit, zinc, ASI/makanan saat sakit, dehidrasi, atau kapan ke fasilitas kesehatan."
      />
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending ? "Menyimpan…" : faqId ? "Simpan Perubahan" : "Simpan sebagai Draft"}
      </Button>
    </form>
  );
}
