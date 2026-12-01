// Server untuk uji E2E (Playwright): MongoDB sementara di memori + build produksi Next di port E2E_PORT.
// Database pengembangan/Atlas di .env TIDAK disentuh: DATABASE_URL ditimpa untuk semua proses di bawah ini.
// Dijalankan otomatis oleh `npm run test:e2e` (lihat playwright.config.ts).
import { spawn } from "node:child_process";
import { MongoMemoryReplSet } from "mongodb-memory-server";

// Harus sama dengan E2E_ADMIN di tests/e2e/helpers.ts.
const E2E_ADMIN = { email: "e2e-admin@sigapdiare.test", password: "e2e-password-rahasia" };
const port = process.env.E2E_PORT ?? "3100";

const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
const env = {
  ...process.env,
  DATABASE_URL: replSet.getUri("sigap_diare_e2e"),
  ADMIN_SEED_EMAIL: E2E_ADMIN.email,
  ADMIN_SEED_PASSWORD: E2E_ADMIN.password,
  APP_URL: `http://localhost:${port}`,
  // Web push tidak diuji di E2E; cron tidak dipanggil.
  CRON_SECRET: "",
};

// Asinkron, bukan spawnSync: proses ini juga menampung mongod (mongodb-memory-server) dan harus tetap
// membaca log-nya. Event loop yang terblokir membuat mongod ikut tertahan (deadlock).
function run(command) {
  return new Promise((resolve) => {
    spawn(command, { env, stdio: "inherit", shell: true }).on("exit", (code) => {
      if (code === 0) return resolve();
      console.error(`Gagal: ${command}`);
      process.exit(1);
    });
  });
}

await run("npx prisma db push --skip-generate");
await run("npx tsx prisma/indexes.ts");
await run("npx tsx prisma/seed.ts");

const server = spawn(`npx next start -p ${port}`, { env, stdio: "inherit", shell: true });

async function shutdown() {
  server.kill();
  await replSet.stop();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
server.on("exit", async (code) => {
  await replSet.stop();
  process.exit(code ?? 0);
});
