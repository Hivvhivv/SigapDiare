import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { loginAdmin, registerRespondent } from "./helpers";

// WCAG 2.1 AA (PRD §10) pada halaman utama, dicek otomatis dengan axe-core.
// Catatan: axe hanya menangkap sebagian masalah aksesibilitas; uji manual pembaca layar tetap perlu.
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function audit(page: Page, path: string) {
  await page.goto(path);
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return violations.map((v) => `${path} · ${v.id} (${v.impact}) ×${v.nodes.length}: ${v.help} → ${v.nodes[0]?.target.join(" ")}`);
}

test("halaman publik lolos WCAG 2.1 AA", async ({ page }) => {
  const found: string[] = [];
  for (const path of ["/", "/tanda-bahaya", "/masuk", "/daftar", "/lupa-kode", "/kebijakan-privasi", "/admin/masuk", "/admin/lupa-password"]) {
    found.push(...(await audit(page, path)));
  }
  expect(found, found.join(String.fromCharCode(10))).toEqual([]);
});

test("halaman responden lolos WCAG 2.1 AA", async ({ page }) => {
  await registerRespondent(page, { name: "Uji Aksesibilitas" });
  const found: string[] = [];
  for (const path of [
    "/beranda",
    "/edukasi",
    "/fitur",
    "/fitur/pelacak",
    "/fitur/pelacak/catat",
    "/fitur/pelacak/ringkasan",
    "/fitur/checklist",
    "/fitur/pengingat",
    "/fitur/pengingat/baru",
    "/fitur/panduan-takaran",
    "/evaluasi",
    "/faq",
    "/profil",
    "/profil/anak",
    "/onboarding/anak",
    "/profil/akun",
  ]) {
    found.push(...(await audit(page, path)));
  }
  expect(found, found.join(String.fromCharCode(10))).toEqual([]);
});

test("halaman admin lolos WCAG 2.1 AA", async ({ page }) => {
  await loginAdmin(page);
  const found: string[] = [];
  for (const path of ["/admin", "/admin/responden", "/admin/laporan", "/admin/edukasi", "/admin/checklist", "/admin/panduan", "/admin/faq", "/admin/evaluasi", "/admin/audit"]) {
    found.push(...(await audit(page, path)));
  }
  expect(found, found.join(String.fromCharCode(10))).toEqual([]);
});
