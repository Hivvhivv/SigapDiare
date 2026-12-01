// Prisma (MongoDB) menerjemahkan `contains`/`startsWith`/`endsWith` menjadi regex TANPA escape: "(" membuat
// query gagal dan "." mencocokkan apa saja. Semua input pengguna untuk filter teks wajib lewat sini.
// Bila suatu saat Prisma meng-escape sendiri, search.test.ts tetap lolos tetapi pencarian berisi tanda baca
// akan kosong; periksa ulang saat upgrade Prisma.

export const SEARCH_MAX_LENGTH = 100;

/** Teks pencarian sebagai pola harfiah untuk filter `contains` Prisma di MongoDB. */
export function literalPattern(input: string) {
  return input.trim().slice(0, SEARCH_MAX_LENGTH).replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");
}
