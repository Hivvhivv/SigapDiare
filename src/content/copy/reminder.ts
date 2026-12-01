// Teks Pengingat SIGAP (PRD §7.9). Template tidak memuat angka takaran: obat/suplemen hanya berupa
// instruksi yang diketik orang tua dari tenaga kesehatan (REMIND-05).

export const REMINDER_INTRO = "Atur pengingat supaya kebiasaan sehat dan anjuran tenaga kesehatan tidak terlewat.";

export const REMINDER_REPEAT_LABEL = { ONCE: "Sekali", DAILY: "Setiap hari" } as const;

export const REMINDER_TEMPLATES = {
  "cuci-tangan": {
    title: "Cuci tangan pakai sabun",
    description: "Sebelum menyiapkan makanan, sebelum menyuapi si kecil, dan setelah mengganti popok.",
    repeat: "DAILY",
  },
  oralit: {
    title: "Siapkan oralit baru",
    description: "Sesuai instruksi tenaga kesehatan. Tulis instruksinya di sini.",
    repeat: "DAILY",
  },
  kontrol: {
    title: "Jadwal kontrol ke puskesmas",
    description: "Bawa buku KIA dan catatan diare si kecil.",
    repeat: "ONCE",
  },
} as const;

export type ReminderTemplateKey = keyof typeof REMINDER_TEMPLATES;

export const REMINDER_MEDICINE_NOTE =
  "Untuk obat atau suplemen, tulis instruksi persis seperti yang diberikan tenaga kesehatan. SIGAP DIARE tidak menyarankan takaran.";

// Notifikasi web push (REMIND-04).
export const PUSH_COPY = {
  title: "Notifikasi di perangkat ini",
  off: "Aktifkan supaya HP berbunyi saat waktunya tiba, walau SIGAP DIARE tidak sedang dibuka.",
  on: "Notifikasi aktif di perangkat ini. Isi notifikasi hanya nama pengingat.",
  enable: "Aktifkan Notifikasi",
  disable: "Matikan",
  test: "Kirim Notifikasi Uji",
  testSent: "Notifikasi uji dikirim. Bila tidak muncul, periksa pengaturan notifikasi HP.",
  testLimited: "Terlalu sering. Coba lagi nanti.",
  unsupported: "Browser ini belum mendukung notifikasi. Pengingat tetap tampil di Beranda dan di ikon lonceng.",
  denied: "Izin notifikasi ditolak. Untuk mengaktifkan, izinkan notifikasi untuk situs ini di pengaturan browser.",
  failed: "Notifikasi belum berhasil diaktifkan. Coba lagi.",
  iosInstall:
    "Di iPhone/iPad, notifikasi hanya bekerja bila SIGAP DIARE ditambahkan ke Layar Utama: ketuk tombol Bagikan di Safari, pilih \"Tambah ke Layar Utama\", lalu buka SIGAP DIARE dari ikon tersebut.",
};

// Notifikasi kuis penelitian (pretest/posttest). Tanpa angka skor atau data kesehatan.
export const EVAL_NOTICE_COPY = {
  OPEN: (label: string) => `${label} sudah dibuka. Yuk, kerjakan, hanya beberapa menit.`,
  CLOSING: (label: string) => `${label} akan segera ditutup. Yuk, selesaikan sekarang.`,
};
