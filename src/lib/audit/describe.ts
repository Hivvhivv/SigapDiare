// Label Bahasa Indonesia untuk entri AuditLog (ADMIN-12). Fungsi murni; dipakai halaman /admin/audit dan unit test.
// Aksi yang belum dikenal tetap ditampilkan dengan nama mentahnya, agar tidak ada entri yang hilang.

export const AUDIT_GROUPS = {
  akses: { label: "Kode akses & responden", prefixes: ["access_code.", "respondent.", "user."] },
  konten: { label: "Konten", prefixes: ["content."] },
  evaluasi: { label: "Evaluasi", prefixes: ["eval."] },
  admin: { label: "Admin & pengaturan", prefixes: ["admin.", "settings."] },
  ekspor: { label: "Ekspor data", prefixes: ["report.export", "eval.export", "respondent.export"] },
} as const;

export type AuditGroup = keyof typeof AUDIT_GROUPS;

export function isAuditGroup(value: unknown): value is AuditGroup {
  // Object.hasOwn: `in` juga cocok dengan properti prototype seperti "toString".
  return typeof value === "string" && Object.hasOwn(AUDIT_GROUPS, value);
}

const CONTENT_TYPE: Record<string, string> = {
  topic: "Materi",
  lesson: "Submateri",
  faq: "Tanya Jawab",
  checklist: "Item checklist",
  guidance: "Panduan takaran",
};

const CONTENT_OP: Record<string, string> = {
  create: "dibuat",
  update: "diubah",
  delete: "dihapus",
  submit: "diajukan untuk ditinjau",
  return: "dikembalikan ke draft",
  approve: "disetujui peninjau klinis",
  publish: "diterbitkan",
  unpublish: "ditarik dari publikasi",
  archive: "diarsipkan",
  restore: "dipulihkan dari arsip",
  up: "dinaikkan urutannya",
  down: "diturunkan urutannya",
  toggle: "diaktifkan/dinonaktifkan",
};

const FIXED: Record<string, string> = {
  "access_code.copy": "Menyalin kode akses responden",
  "access_code.regenerate": "Membuat ulang kode akses responden",
  "respondent.list_view": "Membuka daftar responden (beserta kode akses)",
  "respondent.export": "Mengekspor daftar responden (tanpa kode akses)",
  "user.ban": "Menonaktifkan akun responden",
  "user.unban": "Mengaktifkan kembali akun responden",
  "admin.create": "Menambah admin",
  "admin.role": "Mengubah peran admin",
  "admin.ban": "Menonaktifkan admin",
  "admin.unban": "Mengaktifkan kembali admin",
  "admin.reset_password": "Mereset password admin",
  "admin.change_password": "Mengganti password sendiri",
  "admin.reset_password_request": "Meminta tautan atur ulang password (email)",
  "admin.reset_password_email": "Mengatur ulang password lewat tautan email",
  "admin.clinical_reviewer": "Mengubah tanda peninjau klinis",
  "settings.update": "Mengubah pengaturan website",
  "report.export": "Mengekspor laporan",
  "eval.export": "Mengekspor hasil evaluasi",
  "eval.instrument.create": "Membuat instrumen evaluasi",
  "eval.instrument.delete": "Menghapus instrumen evaluasi",
  "eval.instrument.settings": "Mengubah jadwal/pengaturan evaluasi",
  "eval.question.save": "Menyimpan soal evaluasi",
  "eval.question.copy": "Menyalin soal (pretest → posttest)",
  "eval.question.delete": "Menghapus soal evaluasi",
  "eval.question.duplicate": "Menggandakan soal evaluasi",
  "eval.question.up": "Mengubah urutan soal",
  "eval.question.down": "Mengubah urutan soal",
  "eval.answer.grade": "Menilai jawaban isian",
};

export function describeAuditAction(action: string): string {
  if (FIXED[action]) return FIXED[action];
  const [scope, type, op] = action.split(".");
  if (scope === "content" && CONTENT_TYPE[type] && CONTENT_OP[op]) return `${CONTENT_TYPE[type]} ${CONTENT_OP[op]}`;
  return action;
}

export function auditGroupOf(action: string): AuditGroup | null {
  // Ekspor dicek lebih dulu karena eval.export juga berawalan "eval.".
  const order: AuditGroup[] = ["ekspor", "akses", "konten", "evaluasi", "admin"];
  return order.find((group) => AUDIT_GROUPS[group].prefixes.some((prefix) => action.startsWith(prefix))) ?? null;
}

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "Draft",
  IN_REVIEW: "Menunggu Tinjauan",
  APPROVED: "Disetujui",
  PUBLISHED: "Terbit",
  ARCHIVED: "Diarsipkan",
};
const ROLE_LABEL: Record<string, string> = { ADMIN: "Admin", SUPER_ADMIN: "Super Admin" };

/** Ringkasan isi `meta`. Meta tidak pernah berisi PII (lihat pemanggil logAudit). */
export function describeAuditMeta(meta: unknown): string | null {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) return null;
  const m = meta as Record<string, unknown>;
  const parts: string[] = [];
  if (typeof m.from === "string" && typeof m.to === "string") parts.push(`${STATUS_LABEL[m.from] ?? m.from} → ${STATUS_LABEL[m.to] ?? m.to}`);
  if (typeof m.role === "string") parts.push(`peran: ${ROLE_LABEL[m.role] ?? m.role}`);
  if (typeof m.banned === "boolean") parts.push(m.banned ? "dinonaktifkan" : "diaktifkan");
  if (typeof m.active === "boolean") parts.push(m.active ? "aktif" : "nonaktif");
  if (typeof m.value === "boolean") parts.push(m.value ? "ya" : "tidak");
  if (typeof m.rows === "number") parts.push(`${m.rows} baris`);
  if (typeof m.count === "number") parts.push(`${m.count} responden tampil`);
  if (m.query === "ya") parts.push("dengan pencarian");
  if (Array.isArray(m.changed) && m.changed.length > 0) parts.push(`pengaturan: ${m.changed.join(", ")}`);
  return parts.length ? parts.join(" · ") : null;
}
