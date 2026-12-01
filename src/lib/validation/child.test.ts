import { describe, expect, it } from "vitest";
import { parseChildForm } from "./child";

const today = new Date("2026-12-01T00:00:00Z");
const base = { nickname: " Arka ", birthDate: "2025-06-15", sex: "MALE", weightKg: "10,5", avatarKey: "kelinci" };

describe("parseChildForm", () => {
  it("menerima data lengkap, merapikan nama dan berat badan", () => {
    expect(parseChildForm(base, today)).toEqual({
      ok: true,
      data: { nickname: "Arka", birthDate: new Date("2025-06-15T00:00:00Z"), sex: "MALE", weightKg: 10.5, avatarKey: "kelinci" },
    });
  });

  it("berat badan dan avatar boleh kosong", () => {
    const result = parseChildForm({ ...base, weightKg: "", avatarKey: "" }, today);
    expect(result.ok && result.data).toMatchObject({ weightKg: null, avatarKey: null });
  });

  it("menolak avatar di luar daftar", () => {
    const result = parseChildForm({ ...base, avatarKey: "naga" }, today);
    expect(result.ok || Object.keys(result.errors)).toEqual(["avatarKey"]);
  });

  it("menolak tanggal lahir di masa depan atau usia di atas 59 bulan", () => {
    expect(parseChildForm({ ...base, birthDate: "2026-12-02" }, today).ok).toBe(false);
    // Tepat 60 bulan sudah bukan balita; 59 bulan masih diterima.
    expect(parseChildForm({ ...base, birthDate: "2021-12-01" }, today).ok).toBe(false);
    expect(parseChildForm({ ...base, birthDate: "2021-12-02" }, today).ok).toBe(true);
  });

  it("menolak nama kosong, jenis kelamin tak dikenal, dan berat di luar 1–40 kg", () => {
    const result = parseChildForm({ ...base, nickname: " ", sex: "X", weightKg: "45" }, today);
    expect(result.ok || Object.keys(result.errors).sort()).toEqual(["nickname", "sex", "weightKg"]);
  });
});
