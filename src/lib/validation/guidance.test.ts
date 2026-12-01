import { describe, expect, it } from "vitest";
import { detectDangerSigns } from "@/lib/safety/danger-signs";
import { parseCheckAge, parseGuidanceRuleForm, readScreening } from "./guidance";

// Teks contoh sengaja tanpa angka takaran: isi sungguhan ditulis tenaga kesehatan.
const base = {
  subject: "ZINC",
  minAgeMonths: "6",
  maxAgeMonths: "59",
  dose: "Sesuai tulisan tenaga kesehatan",
  howTo: "Larutkan dalam sedikit air\r\natau ASI.",
  notes: "",
  seekCare: "Bila anak muntah terus-menerus.",
  references: "Buku Saku LINTAS Diare, Kemenkes RI\r\n\r\n  MTBS 2022  ",
};

const getter = (values: Record<string, string>) => (key: string) => values[key] ?? null;

describe("parseGuidanceRuleForm", () => {
  it("menerima aturan lengkap, merapikan baris baru dan referensi", () => {
    expect(parseGuidanceRuleForm(base)).toEqual({
      ok: true,
      data: {
        subject: "ZINC",
        minAgeMonths: 6,
        maxAgeMonths: 59,
        content: { dose: base.dose, howTo: "Larutkan dalam sedikit air\natau ASI.", notes: "", seekCare: base.seekCare },
        references: ["Buku Saku LINTAS Diare, Kemenkes RI", "MTBS 2022"],
      },
    });
  });

  it("menolak usia kosong, bukan bilangan bulat, atau di luar 0–59", () => {
    for (const [minAgeMonths, maxAgeMonths] of [["", "59"], ["6", "6.5"], ["-1", "59"], ["6", "60"]]) {
      expect(parseGuidanceRuleForm({ ...base, minAgeMonths, maxAgeMonths }).ok, `${minAgeMonths}-${maxAgeMonths}`).toBe(false);
    }
  });

  it("menolak usia akhir lebih kecil dari usia awal", () => {
    const result = parseGuidanceRuleForm({ ...base, minAgeMonths: "12", maxAgeMonths: "6" });
    expect(result.ok || result.errors.maxAgeMonths).toEqual(["Usia akhir tidak boleh lebih kecil dari usia awal"]);
  });

  it("mewajibkan takaran, cara pemberian, kapan perlu pemeriksaan, dan referensi", () => {
    const result = parseGuidanceRuleForm({ ...base, dose: " ", howTo: "", seekCare: "", references: "\n \n" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["dose", "howTo", "seekCare"]);
    const noRefs = parseGuidanceRuleForm({ ...base, references: "\n \n" });
    expect(noRefs.ok || noRefs.errors.references).toEqual(["Cantumkan minimal satu sumber referensi"]);
  });

  it("menolak subject di luar oralit/zinc", () => {
    expect(parseGuidanceRuleForm({ ...base, subject: "ANTIBIOTIK" }).ok).toBe(false);
  });
});

describe("parseCheckAge", () => {
  it("menerima usia 0–59 bulan", () => {
    expect(parseCheckAge(getter({ ageMonths: "0" }))).toEqual({ ok: true, data: 0 });
    expect(parseCheckAge(getter({ ageMonths: " 59 " }))).toEqual({ ok: true, data: 59 });
  });

  it("menolak usia kosong atau di luar rentang balita", () => {
    for (const ageMonths of ["", "60", "abc", "2.5"]) expect(parseCheckAge(getter({ ageMonths })).ok, ageMonths).toBe(false);
    expect(parseCheckAge(getter({})).ok).toBe(false);
  });
});

describe("readScreening", () => {
  it("membaca jawaban skrining yang dilaporkan dan mengabaikan nilai asing", () => {
    expect(
      readScreening(getter({ generalCondition: "LETHARGIC", drinkingAbility: "x", bloodInStool: "ya", dryMouth: "on", worsening: "off" })),
    ).toEqual({
      generalCondition: "LETHARGIC",
      drinkingAbility: null,
      bloodInStool: true,
      persistentVomiting: null,
      sunkenEyes: null,
      dryMouth: true,
      worsening: null,
    });
  });

  it("tetap mendeteksi tanda bahaya walau usia salah isi", () => {
    const get = getter({ ageMonths: "", drinkingAbility: "UNABLE" });
    expect(parseCheckAge(get).ok).toBe(false);
    expect(detectDangerSigns(readScreening(get))).toEqual(["UNABLE_TO_DRINK"]);
  });

  it("tidak ada tanda bahaya bila skrining dilewati", () => {
    expect(detectDangerSigns(readScreening(getter({ ageMonths: "12" })))).toEqual([]);
  });
});
