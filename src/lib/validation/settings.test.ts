import { describe, expect, it } from "vitest";
import { parseSettingsForm } from "./settings";

const base = { whatsapp: "0812-3456-7890", supportContact: "  Tim Peneliti, Senin–Jumat  ", privacyVersion: "2026-12", privacyBody: "## Data\nNama dan nomor HP." };

describe("parseSettingsForm", () => {
  it("menormalkan nomor WhatsApp ke format wa.me", () => {
    const result = parseSettingsForm(base);
    expect(result).toEqual({
      ok: true,
      data: {
        whatsapp: "6281234567890",
        supportContact: "Tim Peneliti, Senin–Jumat",
        privacyVersion: "2026-12",
        privacyBody: [
          { type: "heading", text: "Data" },
          { type: "paragraph", text: "Nama dan nomor HP." },
        ],
      },
    });
    for (const input of ["+62 812 3456 7890", "6281234567890"]) {
      const r = parseSettingsForm({ ...base, whatsapp: input });
      expect(r.ok && r.data.whatsapp).toBe("6281234567890");
    }
  });

  it("nomor WhatsApp dan kontak boleh dikosongkan", () => {
    const result = parseSettingsForm({ ...base, whatsapp: " ", supportContact: "" });
    expect(result.ok && result.data.whatsapp).toBeNull();
    expect(result.ok && result.data.supportContact).toBeNull();
  });

  it("menolak nomor yang bukan nomor seluler Indonesia", () => {
    for (const input of ["12345", "021-555-1234", "+1 555 123 4567", "08abc"]) {
      const result = parseSettingsForm({ ...base, whatsapp: input });
      expect(result.ok, input).toBe(false);
      if (!result.ok) expect(result.errors.whatsapp).toBeDefined();
    }
  });

  it("menolak versi kosong atau berkarakter aneh", () => {
    for (const version of ["", "versi baru", "2026/12", "x".repeat(21)]) {
      const result = parseSettingsForm({ ...base, privacyVersion: version });
      expect(result.ok, version).toBe(false);
    }
  });

  it("menolak kebijakan privasi kosong dan kontak terlalu panjang", () => {
    const result = parseSettingsForm({ ...base, privacyBody: "   ", supportContact: "x".repeat(301) });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.privacyBody).toEqual(["Teks kebijakan privasi masih kosong"]);
      expect(result.errors.supportContact).toBeDefined();
    }
  });
});
