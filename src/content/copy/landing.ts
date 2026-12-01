import { BookOpenCheck, KeyRound, UserPlus, type LucideIcon } from "lucide-react";
import type { IllustrationName } from "@/components/illustrations/illustration";
import type { Tone } from "@/components/ui/icon-bubble";

// Teks halaman awal (/) untuk pengunjung yang belum masuk.

export const LANDING_INTRO =
  "Belajar mengenali, mencegah, dan menangani diare pada si kecil dengan bahasa yang mudah. Gratis, cukup daftar dengan nama dan nomor HP.";

export const LANDING_AUDIENCE = "Untuk ayah, bunda, nenek, kakek, dan pengasuh balita.";

export const LANDING_DANGER = {
  title: "Kenali Tanda Bahaya Diare!",
  text: "Jika anak tampak sangat lemas, tidak mampu minum atau menyusu, atau menunjukkan tanda dehidrasi berat, segera cari pertolongan medis.",
  cta: "Pelajari Tanda Bahaya",
};

export const LANDING_PILLARS: { title: string; text: string; illustration: IllustrationName; tone: Tone }[] = [
  { title: "Edukasi", text: "Kenali penyebab, gejala, dan risiko diare pada balita.", illustration: "mengenal-diare", tone: "blue" },
  { title: "Pencegahan", text: "Bangun kebiasaan bersih lewat checklist harian.", illustration: "pencegahan", tone: "teal" },
  { title: "Pemantauan", text: "Catat kondisi si kecil dari waktu ke waktu.", illustration: "catatan", tone: "amber" },
  { title: "Kuis", text: "Kuis singkat sebelum dan sesudah belajar.", illustration: "kuis", tone: "violet" },
];

export const LANDING_STEPS: { title: string; text: string; Icon: LucideIcon }[] = [
  { title: "Daftar", text: "Cukup isi nama dan nomor HP, tanpa email.", Icon: UserPlus },
  { title: "Simpan kode akses", text: "Kode 8 angka langsung tampil. Catat atau foto layarnya untuk masuk lagi.", Icon: KeyRound },
  { title: "Belajar & pantau", text: "Baca materi singkat, isi checklist, dan catat kondisi si kecil.", Icon: BookOpenCheck },
];

export const LANDING_CLOSING = {
  title: "Siap menemani si kecil tetap sehat?",
  text: "Mulai sekarang, gratis. Materi mengacu pada pedoman kesehatan dan ditinjau tenaga kesehatan.",
};
