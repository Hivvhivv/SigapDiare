import { describe, expect, it } from "vitest";
import { literalPattern, SEARCH_MAX_LENGTH } from "./search";

describe("literalPattern", () => {
  it("meng-escape karakter khusus regex sehingga dicocokkan apa adanya", () => {
    expect(literalPattern("(")).toBe("\\(");
    expect(literalPattern("a.*")).toBe("a\\.\\*");
    expect(literalPattern("+62 [x]")).toBe("\\+62 \\[x\\]");
    expect(literalPattern("R-0001")).toBe("R\\-0001");
  });

  it("hasilnya, sebagai regex, hanya cocok dengan teks aslinya", () => {
    for (const input of ["(", "a.*", "Siti (Bunda) +1", "^$|?\\/"]) {
      const regex = new RegExp(literalPattern(input));
      expect(regex.test(input), input).toBe(true);
      expect(regex.test("teks lain tanpa pola"), input).toBe(false);
    }
  });

  it("memangkas spasi dan membatasi panjang", () => {
    expect(literalPattern("  Siti  ")).toBe("Siti");
    expect(literalPattern("x".repeat(500))).toHaveLength(SEARCH_MAX_LENGTH);
  });
});
