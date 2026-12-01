"use client";

import { FieldError } from "@/components/ui/field";
import { cn } from "@/lib/utils";

/** Pilihan berbentuk kartu (radio). Pilihan opsional dapat dibatalkan dengan mengetuknya lagi. */
export function Cards<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  errors,
  optional,
}: {
  name: string;
  legend: string;
  options: readonly { value: T; label: string; hint?: string }[];
  value: T | null;
  onChange: (value: T | null) => void;
  errors?: string[];
  optional?: boolean;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-label font-semibold">
        {legend}
        {optional && <span className="font-normal text-on-surface-variant"> (opsional)</span>}
      </legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map((option) => {
          const checked = value === option.value;
          return (
            <label
              key={option.value}
              className={cn(
                "flex min-h-14 cursor-pointer flex-col justify-center rounded-md border px-4 py-2 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-300",
                checked ? "border-2 border-primary-600 bg-primary-50" : "border-outline-variant bg-surface",
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                onClick={() => optional && checked && onChange(null)}
                className="sr-only"
              />
              <span className="text-body font-semibold">{option.label}</span>
              {option.hint && <span className="text-caption text-on-surface-variant">{option.hint}</span>}
            </label>
          );
        })}
      </div>
      <FieldError id={`field-${name}`} errors={errors} />
    </fieldset>
  );
}
