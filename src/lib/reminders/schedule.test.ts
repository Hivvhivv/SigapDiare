import { describe, expect, it } from "vitest";
import { completeReminder, isDue, nextDailyAfter, normalizeDueAt, pushDecision } from "./schedule";

const at = (iso: string) => new Date(iso);
const now = at("2026-12-01T05:00:00Z"); // 12.00 WIB

describe("nextDailyAfter", () => {
  it("tetap bila jadwal masih di depan", () => {
    expect(nextDailyAfter(at("2026-12-01T06:00:00Z"), now)).toEqual(at("2026-12-01T06:00:00Z"));
  });

  it("maju ke hari berikutnya pada jam yang sama, termasuk yang tertinggal beberapa hari", () => {
    expect(nextDailyAfter(at("2026-12-01T01:00:00Z"), now)).toEqual(at("2026-12-02T01:00:00Z"));
    expect(nextDailyAfter(at("2026-11-27T01:00:00Z"), now)).toEqual(at("2026-12-02T01:00:00Z"));
  });

  it("jadwal yang tepat sama dengan sekarang dianggap sudah lewat", () => {
    expect(nextDailyAfter(now, now)).toEqual(at("2026-12-02T05:00:00Z"));
  });
});

describe("isDue", () => {
  const base = { dueAt: at("2026-12-01T04:00:00Z"), repeat: "ONCE" as const, active: true, completedAt: null };

  it("jatuh tempo bila aktif, belum selesai, dan waktunya lewat", () => {
    expect(isDue(base, now)).toBe(true);
    expect(isDue({ ...base, dueAt: now }, now)).toBe(true);
  });

  it("tidak jatuh tempo bila belum waktunya, nonaktif, atau sudah selesai", () => {
    expect(isDue({ ...base, dueAt: at("2026-12-01T06:00:00Z") }, now)).toBe(false);
    expect(isDue({ ...base, active: false }, now)).toBe(false);
    expect(isDue({ ...base, completedAt: now }, now)).toBe(false);
  });
});

describe("completeReminder", () => {
  it("pengingat sekali ditandai selesai", () => {
    expect(completeReminder({ dueAt: at("2026-12-01T04:00:00Z"), repeat: "ONCE" }, now)).toEqual({ completedAt: now });
  });

  it("pengingat harian maju ke jadwal berikutnya", () => {
    expect(completeReminder({ dueAt: at("2026-12-01T04:00:00Z"), repeat: "DAILY" }, now)).toEqual({ dueAt: at("2026-12-02T04:00:00Z") });
  });
});

describe("normalizeDueAt", () => {
  it("pengingat harian dengan jam yang sudah lewat dimulai besok; pengingat sekali tidak diubah", () => {
    const past = at("2026-12-01T01:00:00Z");
    expect(normalizeDueAt(past, "DAILY", now)).toEqual(at("2026-12-02T01:00:00Z"));
    expect(normalizeDueAt(past, "ONCE", now)).toEqual(past);
  });
});

describe("pushDecision", () => {
  const base = { dueAt: at("2026-12-01T04:30:00Z"), repeat: "DAILY" as const, active: true, completedAt: null, lastSentAt: null };

  it("mengirim sekali untuk jadwal yang jatuh tempo", () => {
    expect(pushDecision(base, now)).toBe("send");
    expect(pushDecision({ ...base, lastSentAt: at("2026-12-01T04:31:00Z") }, now)).toBeNull();
  });

  it("mengirim lagi setelah jadwal maju (pengingat harian ditandai Sudah)", () => {
    const next = { ...base, dueAt: at("2026-12-02T04:30:00Z"), lastSentAt: at("2026-12-01T04:31:00Z") };
    expect(pushDecision(next, at("2026-12-02T04:31:00Z"))).toBe("send");
  });

  it("tidak mengirim yang belum waktunya, nonaktif, atau selesai", () => {
    expect(pushDecision({ ...base, dueAt: at("2026-12-01T06:00:00Z") }, now)).toBeNull();
    expect(pushDecision({ ...base, active: false }, now)).toBeNull();
    expect(pushDecision({ ...base, completedAt: now }, now)).toBeNull();
  });

  it("menandai kedaluwarsa tanpa mengirim bila terlambat lebih dari 12 jam", () => {
    expect(pushDecision({ ...base, dueAt: at("2026-11-30T16:59:00Z") }, now)).toBe("expire");
    expect(pushDecision({ ...base, dueAt: at("2026-11-30T17:00:00Z") }, now)).toBe("send");
  });
});
