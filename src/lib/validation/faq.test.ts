import { describe, expect, it } from "vitest";
import { parseFaqForm } from "./faq";

const base = {
  category: "Pencegahan",
  question: "Kapan harus cuci tangan?",
  answer: "Sebelum menyiapkan makanan\r\ndan setelah mengganti popok.",
  kind: "GENERAL",
};

describe("parseFaqForm", () => {
  it("menerima pertanyaan umum yang valid dan merapikan baris baru", () => {
    expect(parseFaqForm(base)).toEqual({
      ok: true,
      data: { ...base, answer: "Sebelum menyiapkan makanan\ndan setelah mengganti popok." },
    });
  });

  it("menolak kategori di luar daftar", () => {
    const result = parseFaqForm({ ...base, category: "Lainnya" });
    expect(result.ok || result.errors.category).toEqual(["Pilih kategori"]);
  });

  it("menolak jawaban umum yang memuat takaran", () => {
    const result = parseFaqForm({ ...base, answer: "Berikan 1 sachet oralit setiap kali BAB." });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.kind?.[0]).toMatch(/Klinis/);
  });

  it("mengizinkan takaran pada jawaban klinis (akan ditinjau)", () => {
    expect(parseFaqForm({ ...base, answer: "Berikan 1 sachet oralit setiap kali BAB.", kind: "CLINICAL" }).ok).toBe(true);
  });

  it("menolak pertanyaan/jawaban terlalu pendek atau panjang", () => {
    const short = parseFaqForm({ ...base, question: "Apa", answer: "Ya" });
    expect(short.ok).toBe(false);
    if (!short.ok) expect(Object.keys(short.errors).sort()).toEqual(["answer", "question"]);
    expect(parseFaqForm({ ...base, answer: "x".repeat(2001) }).ok).toBe(false);
  });
});
