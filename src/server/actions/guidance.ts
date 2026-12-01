"use server";

import { formString } from "@/lib/form";
import { detectDangerSigns, type DangerSign } from "@/lib/safety/danger-signs";
import { parseCheckAge, readScreening } from "@/lib/validation/guidance";
import { logActivity } from "../audit";
import { requireRespondent } from "../guards";
import { findGuidanceForAge, type GuidanceResultItem } from "../queries/guidance";

export type GuidanceCheckState = {
  errors?: Record<string, string[]>;
  result?: { kind: "danger"; signs: DangerSign[] } | { kind: "guidance"; ageMonths: number; items: GuidanceResultItem[] };
};

/**
 * Panduan Takaran (CALC-01..06). Skrining tanda bahaya SELALU dijalankan lebih dulu; bila ada tanda bahaya,
 * GuidanceRule tidak dibaca sama sekali (CLAUDE.md aturan 4).
 */
export async function checkGuidance(_prev: GuidanceCheckState, formData: FormData): Promise<GuidanceCheckState> {
  const user = await requireRespondent();
  const get = (key: string) => formString(formData, key) || null;

  const signs = detectDangerSigns(readScreening(get));
  if (signs.length > 0) {
    await logActivity(user.id, "danger.alert_shown");
    return { result: { kind: "danger", signs } };
  }

  const age = parseCheckAge(get);
  if (!age.ok) return { errors: age.errors };

  const items = await findGuidanceForAge(age.data);
  await logActivity(user.id, "guidance.view");
  return { result: { kind: "guidance", ageMonths: age.data, items } };
}
