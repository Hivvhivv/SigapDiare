import { expect, test } from "@playwright/test";

test.describe("Halaman publik dan kontrol akses", () => {
  test("halaman Tanda Bahaya terbuka tanpa login (CLAUDE.md aturan 5)", async ({ page }) => {
    const response = await page.goto("/tanda-bahaya");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveURL(/\/tanda-bahaya$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("Tanda Bahaya dapat dicapai dengan satu klik dari halaman awal", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Bahaya/ }).first().click();
    await expect(page).toHaveURL(/\/tanda-bahaya$/);
  });

  test("halaman responden mengarahkan ke Masuk bila belum login", async ({ page }) => {
    await page.goto("/beranda");
    await expect(page).toHaveURL(/\/masuk\?next=%2Fberanda/);
  });

  test("panel admin mengarahkan ke Login Admin bila belum login", async ({ page }) => {
    await page.goto("/admin/responden");
    await expect(page).toHaveURL(/\/admin\/masuk$/);
  });

  test("tautan Login Admin ada di bawah footer", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Login Admin" }).click();
    await expect(page).toHaveURL(/\/admin\/masuk$/);
  });
});
