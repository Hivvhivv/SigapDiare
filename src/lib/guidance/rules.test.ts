import { describe, expect, it } from "vitest";
import { formatAgeRange, parseGuidanceContent, pickRules, rangesOverlap } from "./rules";

const rule = (subject: string, minAgeMonths: number, maxAgeMonths: number) => ({ subject, minAgeMonths, maxAgeMonths });

describe("rangesOverlap", () => {
  it("mendeteksi rentang yang beririsan, termasuk batas yang sama", () => {
    expect(rangesOverlap(rule("ZINC", 0, 5), rule("ZINC", 5, 11))).toBe(true);
    expect(rangesOverlap(rule("ZINC", 6, 59), rule("ZINC", 12, 23))).toBe(true);
  });

  it("menerima rentang yang bersebelahan", () => {
    expect(rangesOverlap(rule("ZINC", 0, 5), rule("ZINC", 6, 59))).toBe(false);
  });
});

describe("pickRules", () => {
  const rules = [rule("ORALIT", 0, 11), rule("ORALIT", 12, 59), rule("ZINC", 6, 59)];

  it("memilih aturan sesuai usia untuk tiap subject, batas inklusif", () => {
    expect(pickRules(rules, 11)).toEqual({ ORALIT: rules[0], ZINC: rules[2] });
    expect(pickRules(rules, 12)).toEqual({ ORALIT: rules[1], ZINC: rules[2] });
  });

  it("mengembalikan null bila belum ada aturan, bukan nilai bawaan (CALC-06)", () => {
    expect(pickRules(rules, 3)).toEqual({ ORALIT: rules[0], ZINC: null });
    expect(pickRules([], 24)).toEqual({ ORALIT: null, ZINC: null });
  });

  it("tidak menebak bila ada lebih dari satu aturan yang cocok", () => {
    expect(pickRules([rule("ZINC", 0, 59), rule("ZINC", 6, 11)], 8).ZINC).toBeNull();
  });
});

describe("parseGuidanceContent", () => {
  it("menerima isi lengkap dan mengisi catatan kosong", () => {
    expect(parseGuidanceContent({ dose: "a", howTo: "b", seekCare: "c" })).toEqual({ dose: "a", howTo: "b", notes: "", seekCare: "c" });
  });

  it("menolak isi rusak atau tidak lengkap", () => {
    expect(parseGuidanceContent(null)).toBeNull();
    expect(parseGuidanceContent({ dose: "", howTo: "b", seekCare: "c" })).toBeNull();
    expect(parseGuidanceContent("teks")).toBeNull();
  });
});

describe("formatAgeRange", () => {
  it("menulis rentang usia dalam bulan", () => {
    expect(formatAgeRange({ minAgeMonths: 6, maxAgeMonths: 59 })).toBe("6–59 bulan");
    expect(formatAgeRange({ minAgeMonths: 0, maxAgeMonths: 0 })).toBe("0 bulan");
  });
});
