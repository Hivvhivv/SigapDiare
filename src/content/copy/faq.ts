// Kategori Tanya Jawab (PRD FAQ-01), sesuai urutan tampil di halaman responden.
export const FAQ_CATEGORIES = ["Seputar Diare", "Pencegahan", "Penanganan", "Penggunaan Website"] as const;

export type FaqCategory = (typeof FAQ_CATEGORIES)[number];
