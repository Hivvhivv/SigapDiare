import { describe, expect, it } from "vitest";
import { filterFaqGroups, matchesFaq, normalizeText, queryTerms } from "./search";

const faq = (question: string, answer: string) => ({ question, answer });
const groups: [string, ReturnType<typeof faq>[]][] = [
  ["Seputar Diare", [faq("Apa yang dimaksud dengan diare?", "Diare adalah BAB cair lebih sering dari biasanya."), faq("Apa penyebab diare?", "Virus, bakteri, atau parasit.")]],
  ["Pencegahan", [faq("Bagaimana cara mencegah diare?", "Cuci tangan pakai sabun dan jaga kebersihan makanan.")]],
  ["Penggunaan Website", [faq("Bagaimana menghubungi pengelola?", "Tekan tombol Hubungi Admin via WhatsApp.")]],
];

describe("normalizeText / queryTerms", () => {
  it("mengabaikan huruf besar, aksen, dan tanda baca", () => {
    expect(normalizeText("Cuci-Tangan, Pakai SABUN!")).toBe("cuci tangan pakai sabun");
    expect(normalizeText("Café")).toBe("cafe");
  });

  it("membuang kata satu huruf dan duplikat, serta membatasi panjang", () => {
    expect(queryTerms("  cuci a tangan cuci ")).toEqual(["cuci", "tangan"]);
    expect(queryTerms("")).toEqual([]);
    expect(queryTerms("x".repeat(500))[0]).toHaveLength(80);
  });
});

describe("matchesFaq", () => {
  it("cocok bila semua kata ada di pertanyaan atau jawaban", () => {
    expect(matchesFaq(groups[1][1][0], ["cuci", "sabun"])).toBe(true);
    expect(matchesFaq(groups[1][1][0], ["cuci", "oralit"])).toBe(false);
  });

  it("mengenali kata sehari-hari lewat sinonim", () => {
    expect(matchesFaq(groups[0][1][0], ["mencret"])).toBe(true);
    expect(matchesFaq(groups[0][1][0], ["berak"])).toBe(true);
  });

  it("tanda baca di isian tidak membuat pencarian gagal", () => {
    expect(matchesFaq(groups[2][1][0], queryTerms("(whatsapp)"))).toBe(true);
  });
});

describe("filterFaqGroups", () => {
  it("menyaring dan membuang kategori tanpa hasil", () => {
    const result = filterFaqGroups(groups, "cegah");
    expect(result.count).toBe(1);
    expect(result.groups.map(([category]) => category)).toEqual(["Pencegahan"]);
  });

  it("tanpa kata kunci, semua tampil", () => {
    expect(filterFaqGroups(groups, "  ").count).toBe(4);
  });

  it("tidak ada hasil untuk kata yang tidak muncul", () => {
    expect(filterFaqGroups(groups, "imunisasi campak").count).toBe(0);
  });
});
