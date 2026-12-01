import { describe, expect, it } from "vitest";
import { summarizeDays, summaryRange, type SummaryEntry } from "./summary";

const at = (iso: string) => new Date(iso);
const entry = (iso: string, patch: Partial<SummaryEntry> = {}): SummaryEntry => ({
  recordedAt: at(iso),
  stoolCount: 2,
  consistency: "SOFT",
  vomitCount: null,
  dangerFlags: [],
  ...patch,
});

describe("summarizeDays", () => {
  it("menjumlahkan per tanggal WIB dan mengurutkan dari yang terlama", () => {
    const days = summarizeDays(
      [
        entry("2026-12-01T01:00:00Z", { stoolCount: 3, consistency: "WATERY", vomitCount: 1 }),
        // 23.30 WIB tanggal 30 → masih hari sebelumnya
        entry("2026-11-30T16:30:00Z", { consistency: "NORMAL" }),
        entry("2026-12-01T10:00:00Z", { stoolCount: 1, consistency: "SOFT", vomitCount: 2, dangerFlags: ["BLOOD_IN_STOOL"] }),
      ],
      [
        { type: "ORALIT", amountMl: 100, givenAt: at("2026-12-01T02:00:00Z") },
        { type: "FLUID", amountMl: 50, givenAt: at("2026-12-01T03:00:00Z") },
        { type: "ZINC", amountMl: null, givenAt: at("2026-12-01T02:30:00Z") },
      ],
      "Asia/Jakarta",
    );
    expect(days).toEqual([
      { dayKey: "2026-11-30", entryCount: 1, stoolTotal: 2, consistencies: ["NORMAL"], vomitTotal: null, oralitMl: 0, otherFluidMl: 0, zinc: false, dangerEntries: 0 },
      { dayKey: "2026-12-01", entryCount: 2, stoolTotal: 4, consistencies: ["SOFT", "WATERY"], vomitTotal: 3, oralitMl: 100, otherFluidMl: 50, zinc: true, dangerEntries: 1 },
    ]);
  });

  it("hari yang hanya berisi catatan pemberian tetap muncul; muntah tidak dicatat tetap null", () => {
    const [day] = summarizeDays([], [{ type: "ZINC", amountMl: null, givenAt: at("2026-12-02T01:00:00Z") }], "Asia/Jakarta");
    expect(day).toMatchObject({ dayKey: "2026-12-02", entryCount: 0, stoolTotal: 0, vomitTotal: null, zinc: true });
  });

  it("kosong bila tidak ada catatan", () => {
    expect(summarizeDays([], [], "Asia/Jakarta")).toEqual([]);
  });
});

describe("summaryRange", () => {
  const now = at("2026-12-10T05:00:00Z");

  it("memakai pilihan hari yang valid", () => {
    expect(summaryRange(now, null, "7")).toEqual({ from: at("2026-12-03T05:00:00Z"), days: 7 });
    expect(summaryRange(now, at("2026-12-08T00:00:00Z"), "30").days).toBe(30);
  });

  it("tanpa pilihan: sejak awal pemantauan (maks. 30 hari), atau 14 hari terakhir", () => {
    expect(summaryRange(now, at("2026-12-08T00:00:00Z"), undefined)).toEqual({ from: at("2026-12-08T00:00:00Z"), days: null });
    expect(summaryRange(now, at("2026-10-01T00:00:00Z"), undefined).from).toEqual(at("2026-11-10T05:00:00Z"));
    expect(summaryRange(now, null, "99")).toEqual({ from: at("2026-11-26T05:00:00Z"), days: 14 });
  });
});
