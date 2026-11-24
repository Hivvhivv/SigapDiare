import { describe, expect, it } from "vitest";
import { earliestWeekOffset, parseWeekOffset, startOfWeek, summarizeWeek, weekDays } from "./week";

const d = (s: string) => new Date(`${s}T00:00:00.000Z`);
const iso = (dates: Date[]) => dates.map((x) => x.toISOString().slice(0, 10));

describe("weekDays", () => {
  it("minggu dimulai hari Senin", () => {
    // 19 November 2026 = Kamis
    expect(iso(weekDays(d("2026-11-19"), 0))).toEqual([
      "2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20", "2026-11-21", "2026-11-22",
    ]);
  });

  it("hari Minggu masuk minggu yang sama dengan Senin sebelumnya", () => {
    expect(startOfWeek(d("2026-11-22")).toISOString().slice(0, 10)).toBe("2026-11-16");
    expect(startOfWeek(d("2026-11-16")).toISOString().slice(0, 10)).toBe("2026-11-16");
  });

  it("offset -1 = minggu lalu, melewati batas bulan & tahun", () => {
    expect(iso(weekDays(d("2026-11-19"), -1))[0]).toBe("2026-11-09");
    expect(iso(weekDays(d("2027-01-02"), 0))).toEqual([
      "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03",
    ]);
  });
});

describe("earliestWeekOffset & parseWeekOffset", () => {
  it("dibatasi minggu pendaftaran", () => {
    expect(earliestWeekOffset(d("2026-11-19"), d("2026-11-17"))).toBe(0);
    expect(earliestWeekOffset(d("2026-11-19"), d("2026-11-01"))).toBe(-3);
    expect(earliestWeekOffset(d("2026-11-19"), d("2020-01-01"))).toBe(-52);
  });

  it("parameter tidak valid atau di luar rentang dijepit", () => {
    expect(parseWeekOffset(undefined, -3)).toBe(0);
    expect(parseWeekOffset("-2", -3)).toBe(-2);
    expect(parseWeekOffset("-9", -3)).toBe(-3);
    expect(parseWeekOffset("5", -3)).toBe(0);
    expect(parseWeekOffset("abc", -3)).toBe(0);
    expect(parseWeekOffset(["-1"], -3)).toBe(0);
  });
});

describe("summarizeWeek", () => {
  it("membedakan hari tercatat, belum dicatat, dan hari mendatang", () => {
    const today = d("2026-11-19");
    const days = weekDays(today, 0);
    const records = new Map([
      [d("2026-11-16").getTime(), ["a", "b", "dihapus"]],
      [d("2026-11-18").getTime(), []],
    ]);
    const result = summarizeWeek(days, today, records, new Set(["a", "b", "c"]));
    expect(result.days.map((x) => x.status)).toEqual(["recorded", "empty", "recorded", "empty", "future", "future", "future"]);
    expect(result.days[0].checkedIds).toEqual(["a", "b"]);
    expect(result.recordedDays).toBe(2);
    expect(result.totalChecks).toBe(2);
  });
});
