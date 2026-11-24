import type { ChecklistScope } from "@prisma/client";

// Kelompok item checklist (PRD CHECK-02, CHECK-07).
export const CHECKLIST_SCOPE: Record<ChecklistScope, { label: string; description: string }> = {
  PREVENTION: {
    label: "Pencegahan Harian",
    description: "Tampil setiap hari untuk semua responden.",
  },
  EPISODE: {
    label: "Perawatan Saat Diare",
    description: "Hanya tampil saat responden sedang memantau episode diare. Wajib berjenis Klinis.",
  },
};
