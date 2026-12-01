"use client";

import { BookCheck, CircleHelp, Info } from "lucide-react";
import { useActionState, useState } from "react";
import { DangerAlert } from "@/components/safety/danger-alert";
import { Cards } from "@/components/tracker/choice-cards";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { FieldShell, inputClass } from "@/components/ui/field";
import { GUIDANCE_FIELDS, GUIDANCE_NOT_AVAILABLE } from "@/content/copy/guidance";
import { CONDITION_OPTIONS, DRINKING_OPTIONS, OTHER_SIGN_OPTIONS } from "@/content/copy/tracker";
import { formatAge, formatDateId } from "@/lib/dates";
import { MAX_CHILD_AGE_MONTHS } from "@/lib/guidance/rules";
import { detectDangerSigns } from "@/lib/safety/danger-signs";
import { checkGuidance, type GuidanceCheckState } from "@/server/actions/guidance";

const initialState: GuidanceCheckState = {};

/** CALC-01..06. Tanda bahaya diperiksa seketika di sini dan diulang di server (sumber kebenaran). */
export function GuidanceCheck({ childName, childAgeMonths }: { childName: string | null; childAgeMonths: number | null }) {
  const [state, action, pending] = useActionState(checkGuidance, initialState);
  const [ageMonths, setAgeMonths] = useState(childAgeMonths === null ? "" : String(childAgeMonths));
  const [drinking, setDrinking] = useState<"NORMAL" | "REDUCED" | "UNABLE" | null>(null);
  const [condition, setCondition] = useState<"ACTIVE" | "FUSSY" | "LETHARGIC" | null>(null);
  const [blood, setBlood] = useState<"ya" | "tidak" | null>(null);
  const [persistentVomiting, setPersistentVomiting] = useState(false);
  const [others, setOthers] = useState({ sunkenEyes: false, dryMouth: false, worsening: false });

  const liveSigns = detectDangerSigns({
    generalCondition: condition,
    drinkingAbility: drinking,
    bloodInStool: blood === null ? null : blood === "ya",
    persistentVomiting: persistentVomiting || null,
    sunkenEyes: others.sunkenEyes || null,
    dryMouth: others.dryMouth || null,
    worsening: others.worsening || null,
  });
  const serverSigns = state.result?.kind === "danger" ? state.result.signs : [];
  const signs = liveSigns.length > 0 ? liveSigns : serverSigns;
  // Hasil lama disembunyikan begitu ada tanda bahaya baru.
  const guidance = liveSigns.length === 0 && state.result?.kind === "guidance" ? state.result : null;

  return (
    <div className="flex flex-col gap-6">
      {signs.length > 0 && (
        <div className="sticky top-16 z-20 lg:top-20">
          <DangerAlert signs={signs} title="Tanda Bahaya: Segera ke Fasilitas Kesehatan" />
        </div>
      )}

      <form action={action} className="flex flex-col gap-6">
        <section className="flex flex-col gap-5 rounded-xl border border-outline-variant bg-surface p-5">
          <h2 className="text-h3 font-bold">1. Usia si kecil</h2>
          <FieldShell
            id="field-ageMonths"
            label="Usia (bulan)"
            hint={
              childName && childAgeMonths !== null
                ? `Diisi otomatis dari profil ${childName} (${formatAge(childAgeMonths)}). Boleh diubah.`
                : `Isi 0 sampai ${MAX_CHILD_AGE_MONTHS} bulan.`
            }
            errors={state.errors?.ageMonths}
          >
            <input
              id="field-ageMonths"
              name="ageMonths"
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_CHILD_AGE_MONTHS}
              step={1}
              required
              value={ageMonths}
              onChange={(e) => setAgeMonths(e.target.value)}
              aria-invalid={state.errors?.ageMonths?.length ? true : undefined}
              aria-describedby={state.errors?.ageMonths?.length ? "field-ageMonths-error" : "field-ageMonths-hint"}
              className={inputClass}
            />
          </FieldShell>
        </section>

        <section className="flex flex-col gap-5 rounded-xl border border-outline-variant bg-surface p-5">
          <div>
            <h2 className="text-h3 font-bold">2. Kondisi si kecil sekarang</h2>
            <p className="text-caption text-on-surface-variant">
              Diperiksa lebih dulu untuk memastikan si kecil tidak perlu segera dibawa ke fasilitas kesehatan.
            </p>
          </div>
          <Cards name="drinkingAbility" legend="Minum / menyusu" optional options={DRINKING_OPTIONS} value={drinking} onChange={setDrinking} />
          <Cards name="generalCondition" legend="Keadaan si kecil" optional options={CONDITION_OPTIONS} value={condition} onChange={setCondition} />
          <Cards
            name="bloodInStool"
            legend="Ada darah di tinja?"
            optional
            options={[
              { value: "tidak", label: "Tidak ada" },
              { value: "ya", label: "Ya, ada darah" },
            ]}
            value={blood}
            onChange={setBlood}
          />
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-label font-semibold">
              Tanda lain yang terlihat <span className="font-normal text-on-surface-variant">(opsional)</span>
            </legend>
            <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-md border border-outline-variant px-4 py-3 has-[:checked]:border-danger-border has-[:checked]:bg-danger-soft">
              <input
                type="checkbox"
                name="persistentVomiting"
                checked={persistentVomiting}
                onChange={(e) => setPersistentVomiting(e.target.checked)}
                className="size-6 shrink-0 accent-danger"
              />
              <span className="text-body">Muntah terus-menerus (memuntahkan hampir semua yang diminum/dimakan)</span>
            </label>
            {OTHER_SIGN_OPTIONS.map((option) => (
              <label
                key={option.name}
                className="flex min-h-14 cursor-pointer items-center gap-3 rounded-md border border-outline-variant px-4 py-3 has-[:checked]:border-danger-border has-[:checked]:bg-danger-soft"
              >
                <input
                  type="checkbox"
                  name={option.name}
                  checked={others[option.name]}
                  onChange={(e) => setOthers((prev) => ({ ...prev, [option.name]: e.target.checked }))}
                  className="size-6 shrink-0 accent-danger"
                />
                <span className="text-body">{option.label}</span>
              </label>
            ))}
          </fieldset>
        </section>

        {liveSigns.length > 0 ? (
          <Callout variant="danger">Panduan takaran tidak ditampilkan karena ada tanda bahaya. Bawa si kecil ke fasilitas kesehatan sekarang.</Callout>
        ) : (
          <Button type="submit" disabled={pending} className="w-full sm:w-auto">
            {pending ? "Memeriksa…" : "Lihat Panduan"}
          </Button>
        )}
      </form>

      {guidance && (
        <section aria-labelledby="guidance-result" aria-live="polite" className="flex flex-col gap-4">
          <h2 id="guidance-result" className="text-h2 font-bold">
            Panduan untuk usia {formatAge(guidance.ageMonths)}
          </h2>
          {guidance.items.map((item) =>
            item.content ? (
              <article key={item.subject} className="flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface p-5">
                <h3 className="flex items-center gap-2 text-h3 font-bold">
                  <BookCheck aria-hidden className="size-6 text-primary-600" />
                  {item.label}
                </h3>
                <dl className="flex flex-col gap-4">
                  {GUIDANCE_FIELDS.filter(({ key }) => item.content?.[key]).map(({ key, label }) => (
                    <div key={key}>
                      <dt className="text-label font-semibold text-on-surface-variant">{label}</dt>
                      <dd className="text-body whitespace-pre-line">{item.content?.[key]}</dd>
                    </div>
                  ))}
                </dl>
                <div className="border-t border-outline-variant pt-3 text-caption text-on-surface-variant">
                  {item.approvedAt && <p>Ditinjau tenaga kesehatan pada {formatDateId(new Date(item.approvedAt))}.</p>}
                  {item.references.length > 0 && (
                    <>
                      <p className="mt-1 font-semibold">Sumber:</p>
                      <ul className="ml-5 list-disc">
                        {item.references.map((ref) => (
                          <li key={ref}>{ref}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              </article>
            ) : (
              <article key={item.subject} className="flex gap-3 rounded-xl border border-outline-variant bg-surface p-5">
                <CircleHelp aria-hidden className="size-6 shrink-0 text-on-surface-variant" />
                <div>
                  <h3 className="text-h3 font-bold">{item.label}</h3>
                  <p className="text-body">{GUIDANCE_NOT_AVAILABLE}</p>
                </div>
              </article>
            ),
          )}
          <p className="flex gap-2 text-caption text-on-surface-variant">
            <Info aria-hidden className="size-4 shrink-0" />
            Takaran ditulis dan disetujui tenaga kesehatan, bukan dihitung otomatis oleh SIGAP DIARE.
          </p>
        </section>
      )}
    </div>
  );
}
