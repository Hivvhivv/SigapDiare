import { expect, test } from "@playwright/test";
import { loginAdmin, registerRespondent } from "./helpers";

test.describe("Privasi data", () => {
  test("responden tidak dapat membuka catatan diare milik akun lain (IDOR)", async ({ browser }) => {
    const owner = await browser.newPage();
    await registerRespondent(owner, { name: "Pemilik Catatan" });
    await owner.goto("/fitur/pelacak/catat");
    await owner.getByRole("spinbutton", { name: "Berapa kali BAB?" }).fill("2");
    await owner.getByText("Lembek", { exact: true }).click();
    await owner.getByRole("button", { name: "Simpan Catatan" }).click();
    await expect(owner).toHaveURL(/tersimpan=/);
    const entryId = new URL(owner.url()).searchParams.get("tersimpan");
    expect(entryId).toMatch(/^[a-f0-9]{24}$/);
    // Pemilik sendiri bisa membuka catatannya.
    expect((await owner.goto(`/fitur/pelacak/${entryId}`))?.status()).toBe(200);
    await owner.close();

    const stranger = await browser.newPage();
    await registerRespondent(stranger, { name: "Orang Lain" });
    expect((await stranger.goto(`/fitur/pelacak/${entryId}`))?.status()).toBe(404);
    await stranger.close();
  });
});

test.describe("Admin", () => {
  test("admin melihat responden beserta kode aksesnya; laporan tidak memuat identitas", async ({ browser }) => {
    const respondent = await browser.newPage();
    const { code } = await registerRespondent(respondent, { name: "Responden Untuk Admin" });
    await respondent.close();

    const admin = await browser.newPage();
    await loginAdmin(admin);
    await admin.goto("/admin/responden");
    // Tabel (desktop) dan daftar (HP) sama-sama ada di DOM; periksa yang terlihat.
    await expect(admin.getByText("Responden Untuk Admin").filter({ visible: true })).toBeVisible();
    await expect(admin.getByText(code).filter({ visible: true })).toBeVisible();

    await admin.goto("/admin/laporan");
    await expect(admin.getByRole("link", { name: "7 hari terakhir" })).toHaveAttribute("aria-current", "page");
    await expect(admin.getByText("Responden Untuk Admin")).toHaveCount(0);
    await expect(admin.getByText(code)).toHaveCount(0);

    // Membuka daftar responden tercatat di audit log.
    await admin.goto("/admin/audit");
    await expect(admin.getByText(/Membuka daftar responden/).first()).toBeVisible();
    await admin.close();
  });

  test("item checklist umum yang diterbitkan admin muncul di beranda responden", async ({ browser }) => {
    const admin = await browser.newPage();
    await loginAdmin(admin);
    await admin.goto("/admin/checklist/baru");
    await admin.getByLabel("Teks item").fill("Mengganti air minum anak setiap pagi");
    await admin.getByRole("button", { name: "Simpan sebagai Draft" }).click();
    await expect(admin).toHaveURL(/\/admin\/checklist\/[a-f0-9]{24}$/);
    await admin.getByRole("button", { name: "Terbitkan" }).click();
    await expect(admin.getByText("Tampil ke responden.")).toBeVisible();
    await admin.close();

    const respondent = await browser.newPage();
    await registerRespondent(respondent, { name: "Pengguna Checklist" });
    await expect(respondent.getByText("Mengganti air minum anak setiap pagi")).toBeVisible();
    await respondent.close();
  });

  test("item checklist klinis tidak dapat diterbitkan tanpa persetujuan peninjau klinis", async ({ page }) => {
    await loginAdmin(page);
    await page.goto("/admin/checklist/baru");
    await page.getByLabel("Teks item").fill("Memberi zinc sesuai anjuran tenaga kesehatan");
    await page.getByLabel("Kelompok").selectOption("EPISODE");
    await page.getByLabel("Jenis konten").selectOption("CLINICAL");
    await page.getByRole("button", { name: "Simpan sebagai Draft" }).click();
    await page.getByRole("button", { name: "Ajukan untuk Ditinjau" }).click();
    await expect(page.getByText(/Hanya admin dengan tanda Peninjau Klinis/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Terbitkan" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Setujui sebagai Peninjau Klinis" })).toHaveCount(0);
  });
});
