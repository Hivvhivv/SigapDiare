"use client";

import { CalendarDays, Check } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Chip } from "@/components/ui/chip";
import { initialFormState } from "@/lib/form";
import { checklistEncouragement } from "@/lib/friendly";
import { saveChecklist } from "@/server/actions/checklist";

export function ChecklistCard({
  items,
  checked,
  historyHref,
}: {
  items: { id: string; label: string }[];
  checked: string[];
  /** Tautan ke riwayat mingguan (dipakai di Beranda). */
  historyHref?: string;
}) {
  const [state, action, pending] = useActionState(saveChecklist, initialFormState);
  const [selected, setSelected] = useState(() => new Set(checked));

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <section aria-labelledby="checklist-title" className="rounded-xl border border-outline-variant bg-surface p-5 lg:p-6">
      <div className="mb-1 flex items-center justify-between gap-3">
        <h2 id="checklist-title" className="text-h3 font-bold">
          Ceklis Rutin Hari Ini
        </h2>
        <Chip tone={items.length > 0 && selected.size >= items.length ? "success" : "primary"}>
          {selected.size}/{items.length} Selesai
        </Chip>
      </div>
      {items.length > 0 && (
        <div className="my-3 h-2.5 overflow-hidden rounded-full bg-outline-variant/40" aria-hidden>
          <div
            className="h-full rounded-full bg-secondary-600 transition-all"
            style={{ width: `${Math.round((selected.size / items.length) * 100)}%` }}
          />
        </div>
      )}
      <p aria-live="polite" className="mb-4 text-body font-semibold text-secondary-800">
        {checklistEncouragement(selected.size, items.length)}
      </p>

      {items.length === 0 ? (
        <p className="text-body text-on-surface-variant">Daftar kebiasaan sedang disiapkan admin.</p>
      ) : (
        <form action={action}>
          <ul className="flex flex-col gap-2">
            {items.map((item) => {
              const isChecked = selected.has(item.id);
              return (
                <li key={item.id}>
                  <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-md border border-outline-variant px-4 py-3 has-[:checked]:border-primary-200 has-[:checked]:bg-primary-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-300">
                    <input
                      type="checkbox"
                      name="item"
                      value={item.id}
                      checked={isChecked}
                      onChange={() => toggle(item.id)}
                      className="size-6 shrink-0 accent-primary-600"
                    />
                    <span className="flex-1 text-body">{item.label}</span>
                    {isChecked && <Check aria-hidden className="size-5 text-primary-600" />}
                  </label>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p aria-live="polite" className="text-caption text-on-surface-variant">
              {state.ok ? state.message : "Centang yang sudah dilakukan, lalu tekan Simpan."}
            </p>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-12 items-center rounded-full bg-primary-600 px-6 text-label font-semibold text-white hover:bg-primary-700 disabled:opacity-40"
            >
              {pending ? "Menyimpan…" : "Simpan"}
            </button>
          </div>
        </form>
      )}
      {historyHref && (
        <Link
          href={historyHref}
          className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-label font-semibold text-primary-700 hover:underline"
        >
          <CalendarDays aria-hidden className="size-5" />
          Lihat Riwayat Mingguan
        </Link>
      )}
    </section>
  );
}
