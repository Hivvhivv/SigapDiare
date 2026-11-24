import { describe, expect, it } from "vitest";
import { parseChecklistItemForm } from "./checklist";

const base = { label: "Menggunakan air bersih untuk minum", scope: "PREVENTION", kind: "GENERAL" };

describe("parseChecklistItemForm", () => {
  it("menerima item pencegahan umum dan merapikan spasi", () => {
    expect(parseChecklistItemForm({ ...base, label: "  Menggunakan  air bersih\nuntuk minum " })).toEqual({ ok: true, data: base });
  });

  it("menerima item perawatan berjenis klinis", () => {
    const data = { label: "Memberi zinc sesuai anjuran tenaga kesehatan", scope: "EPISODE", kind: "CLINICAL" };
    expect(parseChecklistItemForm(data)).toEqual({ ok: true, data });
  });

  it("menolak item perawatan berjenis umum", () => {
    const result = parseChecklistItemForm({ ...base, scope: "EPISODE" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.kind?.[0]).toMatch(/Klinis/);
  });

  it("menolak angka takaran, juga pada item klinis", () => {
    for (const kind of ["GENERAL", "CLINICAL"]) {
      const result = parseChecklistItemForm({ label: "Siapkan oralit 200 ml setiap BAB", scope: "EPISODE", kind });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.label?.[0]).toMatch(/takaran/);
    }
  });

  it("menolak kelompok tak dikenal dan teks terlalu pendek atau panjang", () => {
    const result = parseChecklistItemForm({ ...base, label: "Air", scope: "LAINNYA" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["label", "scope"]);
    expect(parseChecklistItemForm({ ...base, label: "x".repeat(151) }).ok).toBe(false);
  });
});
