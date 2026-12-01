import { expect, test } from "@playwright/test";
import { birthDateForAge, login, logout, registerRespondent } from "./helpers";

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

    // Responden tidak dapat membuka panel admin (digabung di sini: pendaftaran dibatasi 10 per IP per jam).
    expect((await page.goto("/admin/responden"))?.status()).toBe(404);

    // Profil anak: tambah, ubah (nama + avatar), hapus (CHILD-03..05).
    await page.goto("/onboarding/anak");
    await page.getByLabel("Nama Panggilan Anak").fill("Sela");
    await page.getByLabel("Tanggal Lahir").fill(birthDateForAge(30));
    await page.getByText("Perempuan", { exact: true }).click();
    await page.getByRole("button", { name: "Simpan Profil Anak" }).click();
    await expect(page).toHaveURL(/\/beranda/);

    await page.goto("/profil/anak");
    await page.getByRole("link", { name: "Ubah profil Sela" }).click();
    await page.getByLabel("Nama Panggilan Anak").fill("Selia");
    await page.getByText("Kura-kura", { exact: true }).click();
    await page.getByRole("button", { name: "Simpan Perubahan" }).click();
    await expect(page.getByText("Profil anak tersimpan.")).toBeVisible();
    await expect(page.getByText("Avatar Kura-kura")).toBeAttached();

    await page.getByRole("link", { name: "Ubah profil Selia" }).click();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Hapus Profil Anak" }).click();
    await expect(page.getByText("Profil anak sudah dihapus.")).toBeVisible();
    await expect(page.getByText("Selia")).toHaveCount(0);
    await expect(page.getByText("Raka").first()).toBeVisible();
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

});
