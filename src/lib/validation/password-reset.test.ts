import { describe, expect, it } from "vitest";
import { isResetTokenShape, newPasswordSchema, resetRequestSchema } from "./password-reset";

describe("resetRequestSchema", () => {
  it("menerima dan merapikan email", () => {
    expect(resetRequestSchema.parse({ email: "Admin@SigapDiare.local" })).toEqual({ email: "admin@sigapdiare.local" });
  });

  it("menolak email tidak valid", () => {
    expect(resetRequestSchema.safeParse({ email: "bukan-email" }).success).toBe(false);
    expect(resetRequestSchema.safeParse({ email: "" }).success).toBe(false);
  });
});

describe("newPasswordSchema", () => {
  it("menerima password minimal 12 karakter yang dikonfirmasi", () => {
    expect(newPasswordSchema.safeParse({ password: "rahasia-panjang-1", confirm: "rahasia-panjang-1" }).success).toBe(true);
  });

  it("menolak password pendek atau konfirmasi berbeda", () => {
    const short = newPasswordSchema.safeParse({ password: "pendek", confirm: "pendek" });
    expect(short.success).toBe(false);
    const mismatch = newPasswordSchema.safeParse({ password: "rahasia-panjang-1", confirm: "rahasia-panjang-2" });
    expect(mismatch.success || mismatch.error.issues[0]?.path).toEqual(["confirm"]);
  });
});

describe("isResetTokenShape", () => {
  it("hanya menerima token base64url 43 karakter", () => {
    expect(isResetTokenShape("a".repeat(43))).toBe(true);
    expect(isResetTokenShape("Ab_-".repeat(10) + "xyz")).toBe(true);
    expect(isResetTokenShape("a".repeat(42))).toBe(false);
    expect(isResetTokenShape("a".repeat(42) + "=")).toBe(false);
    expect(isResetTokenShape(undefined)).toBe(false);
    expect(isResetTokenShape(["a".repeat(43)])).toBe(false);
  });
});
