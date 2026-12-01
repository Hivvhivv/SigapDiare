import { describe, expect, it } from "vitest";
import { isEligibleForNotice, isQuietHours, pickNotice, type NoticeKind } from "./notify";

const at = (iso: string) => new Date(iso);
const none = new Set<NoticeKind>();
const window10Days = { opensAt: at("2026-12-01T00:00:00Z"), closesAt: at("2026-12-11T00:00:00Z") };

describe("pickNotice", () => {
  it("sudah dibuka: kirim sekali", () => {
    expect(pickNotice(window10Days, none, at("2026-12-02T03:00:00Z"))).toBe("OPEN");
    expect(pickNotice(window10Days, new Set(["OPEN"]), at("2026-12-02T03:00:00Z"))).toBeNull();
  });

  it("dua hari sebelum ditutup: kirim pengingat sekali", () => {
    const now = at("2026-12-09T03:00:00Z");
    expect(pickNotice(window10Days, new Set(["OPEN"]), now)).toBe("CLOSING");
    expect(pickNotice(window10Days, new Set(["OPEN", "CLOSING"]), now)).toBeNull();
  });

  it("bila terlambat sampai mendekati tutup, hanya kirim pengingat penutupan (tanpa dobel)", () => {
    const now = at("2026-12-10T03:00:00Z");
    expect(pickNotice(window10Days, none, now)).toBe("CLOSING");
    expect(pickNotice(window10Days, new Set(["CLOSING"]), now)).toBeNull();
  });

  it("tanpa waktu tutup: hanya notifikasi dibuka", () => {
    expect(pickNotice({ opensAt: window10Days.opensAt, closesAt: null }, none, at("2027-06-01T03:00:00Z"))).toBe("OPEN");
  });

  it("tidak mengirim sebelum dibuka, setelah ditutup, atau bila belum dijadwalkan", () => {
    expect(pickNotice(window10Days, none, at("2026-11-30T03:00:00Z"))).toBeNull();
    expect(pickNotice(window10Days, none, at("2026-12-11T00:00:00Z"))).toBeNull();
    expect(pickNotice({ opensAt: null, closesAt: null }, none, at("2026-12-02T03:00:00Z"))).toBeNull();
  });
});

describe("isEligibleForNotice", () => {
  it("Kuis Awal: yang belum mengirim", () => {
    expect(isEligibleForNotice("PRETEST", { pretest: false, posttest: false })).toBe(true);
    expect(isEligibleForNotice("PRETEST", { pretest: true, posttest: false })).toBe(false);
  });

  it("Kuis Akhir: hanya yang sudah mengirim Kuis Awal dan belum mengirim Kuis Akhir", () => {
    expect(isEligibleForNotice("POSTTEST", { pretest: false, posttest: false })).toBe(false);
    expect(isEligibleForNotice("POSTTEST", { pretest: true, posttest: false })).toBe(true);
    expect(isEligibleForNotice("POSTTEST", { pretest: true, posttest: true })).toBe(false);
  });
});

describe("isQuietHours", () => {
  it("20.00–07.00 WIB adalah jam tenang", () => {
    expect(isQuietHours(at("2026-12-01T13:00:00Z"))).toBe(true); // 20.00 WIB
    expect(isQuietHours(at("2026-12-01T22:30:00Z"))).toBe(true); // 05.30 WIB
    expect(isQuietHours(at("2026-12-01T00:00:00Z"))).toBe(false); // 07.00 WIB
    expect(isQuietHours(at("2026-12-01T12:59:00Z"))).toBe(false); // 19.59 WIB
  });
});
