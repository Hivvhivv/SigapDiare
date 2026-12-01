import { expect, test } from "@playwright/test";
import { login, logout, registerRespondent } from "./helpers";

test.describe("Akun responden (AUTH-02..04, AUTH-09)", () => {
  test("daftar → kode akses tampil → profil anak → keluar → masuk lagi dengan kode", async ({ page }) => {
    const { code } = await registerRespondent(page, { name: "Siti Uji Coba", child: "Raka" });
    await expect(page.getByText("Raka").first()).toBeVisible();

    await logout(page);
    await login(page, code);
    await expect(page.getByText("Raka").first()).toBeVisible();

    // Kode akses dapat dilihat kembali di Profil (AUTH-06).
    await page.goto("/profil");
    await expect(page.getByRole("heading", { name: "Kode Akses" })).toBeVisible();
  });

  test("nomor HP yang sudah terdaftar ditolak", async ({ page, browser }) => {
    const { phone } = await registerRespondent(page, { name: "Pemilik Nomor" });

    const other = await browser.newPage();
    await other.goto("/daftar");
    await other.getByLabel("Nama Lengkap").fill("Orang Lain");
    await other.getByLabel("Nomor HP").fill(phone);
    await other.getByRole("checkbox", { name: /Saya menyetujui/ }).check();
    await other.getByRole("button", { name: "Daftar & Dapatkan Kode Akses" }).click();
    await expect(other.getByText(/Nomor HP ini sudah terdaftar/)).toBeVisible();
    await other.close();
  });

  test("kode akses salah ditolak", async ({ page }) => {
    await page.goto("/masuk");
    await page.getByLabel("Kode Akses").fill("0000-0000");
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(page.getByText(/Kode akses tidak ditemukan/)).toBeVisible();
  });

  test("responden tidak dapat membuka panel admin", async ({ page }) => {
    await registerRespondent(page, { name: "Bukan Admin" });
    const response = await page.goto("/admin/responden");
    expect(response?.status()).toBe(404);
  });
});
