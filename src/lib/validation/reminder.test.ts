import { describe, expect, it } from "vitest";
import { parseReminderForm } from "./reminder";

const now = new Date("2026-12-01T05:00:00Z"); // 12.00 WIB
const base = { title: "Cuci tangan pakai sabun", description: "Sebelum makan\r\ndan setelah ganti popok", date: "2026-12-01", time: "18:30", repeat: "ONCE" };

describe("parseReminderForm", () => {
  it("membaca tanggal & jam sebagai WIB dan merapikan keterangan", () => {
    expect(parseReminderForm(base, now)).toEqual({
      ok: true,
      data: {
        title: base.title,
        description: "Sebelum makan\ndan setelah ganti popok",
        dueAt: new Date("2026-12-01T11:30:00Z"),
        repeat: "ONCE",
      },
    });
  });

  it("keterangan kosong disimpan sebagai null", () => {
    const result = parseReminderForm({ ...base, description: "  " }, now);
    expect(result.ok && result.data.description).toBeNull();
  });

  it("menolak pengingat sekali yang waktunya sudah lewat", () => {
    const result = parseReminderForm({ ...base, time: "08:00" }, now);
    expect(result.ok || result.errors.date?.[0]).toMatch(/sudah lewat/);
  });

  it("pengingat harian dengan jam yang sudah lewat dimulai besok", () => {
    const result = parseReminderForm({ ...base, time: "08:00", repeat: "DAILY" }, now);
    expect(result.ok && result.data.dueAt).toEqual(new Date("2026-12-02T01:00:00Z"));
  });

  it("menolak isian kosong, format salah, dan pengulangan tak dikenal", () => {
    const result = parseReminderForm({ title: "Ab", description: "", date: "01/12/2026", time: "", repeat: "WEEKLY" }, now);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["date", "repeat", "time", "title"]);
  });

  it("menolak tanggal yang tidak ada di kalender", () => {
    expect(parseReminderForm({ ...base, date: "2026-13-40" }, now).ok).toBe(false);
  });
});
