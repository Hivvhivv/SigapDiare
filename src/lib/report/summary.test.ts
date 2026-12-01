import { describe, expect, it } from "vitest";
import { buildParticipantRows, dailyActivity, parseRange, parseReportPeriod, summarizeScores } from "./summary";

describe("parseRange", () => {
  it("bawaan 30 hari terakhir sampai hari ini", () => {
    const range = parseRange(undefined, undefined, "2026-11-19");
    expect(range.from).toBe("2026-10-21");
    expect(range.to).toBe("2026-11-19");
    expect(range.days).toHaveLength(30);
  });

  it("menjepit tanggal masa depan, urutan terbalik, dan rentang terlalu panjang", () => {
    expect(parseRange("2026-11-01", "2027-01-01", "2026-11-19")).toMatchObject({ from: "2026-11-01", to: "2026-11-19" });
    expect(parseRange("2026-11-10", "2026-11-05", "2026-11-19")).toMatchObject({ from: "2026-11-05", to: "2026-11-05" });
    expect(parseRange("2020-01-01", "2026-11-19", "2026-11-19").days).toHaveLength(366);
  });

  it("mengabaikan nilai yang bukan tanggal", () => {
    expect(parseRange("kemarin", ["2026-11-01"], "2026-11-19")).toMatchObject({ from: "2026-10-21", to: "2026-11-19" });
    expect(parseRange("2026-02-31", undefined, "2026-11-19").from).toBe("2026-10-21");
  });
});

describe("dailyActivity", () => {
  it("menghitung event & responden aktif unik per tanggal lokal", () => {
    const local = (d: Date) => new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 10);
    const rows = dailyActivity(
      ["2026-11-18", "2026-11-19"],
      [
        { type: "lesson.view", userId: "a", createdAt: new Date("2026-11-18T03:00:00Z") },
        { type: "lesson.view", userId: "a", createdAt: new Date("2026-11-18T04:00:00Z") },
        // 18 Nov 20.00 UTC = 19 Nov 03.00 WIB
        { type: "checklist.save", userId: "b", createdAt: new Date("2026-11-18T20:00:00Z") },
        { type: "eval.start", userId: "c", createdAt: new Date("2026-11-19T05:00:00Z") },
        { type: "lesson.view", userId: null, createdAt: new Date("2026-11-19T05:00:00Z") },
        { type: "lesson.view", userId: "d", createdAt: new Date("2026-11-25T05:00:00Z") },
      ],
      local,
    );
    expect(rows[0]).toMatchObject({ date: "2026-11-18", activeUsers: 1, counts: { "lesson.view": 2, "checklist.save": 0 } });
    expect(rows[1]).toMatchObject({ date: "2026-11-19", activeUsers: 2, counts: { "lesson.view": 1, "checklist.save": 1 } });
  });
});

describe("buildParticipantRows & summarizeScores", () => {
  const participants = [
    { id: "p2", code: "R-0002", seq: 2, userId: "u2" },
    { id: "p1", code: "R-0001", seq: 1, userId: "u1" },
    { id: "p3", code: "R-0003", seq: 3, userId: null },
  ];
  const at = (participantId: string, phase: "PRETEST" | "POSTTEST", version: number, totalScore: number | null) => ({
    participantId,
    phase,
    version,
    totalScore,
    submittedAt: new Date("2026-11-10T00:00:00Z"),
  });
  const rows = buildParticipantRows(
    participants,
    [at("p1", "PRETEST", 1, 10), at("p1", "PRETEST", 2, 12), at("p1", "POSTTEST", 1, 18), at("p2", "PRETEST", 2, 8), at("p2", "POSTTEST", 1, null), at("p3", "PRETEST", 1, 6)],
    new Map([["u1", { lessonsRead: 4, checklistDays: 9, trackerEntries: 2 }]]),
  );

  it("urut menurut kode, memakai versi terbaru, dan menghitung selisih bila lengkap", () => {
    expect(rows.map((r) => r.code)).toEqual(["R-0001", "R-0002", "R-0003"]);
    expect(rows[0].pretest?.totalScore).toBe(12);
    expect(rows[0].difference).toBe(6);
    expect(rows[1].difference).toBeNull(); // posttest masih menunggu penilaian isian
    expect(rows[1].usage).toEqual({ lessonsRead: 0, checklistDays: 0, trackerEntries: 0 });
    expect(rows[2].usage).toBeNull(); // akun sudah dihapus
  });

  it("ringkasan deskriptif hanya dari skor yang lengkap", () => {
    expect(summarizeScores(rows)).toEqual({
      pretest: { n: 3, mean: 8.67 },
      posttest: { n: 1, mean: 18 },
      paired: { n: 1, meanDifference: 6 },
      pendingGrading: 1,
    });
  });

  it("tanpa data: rata-rata null", () => {
    expect(summarizeScores([])).toEqual({
      pretest: { n: 0, mean: null },
      posttest: { n: 0, mean: null },
      paired: { n: 0, meanDifference: null },
      pendingGrading: 0,
    });
  });
});

describe("parseReportPeriod", () => {
  const today = "2026-12-01";

  it("bawaan 7 hari terakhir termasuk hari ini", () => {
    const range = parseReportPeriod({}, today, "2026-11-01");
    expect(range).toMatchObject({ from: "2026-11-25", to: today, period: "7", capped: false });
    expect(range.days).toHaveLength(7);
  });

  it("pilihan 30 hari; nilai periode tak dikenal kembali ke 7 hari", () => {
    expect(parseReportPeriod({ periode: "30" }, today, null)).toMatchObject({ from: "2026-11-02", period: "30" });
    expect(parseReportPeriod({ periode: "90" }, today, null)).toMatchObject({ from: "2026-11-25", period: "7" });
  });

  it("seluruhnya: sejak data pertama, dibatasi 366 hari", () => {
    expect(parseReportPeriod({ periode: "semua" }, today, "2026-10-15")).toMatchObject({ from: "2026-10-15", to: today, period: "semua", capped: false });
    const long = parseReportPeriod({ periode: "semua" }, today, "2024-01-01");
    expect(long.days).toHaveLength(366);
    expect(long.capped).toBe(true);
    expect(parseReportPeriod({ periode: "semua" }, today, null)).toMatchObject({ from: today, to: today });
  });

  it("tanggal manual diutamakan di atas periode", () => {
    expect(parseReportPeriod({ periode: "semua", dari: "2026-11-10", sampai: "2026-11-20" }, today, "2026-01-01")).toMatchObject({
      from: "2026-11-10",
      to: "2026-11-20",
      period: "kustom",
    });
  });
});
