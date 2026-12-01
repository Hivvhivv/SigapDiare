// Teks Panduan Takaran (PRD §7.6). Angka takaran TIDAK PERNAH ditulis di sini: isinya berasal dari
// GuidanceRule yang ditulis dan disetujui tenaga kesehatan.

export const GUIDANCE_SUBJECTS = ["ORALIT", "ZINC"] as const;
export type GuidanceSubject = (typeof GUIDANCE_SUBJECTS)[number];

export const GUIDANCE_SUBJECT_LABEL: Record<GuidanceSubject, string> = { ORALIT: "Oralit", ZINC: "Zinc" };

/** Bagian isi panduan, sesuai CALC-03/CALC-04. */
export const GUIDANCE_FIELDS = [
  { key: "dose", label: "Takaran", hint: "Ditulis tenaga kesehatan, lengkap dengan satuan dan frekuensinya." },
  { key: "howTo", label: "Cara pemberian yang aman", hint: "Langkah menyiapkan dan memberikan." },
  { key: "notes", label: "Catatan penting", hint: "Hal yang perlu diperhatikan orang tua. Boleh dikosongkan." },
  { key: "seekCare", label: "Kapan perlu pemeriksaan", hint: "Kondisi yang membuat anak harus dibawa ke fasilitas kesehatan." },
] as const;

export const GUIDANCE_INTRO = "Masukkan informasi anak untuk melihat panduan edukasi yang relevan.";

export const GUIDANCE_DISCLAIMER =
  "Panduan ini bukan alat diagnosis atau pengganti pemeriksaan tenaga kesehatan. Ikuti selalu anjuran dokter, bidan, atau perawat yang memeriksa si kecil.";

export const GUIDANCE_NOT_AVAILABLE =
  "Panduan untuk usia ini belum tersedia. Tanyakan takaran yang tepat kepada tenaga kesehatan di puskesmas atau posyandu terdekat.";
