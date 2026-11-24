import { describe, expect, it } from "vitest";
import { isDeleteConfirmed, parseAccountForm } from "./account";

describe("isDeleteConfirmed", () => {
  it("menerima HAPUS tanpa peduli huruf besar/kecil dan spasi", () => {
    expect(isDeleteConfirmed("HAPUS")).toBe(true);
    expect(isDeleteConfirmed("  hapus ")).toBe(true);
  });

  it("menolak isian lain", () => {
    for (const input of ["", "hapu", "HAPUS AKUN", "ya", "HAP US"]) expect(isDeleteConfirmed(input), input).toBe(false);
  });
});

describe("parseAccountForm", () => {
  it("merapikan nama dan menormalkan nomor HP", () => {
    expect(parseAccountForm({ name: "  Siti   Aminah ", phone: "0812-3456-7890" })).toEqual({
      ok: true,
      data: { name: "Siti Aminah", phoneNumber: "+6281234567890" },
    });
  });

  it("menolak nama terlalu pendek dan nomor kosong", () => {
    const result = parseAccountForm({ name: "S", phone: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["name", "phone"]);
  });

  it("menolak nomor yang bukan nomor seluler Indonesia", () => {
    const result = parseAccountForm({ name: "Siti", phone: "021-555-1234" });
    expect(result.ok || result.errors.phone?.[0]).toMatch(/tidak valid/);
  });
});
