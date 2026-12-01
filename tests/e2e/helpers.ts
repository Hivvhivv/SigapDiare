import { expect, type Page } from "@playwright/test";

// Harus sama dengan E2E_ADMIN di scripts/e2e-server.mjs (akun seed database uji, bukan akun sungguhan).
export const E2E_ADMIN = { email: "e2e-admin@sigapdiare.test", password: "e2e-password-rahasia" };

/** DangerAlert saja (Next.js juga punya route announcer ber-role alert yang selalu ada). */
export function dangerAlert(page: Page) {
  return page.getByRole("alert").filter({ hasText: /Tanda Bahaya|Segera Bawa Anak/ });
}

/** Nomor HP acak yang valid (08 + 10 angka) agar setiap uji memakai akun baru. */
export function randomPhone() {
  return `0812${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`;
}

/** Tanggal lahir YYYY-MM-DD untuk anak berusia `months` bulan. */
export function birthDateForAge(months: number) {
  const date = new Date();
  date.setMonth(date.getMonth() - months);
  date.setDate(Math.min(date.getDate(), 28));
  return date.toISOString().slice(0, 10);
}

/** Daftar → kode akses tampil → isi profil anak → Beranda. Mengembalikan kode akses. */
export async function registerRespondent(page: Page, { name, phone = randomPhone(), child = "Arka", ageMonths = 18 }: { name: string; phone?: string; child?: string; ageMonths?: number }) {
  await page.goto("/daftar");
  await page.getByLabel("Nama Lengkap").fill(name);
  await page.getByLabel("Nomor HP").fill(phone);
  await page.getByRole("checkbox", { name: /Saya menyetujui/ }).check();
  await page.getByRole("button", { name: "Daftar & Dapatkan Kode Akses" }).click();

  await expect(page.getByRole("heading", { name: "Pendaftaran Berhasil!" })).toBeVisible();
  const code = (await page.getByText(/^\d{4}-\d{4}$/).textContent())?.trim() ?? "";
  expect(code).toMatch(/^\d{4}-\d{4}$/);

  await page.getByRole("checkbox", { name: "Saya sudah menyimpan kode akses" }).check();
  await page.getByRole("link", { name: "Lanjut Isi Profil Anak" }).click();
  await page.getByLabel("Nama Panggilan Anak").fill(child);
  await page.getByLabel("Tanggal Lahir").fill(birthDateForAge(ageMonths));
  await page.getByText("Laki-laki", { exact: true }).click();
  await page.getByRole("button", { name: "Simpan Profil Anak" }).click();
  await expect(page).toHaveURL(/\/beranda/);
  return { code, phone };
}

export async function login(page: Page, code: string) {
  await page.goto("/masuk");
  await page.getByLabel("Kode Akses").fill(code);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/beranda/);
}

export async function logout(page: Page) {
  await page.goto("/profil");
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page).not.toHaveURL(/\/profil/);
}

export async function loginAdmin(page: Page) {
  await page.goto("/admin/masuk");
  await page.getByLabel("Email").fill(E2E_ADMIN.email);
  await page.getByLabel("Password", { exact: true }).fill(E2E_ADMIN.password);
  await page.getByRole("button", { name: "Masuk sebagai Admin" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
