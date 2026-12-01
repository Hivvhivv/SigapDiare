import { defineConfig, devices } from "@playwright/test";

// Uji E2E terhadap build produksi + MongoDB sementara (scripts/e2e-server.mjs).
// Jalankan `npm run build` dulu bila kode berubah; `npm run test:e2e` melakukannya otomatis.
const PORT = process.env.E2E_PORT ?? "3100";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1, // rate limit pendaftaran/login disimpan di memori server, jadi uji berjalan berurutan
  retries: 0,
  reporter: [["list"]],
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "id-ID",
    timezoneId: "Asia/Jakarta",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } }, testMatch: /desktop\.spec\.ts/ },
  ],
  webServer: {
    command: "node scripts/e2e-server.mjs",
    url: `http://localhost:${PORT}/tanda-bahaya`,
    timeout: 180_000,
    reuseExistingServer: false,
    stdout: "pipe",
    env: { E2E_PORT: PORT },
  },
});
