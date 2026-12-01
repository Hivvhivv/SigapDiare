// Kategori Tanya Jawab (PRD FAQ-01), sesuai urutan tampil di halaman responden.
export const FAQ_CATEGORIES = ["Seputar Diare", "Pencegahan", "Penanganan", "Penggunaan Website"] as const;

export type FaqCategory = (typeof FAQ_CATEGORIES)[number];

// Pencarian (FAQ-04).
export const FAQ_SEARCH = {
  label: "Cari pertanyaan",
  placeholder: "Contoh: mencret, mencegah, kode akses",
  submit: "Cari",
  reset: "Tampilkan semua",
  none: "Belum ada jawaban yang cocok. Coba kata lain, atau tanyakan langsung ke admin di bawah.",
};
