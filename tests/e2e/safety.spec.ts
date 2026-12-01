import { expect, test } from "@playwright/test";
import { dangerAlert, login, registerRespondent } from "./helpers";

// Aturan keselamatan medis (CLAUDE.md): tanda bahaya mendahului segalanya, tidak ada takaran bawaan.
// Layar terkecil yang didukung (PRD §10). Peringatan dulu menempel setinggi ~490 px dan menutupi tombol Simpan.
test.use({ viewport: { width: 360, height: 640 } });

test.describe("Keselamatan: tanda bahaya", () => {
  // Satu akun untuk semua uji di sini (pendaftaran dibatasi 10 per IP per jam).
  let code = "";
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    ({ code } = await registerRespondent(page, { name: "Bunda Keselamatan", child: "Dimas", ageMonths: 14 }));
    await page.close();
  });
  test.beforeEach(async ({ page }) => {
    await login(page, code);
  });

  test("pelacak menampilkan peringatan seketika saat diisi dan setelah disimpan", async ({ page }) => {
    await page.goto("/fitur/pelacak/catat");
    await page.getByRole("spinbutton", { name: "Berapa kali BAB?" }).fill("4");
    await page.getByText("Cair", { exact: true }).click();
    await expect(dangerAlert(page)).toHaveCount(0);

    await page.getByText("Tidak mau / tidak bisa minum").click();
    // Sebelum disimpan (TRACK-01).
    await expect(dangerAlert(page)).toBeVisible();
    await expect(dangerAlert(page)).toContainText("tidak mampu minum atau menyusu");

    await page.getByRole("button", { name: "Simpan Catatan" }).click();
    // Setelah disimpan (TRACK-05).
    await expect(page).toHaveURL(/\/fitur\/pelacak\?tersimpan=/);
    await expect(dangerAlert(page)).toBeVisible();
  });

  test("panduan takaran berhenti saat ada tanda bahaya", async ({ page }) => {
    await page.goto("/fitur/panduan-takaran");
    await expect(page.getByText(/bukan alat diagnosis/)).toBeVisible();
    await page.getByText("Mata tampak cekung").click();
    await expect(dangerAlert(page)).toBeVisible();
    await expect(page.getByRole("button", { name: "Lihat Panduan" })).toHaveCount(0);
    await expect(page.getByText(/Panduan takaran tidak ditampilkan/)).toBeVisible();
  });

  test("tanpa panduan yang disetujui, tampil anjuran konsultasi (bukan nilai bawaan)", async ({ page }) => {
    await page.goto("/fitur/panduan-takaran");
    await expect(page.getByLabel("Usia (bulan)")).toHaveValue("14");
    await page.getByRole("button", { name: "Lihat Panduan" }).click();
    await expect(page.getByText(/Panduan untuk usia ini belum tersedia/).first()).toBeVisible();
    await expect(page.getByText(/\d+\s*(ml|mg|sachet|tablet)\b/i)).toHaveCount(0);
  });
});
