// Pencarian Tanya Jawab (FAQ-04). Fungsi murni: dicocokkan di JavaScript (bukan regex MongoDB) atas
// jawaban yang sudah lolos VISIBLE_FAQ.

export const FAQ_QUERY_MAX = 80;

// Kata sehari-hari orang tua → istilah yang dipakai di jawaban.
const SYNONYMS: Record<string, string[]> = {
  mencret: ["diare"],
  menceret: ["diare"],
  murus: ["diare"],
  berak: ["bab"],
  pup: ["bab"],
  ors: ["oralit"],
  menyusui: ["asi"],
  menyusu: ["asi"],
  muntaber: ["muntah", "diare"],
};

export function normalizeText(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Kata kunci dari isian pencarian; kata satu huruf diabaikan. */
export function queryTerms(query: string) {
  return [...new Set(normalizeText(query.slice(0, FAQ_QUERY_MAX)).split(" ").filter((w) => w.length >= 2))];
}

/** Cocok bila SETIAP kata kunci (atau sinonimnya) muncul di pertanyaan atau jawaban. */
export function matchesFaq(item: { question: string; answer: string }, terms: string[]) {
  if (terms.length === 0) return true;
  const haystack = ` ${normalizeText(`${item.question} ${item.answer}`)} `;
  return terms.every((term) => [term, ...(SYNONYMS[term] ?? [])].some((word) => haystack.includes(word)));
}

/** Saring kelompok [kategori, item[]]; kategori tanpa hasil dihilangkan. */
export function filterFaqGroups<T extends { question: string; answer: string }>(groups: [string, T[]][], query: string) {
  const terms = queryTerms(query);
  if (terms.length === 0) return { terms, groups, count: groups.reduce((n, [, items]) => n + items.length, 0) };
  const filtered = groups
    .map(([category, items]) => [category, items.filter((item) => matchesFaq(item, terms))] as [string, T[]])
    .filter(([, items]) => items.length > 0);
  return { terms, groups: filtered, count: filtered.reduce((n, [, items]) => n + items.length, 0) };
}
