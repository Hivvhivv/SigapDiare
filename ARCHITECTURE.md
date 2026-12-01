# ARCHITECTURE.md: SIGAP DIARE

Dokumen ini menjelaskan arsitektur teknis SIGAP DIARE: stack, struktur kode, model data, autentikasi, mesin keselamatan, alur konten, evaluasi penelitian, notifikasi, keamanan, dan deployment. Kebutuhan produk ada di [PRD.md](PRD.md); design system di [DESIGN.md](DESIGN.md).

---

## 1. Prinsip Arsitektur

1. **Satu aplikasi, satu database.** Monolit Next.js (user + admin) cukup untuk skala penelitian dan mudah dirawat tim kecil.
2. **Keselamatan sebagai kode yang dapat diuji.** Logika tanda bahaya berupa fungsi murni dengan unit test, terpisah dari UI.
3. **Konten klinis sebagai data yang disetujui.** Takaran dan materi klinis tinggal di database dengan alur persetujuan, bukan di kode.
4. **Privasi sejak rancangan.** Data identitas, data anak, dan data evaluasi dipisahkan; setiap akses data di-scope ke pemilik.
5. **Server-first.** Render di server, JavaScript client seminimal mungkin agar cepat di HP kelas menengah dan jaringan 4G.

## 2. Stack

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript strict | SSR/RSC cepat di mobile, satu codebase untuk user + admin, Server Actions untuk form |
| Styling | Tailwind CSS v4 | Token design system di `@theme` (DESIGN.md §12) |
| Komponen | Komponen sendiri; elemen native (`<details>`, `<dialog>`) untuk accordion/menu; Radix bila perlu nanti | Ringan, aksesibel, gaya penuh di tangan kita |
| Ikon | `lucide-react` | Tree-shakable, gaya membulat mirip referensi; Material Symbols butuh loader SVG tambahan |
| Form | Server Actions + `useActionState` + Zod 4 | Validasi di server, tanpa library form di client |
| Database | MongoDB 7+ dalam mode replica set (MongoDB Atlas untuk produksi; `npm run db:local` untuk pengembangan) | Pilihan tim proyek (ADR 011); dokumen fleksibel untuk blok konten |
| ORM | Prisma 6.19 (`prisma-client-js`, `prisma db push`) | Type-safe; Prisma 7 belum mendukung MongoDB |
| Auth | Buatan sendiri: session database + cookie, scrypt untuk password admin, HMAC + AES-GCM untuk kode akses (`node:crypto`) | Responden tidak punya email, sedangkan library auth umumnya mewajibkan email (ADR 006) |
| Email | Resend atau SMTP (Nodemailer) | Hanya untuk reset password admin (responden tidak memakai email) |
| Upload | Penyimpanan objek kompatibel S3 (Cloudflare R2 / Supabase Storage / MinIO) | Ilustrasi materi diunggah admin |
| Push | Web Push (VAPID) + service worker | Pengingat tanpa biaya SMS |
| Job terjadwal | Cron endpoint (Vercel Cron) atau worker `node-cron` di VPS | Pemrosesan pengingat, pembersihan data |
| Chart | Recharts (atau SVG sederhana) | Grafik frekuensi BAB |
| Test | Vitest, Testing Library, Playwright | Unit, komponen, e2e |
| Kualitas | ESLint, Prettier, TypeScript `--noEmit`, Husky + lint-staged | |

## 3. Gambaran Sistem

```
                ┌────────────────────────────────────────────┐
  Browser       │  Next.js App                               │
  (HP/Laptop)   │                                            │
  ─────────────▶│  proxy.ts  (cek cookie sesi, redirect)     │
  HTTPS         │       │                                    │
                │       ▼                                    │
                │  app/(public)  app/(app)  app/admin        │
                │   RSC pages + Server Actions + Route API   │
                │       │                                    │
                │       ▼                                    │
                │  src/server/  (services, repositories)     │
                │       │            │             │         │
                │  lib/safety   lib/validation  lib/auth     │
                └───────┼────────────┼─────────────┼─────────┘
                        ▼            ▼             ▼
                  MongoDB      Object Storage   Email provider
                  (Prisma)     (ilustrasi)      (reset admin)
                        ▲
                        │  Cron: /api/cron/reminders  → Web Push
                        │        /api/cron/retention  → anonimisasi
```

## 4. Struktur Folder

```
sigap-diare/
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/
│  └─ seed.ts                 # materi, FAQ, item checklist, admin dev (tanpa angka dosis)
├─ public/
│  ├─ illustrations/          # ilustrasi bawaan
│  ├─ sw.js                   # service worker (push)
│  └─ manifest.webmanifest
├─ src/
│  ├─ app/
│  │  ├─ (public)/            # tanpa login
│  │  │  ├─ page.tsx          # landing
│  │  │  ├─ masuk/            # login responden dengan kode akses
│  │  │  ├─ daftar/  daftar/berhasil/  lupa-kode/
│  │  │  ├─ tanda-bahaya/     # SELALU publik
│  │  │  └─ kebijakan-privasi/
│  │  ├─ (app)/               # wajib login (role USER/ADMIN)
│  │  │  ├─ layout.tsx        # header + bottom nav
│  │  │  ├─ beranda/
│  │  │  ├─ edukasi/[topic]/[lesson]/
│  │  │  ├─ fitur/
│  │  │  │  ├─ panduan-takaran/  checklist/  pelacak/  pengingat/
│  │  │  ├─ evaluasi/[phase]/
│  │  │  ├─ faq/
│  │  │  └─ profil/  profil/akun/  profil/anak/[id]/  profil/hapus-akun/  onboarding/anak/
│  │  ├─ admin/
│  │  │  ├─ masuk/  lupa-password/   # publik: login email + password
│  │  │  └─ (panel)/          # wajib role ADMIN
│  │  │     ├─ page.tsx       # dashboard
│  │  │     ├─ edukasi/  panduan/  checklist/  faq/  evaluasi/
│  │  │     ├─ responden/     # daftar responden + kode akses
│  │  │     ├─ laporan/  pengaturan/  pengaturan/admin/  audit/
│  │  └─ api/
│  │     ├─ cron/reminders/   # dilindungi CRON_SECRET
│  │     ├─ cron/retention/
│  │     └─ push/subscribe/
│  ├─ components/
│  │  ├─ ui/                  # Button, Card, Field, Accordion, ...
│  │  ├─ safety/              # DangerAlert, DangerBanner, Disclaimer
│  │  ├─ layout/              # Header, BottomNav, BackLink
│  │  └─ features/            # komponen per fitur
│  ├─ content/copy/           # teks UI statis Bahasa Indonesia
│  ├─ lib/
│  │  ├─ auth/                # access-code.ts (generate, HMAC, AES-GCM), password.ts (scrypt)
│  │  ├─ safety/danger-signs.ts   (+ danger-signs.test.ts)
│  │  ├─ validation/          # skema Zod
│  │  ├─ dates.ts             # zona waktu, usia anak
│  │  └─ utils.ts
│  ├─ server/
│  │  ├─ db.ts                # Prisma client singleton
│  │  ├─ guards.ts            # requireUser, requireAdmin, requireChildOwnership
│  │  ├─ actions/             # Server Actions (mutasi)
│  │  ├─ queries/             # pembacaan data untuk RSC
│  │  └─ services/            # push, email, storage, audit, reports
│  └─ proxy.ts               # pengganti middleware.ts di Next.js 16
├─ tests/e2e/
└─ docs/adr/                  # Architecture Decision Records
```

## 5. Routing dan Kontrol Akses

| Grup | Route | Akses |
|---|---|---|
| Publik | `/`, `/masuk`, `/daftar`, `/daftar/berhasil`, `/lupa-kode`, `/kebijakan-privasi`, **`/tanda-bahaya`**, `/admin/masuk`, `/admin/lupa-password` | Semua orang |
| Responden | `/beranda`, `/edukasi/**`, `/fitur/**`, `/evaluasi/**`, `/faq`, `/profil/**`, `/onboarding/**` | Login dengan kode akses |
| Admin | `/admin/**` (kecuali halaman masuk) | Role `ADMIN`, login email + password |
| Admin klinis | Aksi "Setujui" pada konten klinis | `ADMIN` + `isClinicalReviewer` |

`src/proxy.ts` (hanya memeriksa ada/tidaknya cookie, tanpa database):

1. Daftar route publik di-whitelist secara eksplisit (termasuk `/tanda-bahaya` dan `/admin/masuk`).
2. Tanpa session: route responden → `/masuk?next=…`; route admin → `/admin/masuk`.
3. Responden tanpa profil anak → `/onboarding/anak` (kecuali route profil/logout).
4. `/admin/**` dengan session non-admin → 404.

Proxy hanya pemeriksaan awal. **Setiap halaman, Server Action, dan query tetap memanggil guard di server** (`requireRespondent`, `requireAdmin`, `requireChildOwnership` di `src/server/guards.ts`), karena proxy dapat dilewati.

## 6. Autentikasi

Dua mekanisme login, satu sistem session (`src/server/session.ts`): token acak 32 byte di cookie `sd_session` (`HttpOnly`, `Secure` di produksi, `SameSite=Lax`); tabel `Session` hanya menyimpan hash SHA-256 token. Sesi yang kedaluwarsa atau milik akun nonaktif ditolak.

| | Responden | Admin |
|---|---|---|
| Halaman | `/masuk` | `/admin/masuk` (tautan "Login Admin" di bawah footer) |
| Kredensial | Kode akses | Email + password |
| Pendaftaran | Mandiri di `/daftar` (nama + nomor HP); kode akses tampil di layar setelah daftar | Admin pertama lewat `npm run db:seed` (`ADMIN_SEED_EMAIL`/`ADMIN_SEED_PASSWORD`); tidak ada pendaftaran publik |
| Pemulihan | Lewat admin (halaman Lupa Kode → WhatsApp admin) | Reset password lewat email |
| Masa session | 30 hari, rolling refresh | 8 jam |

### 6.1 Registrasi responden

1. `/daftar`: nama, nomor HP, persetujuan privasi → Server Action `registerRespondent`. Nomor HP dinormalisasi ke E.164 (`+628…`); nomor yang sudah terdaftar ditolak.
2. Dalam satu transaksi: buat `User` (role `USER`), `Consent`, `Participant` (kode responden), dan kode akses baru.
3. Buat session langsung, lalu redirect ke `/daftar/berhasil`, yang mendekripsi `accessCodeEnc` milik pengguna yang sedang login dan menampilkannya (kode yang sama juga bisa dilihat lagi di Profil).
4. Lanjut ke `/onboarding/anak`.

Tidak ada verifikasi nomor HP dan tidak ada OTP (keputusan final, PRD Q9). Nomor HP dipakai sebagai kontak dan untuk pencarian oleh admin saat responden lupa kode.

Akun responden hanya dibuat lewat `/daftar`; tidak ada endpoint admin untuk membuat responden.

### 6.2 Kode akses

- Dibuat dengan CSPRNG (`crypto.randomInt`): **8 angka** (10⁸ kombinasi, boleh diawali 0), sesuai permintaan tim agar mudah diketik ibu. Ditampilkan sebagai `1234-5678`.
- Normalisasi input: buang spasi dan tanda hubung; selain 8 angka ditolak.
- Karena ruang kodenya lebih kecil daripada kode huruf+angka, rate limit login adalah pertahanan utama terhadap tebakan beruntun. Bila jumlah responden besar atau website dibuka luas, pertimbangkan rate limit global/Redis dan pemantauan lonjakan login gagal.
- Penyimpanan (`src/lib/auth/access-code.ts`):
  - `accessCodeHash` = HMAC-SHA256(kode, `ACCESS_CODE_PEPPER`), unique index, dipakai untuk mencari pengguna saat login.
  - `accessCodeEnc` = AES-256-GCM(kode, `ACCESS_CODE_ENC_KEY`), didekripsi di server hanya untuk pemilik (halaman profil) dan role `ADMIN`.
  - Kode mentah tidak pernah disimpan atau di-log.
- Login: Server Action `loginWithAccessCode` (`src/server/actions/auth.ts`). Alurnya: normalisasi → HMAC → cari `User` role `USER` → tolak bila `banned` → buat session.
- Rate limit: 5 percobaan gagal per 15 menit per IP. Ada juga ambang global kegagalan per menit yang memicu peringatan di dashboard admin sebagai indikasi brute force.
- Buat ulang kode (oleh admin, atau oleh pemilik dari profil): hash dan enc diganti, `accessCodeIssuedAt` diperbarui, semua session milik pengguna dicabut, dan aksi dicatat di `AuditLog`.
- Lupa kode (`/lupa-kode`): halaman statis dengan tautan WhatsApp ke admin (nomor dari `SiteSetting` `support.whatsapp`, diatur Super Admin di `/admin/pengaturan`).
- Pengaturan Website (`/admin/pengaturan`, **khusus Super Admin** karena nomor WA adalah jalur meminta kode akses): `support.whatsapp` (format wa.me `628…`), `support.contact` (teks kontak bantuan, tampil di Lupa Kode dan Tanya Jawab), `privacy.policy` (`{ version, body: blok konten, updatedAt }`; teks bawaan di `src/content/copy/privacy.ts`). `Consent.policyVersion` saat registrasi diambil dari versi yang berlaku; isi kebijakan yang berubah wajib disertai versi baru. Audit log hanya mencatat nama pengaturan yang berubah, bukan nilainya. Admin mencari responden berdasarkan nomor HP di `/admin/responden`, memastikan identitas (misalnya pesan berasal dari nomor terdaftar), lalu memberikan kode yang ada atau membuat ulang kode. **Tidak ada endpoint publik yang mengembalikan kode akses.**

### 6.3 Admin

- Email + password; hash scrypt (`src/lib/auth/password.ts`), minimal 12 karakter. Saat email tidak terdaftar tetap dijalankan verifikasi terhadap hash palsu agar waktu respons sama.
- Tiga role (`Role` enum): `USER` (responden), `ADMIN`, `SUPER_ADMIN`. Aturan di `src/lib/auth/roles.ts` (`isStaff`, `canManageAdmins`, `adminChangeError`, beserta unit test). Guard: `requireAdmin()` untuk ADMIN & SUPER_ADMIN, `requireSuperAdmin()` untuk Kelola Admin.
- Super Admin pertama dibuat oleh `npm run db:seed` (`ADMIN_SEED_EMAIL`/`ADMIN_SEED_PASSWORD`; akun lama ber-role ADMIN dengan email itu dinaikkan). Admin berikutnya ditambahkan Super Admin di `/admin/admin` dengan password sementara (14 karakter acak, tampil sekali) dan `mustChangePassword = true`.
- Admin dengan `mustChangePassword` diarahkan ke `/admin/akun` oleh `requireAdmin()` sampai password diganti. Mengganti password mencabut semua sesi lalu membuat sesi baru. Reset password oleh Super Admin mencabut semua sesi target.
- Aturan: Super Admin tidak dapat menonaktifkan/menurunkan dirinya sendiri, dan harus selalu ada minimal satu Super Admin aktif.
- Rate limit login admin: 5 percobaan per 15 menit per IP dan per email.
- Lupa password (`/admin/lupa-password`, AUTH-08): jawaban selalu sama terdaftar atau tidak; rate limit 5/jam per IP dan 3/jam per email. Untuk admin aktif dibuat `AdminPasswordReset` (token 32 byte acak, hanya hash SHA-256 disimpan, berlaku 30 menit, sekali pakai, token lama dibatalkan) dan dikirim tautan `${APP_URL}/admin/lupa-password/atur?token=…` lewat `src/server/services/email.ts` (`EMAIL_PROVIDER`: `console` = ditulis ke terminal, hanya di luar produksi; `resend` = Resend API lewat fetch). Tautan dibangun dari `APP_URL`, bukan header Host. Menyimpan password baru mengklaim token secara atomik, mengosongkan `mustChangePassword`, mencabut semua sesi, dan dicatat di audit (`admin.reset_password_request`, `admin.reset_password_email`).

Persetujuan privasi disimpan di `Consent` dengan versi dokumen dan waktu.

## 7. Model Data

Ringkasan skema Prisma (field audit `createdAt`/`updatedAt` ada di semua model, disingkat di sini). Sumber kebenaran adalah `prisma/schema.prisma` (MongoDB); potongan di bawah adalah ringkasan dari rancangan awal. Perbedaan di skema MongoDB yang sebenarnya:

- Semua id `String @id @default(auto()) @map("_id") @db.ObjectId`; tidak ada `@db.Date`/`@db.VarChar`/`Decimal` (`birthDate` & `ChecklistDay.date` disimpan sebagai tengah malam UTC, `weightKg` sebagai `Float`, batas panjang teks di Zod).
- `User.phoneNumber`, `User.email`, `User.accessCodeHash` tanpa `@unique`; keunikannya dijaga partial unique index (`prisma/indexes.ts`, dijalankan oleh `npm run db:push`).
- `Participant.userId` tanpa `@unique` (relasi `User.participants`, selalu satu per responden); nomor `seq` diambil dari model `Counter`, bukan autoincrement.
- `LessonProgress` memakai id sendiri + `@@unique([userId, lessonId])` (MongoDB tidak mendukung id komposit).
- Relasi `onDelete` diemulasikan Prisma.
- `TrackerEntry` juga menyimpan `persistentVomiting`, `sunkenEyes`, `dryMouth` (tanda bahaya yang dilaporkan orang tua) selain `bloodInStool`, `drinkingAbility`, `generalCondition`, `worsening`; semuanya diperiksa `detectDangerSigns` dan hasilnya disimpan di `dangerFlags`. Implementasi: `src/lib/validation/tracker.ts`, `src/server/actions/tracker.ts`, `src/server/queries/tracker.ts`, halaman `/fitur/pelacak/**`.

 Di skema sebenarnya `User` juga punya `passwordHash` (admin), dan ada model `Session` (`tokenHash`, `userId`, `expiresAt`).

```prisma
enum Role { USER ADMIN }
enum Sex { MALE FEMALE }
enum ContentStatus { DRAFT IN_REVIEW APPROVED PUBLISHED ARCHIVED }
enum ContentKind { GENERAL CLINICAL }
enum StoolConsistency { NORMAL SOFT WATERY }
enum DrinkingAbility { NORMAL REDUCED UNABLE }
enum GeneralCondition { ACTIVE FUSSY LETHARGIC }
enum EvalPhase { PRETEST POSTTEST }
enum EvalQuestionType { SCALE CHOICE TEXT }
enum ReminderRepeat { ONCE DAILY }
enum CareLogType { ORALIT FLUID ZINC }
enum ChecklistScope { PREVENTION EPISODE }

// ── Identitas ───────────────────────────────────────────
model User {
  id                 String   @id @default(cuid())
  name               String
  email              String?  @unique   // hanya untuk admin
  emailVerified      Boolean  @default(false)
  phoneNumber        String?  @unique   // wajib untuk responden, E.164 (+628…)
  role               Role     @default(USER)
  isClinicalReviewer Boolean  @default(false)
  banned             Boolean  @default(false)
  // kredensial responden (null untuk admin; password admin di kolom passwordHash)
  accessCodeHash     String?  @unique   // HMAC-SHA256, untuk login
  accessCodeEnc      String?            // AES-256-GCM, untuk ditampilkan ke pemilik & admin
  accessCodeIssuedAt DateTime?
  timezone           String   @default("Asia/Jakarta")
  activeChildId      String?
  lastActiveAt       DateTime?
  children           ChildProfile[]
  consents           Consent[]
  checklistDays      ChecklistDay[]
  reminders          Reminder[]
  pushSubscriptions  PushSubscription[]
  lessonProgress     LessonProgress[]
  participant        Participant?
}

model Consent {
  id            String   @id @default(cuid())
  userId        String
  policyVersion String
  acceptedAt    DateTime @default(now())  user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

// ── Anak & pemantauan ───────────────────────────────────
model ChildProfile {
  id         String   @id @default(cuid())
  userId     String
  nickname   String
  birthDate  DateTime @db.Date
  sex        Sex
  weightKg   Decimal? @db.Decimal(4, 1)
  avatarKey  String?
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  entries    TrackerEntry[]
  episodes   DiarrheaEpisode[]
  @@index([userId])
}

model TrackerEntry {
  id               String            @id @default(cuid())
  childId          String
  episodeId        String?
  recordedAt       DateTime
  stoolCount       Int
  consistency      StoolConsistency
  bloodInStool     Boolean?
  vomitCount       Int?
  drinkingAbility  DrinkingAbility?
  generalCondition GeneralCondition?
  worsening        Boolean?
  notes            String?           @db.VarChar(1000)
  dangerFlags      String[]          // kode tanda bahaya yang terpicu, untuk statistik
  child            ChildProfile      @relation(fields: [childId], references: [id], onDelete: Cascade)
  episode          DiarrheaEpisode?  @relation(fields: [episodeId], references: [id], onDelete: SetNull)
  @@index([childId, recordedAt])
}

model DiarrheaEpisode {             // dimulai & diakhiri manual oleh pengguna
  id              String    @id @default(cuid())
  childId         String
  startedAt       DateTime
  endedAt         DateTime?
  // rencana perawatan: DIISI PENGGUNA sesuai instruksi tenaga kesehatan, bukan dihitung sistem
  zincDays        Int?
  fluidTargetMl   Int?
  instructionNote String?   @db.VarChar(1000)
  child           ChildProfile @relation(fields: [childId], references: [id], onDelete: Cascade)
  entries         TrackerEntry[]
  careLogs        CareLog[]
  @@index([childId, endedAt])
}

model CareLog {                     // pemberian oralit/cairan/zinc yang dicatat ibu
  id        String      @id @default(cuid())
  episodeId String
  type      CareLogType
  amountMl  Int?        // untuk ORALIT/FLUID
  givenAt   DateTime
  episode   DiarrheaEpisode @relation(fields: [episodeId], references: [id], onDelete: Cascade)
  @@index([episodeId, givenAt])
}

model ChecklistItem {
  id        String         @id @default(cuid())
  label     String
  order     Int
  scope     ChecklistScope @default(PREVENTION)  // EPISODE = hanya tampil saat episode aktif
  kind      ContentKind    @default(GENERAL)     // item perawatan = CLINICAL, wajib disetujui
  status    ContentStatus  @default(DRAFT)
  active    Boolean        @default(true)
  approvedById String?                          // wajib terisi untuk item CLINICAL yang terbit
  approvedAt   DateTime?
  publishedAt  DateTime?
}

model ChecklistDay {
  id           String   @id @default(cuid())
  userId       String
  date         DateTime @db.Date      // tanggal lokal pengguna
  checkedItems String[]               // id ChecklistItem
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@unique([userId, date])
}

model Reminder {
  id          String         @id @default(cuid())
  userId      String
  title       String
  description String?        @db.VarChar(500)
  dueAt       DateTime       // UTC
  repeat      ReminderRepeat @default(ONCE)
  active      Boolean        @default(true)
  completedAt DateTime?
  lastSentAt  DateTime?
  user        User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([active, dueAt])
}

model PushSubscription {
  id        String @id @default(cuid())
  userId    String
  endpoint  String @unique
  p256dh    String
  auth      String
  user      User   @relation(fields: [userId], references: [id], onDelete: Cascade)
}

// ── Konten ──────────────────────────────────────────────
model Topic {                       // 4 materi utama
  id           String        @id @default(cuid())
  slug         String        @unique   // mengenal-diare, pencegahan, penanganan, tanda-bahaya
  title        String
  summary      String
  coverKey     String?
  order        Int
  kind         ContentKind   @default(GENERAL)
  status       ContentStatus @default(DRAFT)
  lessons      Lesson[]
}

model Lesson {                      // submateri
  id           String        @id @default(cuid())
  topicId      String
  slug         String
  title        String
  body         Json          // blok: paragraph, image, callout, list, steps
  order        Int
  kind         ContentKind   @default(GENERAL)
  status       ContentStatus @default(DRAFT)
  references   String[]
  reviewedById String?
  approvedById String?
  approvedAt   DateTime?
  publishedAt  DateTime?
  topic        Topic         @relation(fields: [topicId], references: [id])
  @@unique([topicId, slug])
}

model LessonProgress {
  userId      String
  lessonId    String
  completedAt DateTime @default(now())
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@id([userId, lessonId])
}

model GuidanceRule {                // informasi takaran oralit/zinc per kelompok usia
  id            String        @id @default(cuid())
  subject       String        // "ORALIT" | "ZINC"
  minAgeMonths  Int
  maxAgeMonths  Int
  content       Json          // teks takaran & cara pemberian yang DITULIS dan DISETUJUI nakes
  references    String[]
  status        ContentStatus @default(DRAFT)
  approvedById  String?
  approvedAt    DateTime?
}

model FaqItem {
  id        String        @id @default(cuid())
  category  String
  question  String
  answer    String        // markdown terbatas
  order     Int
  kind      ContentKind   @default(GENERAL)
  status    ContentStatus @default(DRAFT)
}

// ── Evaluasi penelitian (terpisah dari identitas) ───────
model Participant {
  id        String   @id @default(cuid())
  code      String   @unique         // kode responden, contoh: R-0042 (BUKAN kode akses)
  userId    String?  @unique         // diputus (null) saat anonimisasi / hapus akun
  user      User?    @relation(fields: [userId], references: [id], onDelete: SetNull)
  attempts  EvalAttempt[]
}

model EvalInstrument {
  id          String     @id @default(cuid())
  phase       EvalPhase
  version     Int
  opensAt     DateTime?
  closesAt    DateTime?
  showResultsAfterClose Boolean @default(false)
  questions   EvalQuestion[]
  @@unique([phase, version])
}

model EvalQuestion {
  id           String           @id @default(cuid())
  instrumentId String
  order        Int
  section      String?          // bagian/dimensi untuk subskor, misal "Pengetahuan", "Sikap"
  type         EvalQuestionType
  prompt       String
  required     Boolean          @default(true)
  points       Int              @default(1)    // bobot CHOICE/TEXT; SCALE memakai nilai skala
  scored       Boolean          @default(true) // false = isian terbuka yang tidak dinilai

  // ── dikirim ke client ──
  options      Json?            // CHOICE: [{id, label}]
  scaleMin     Int?             // SCALE: default 1
  scaleMax     Int?             // SCALE: default 5
  scaleLabels  Json?            // SCALE: {"1": "Sangat Tidak Setuju", ..., "5": "Sangat Setuju"}
  textVariant  String?          // TEXT: "SHORT" | "LONG"

  // ── TIDAK PERNAH dikirim ke client ──
  answerKey    String?          // CHOICE: id opsi benar
  reverseScored Boolean         @default(false) // SCALE: pernyataan negatif
  rubric       String?          // TEXT: contoh jawaban benar / pedoman penilai

  instrument   EvalInstrument   @relation(fields: [instrumentId], references: [id])
  answers      EvalAnswer[]
}

model EvalAttempt {
  id            String    @id @default(cuid())
  participantId String
  instrumentId  String
  startedAt     DateTime  @default(now())
  submittedAt   DateTime?
  autoScore     Int?      // jumlah skor SCALE + CHOICE, dihitung saat submit
  totalScore    Int?      // diisi setelah semua isian yang dinilai sudah dinilai
  sectionScores Json?     // {"Pengetahuan": 12, "Sikap": 38}
  participant   Participant @relation(fields: [participantId], references: [id])
  answers       EvalAnswer[]
  @@unique([participantId, instrumentId])
}

model EvalAnswer {
  id          String    @id @default(cuid())
  attemptId   String
  questionId  String
  optionId    String?   // CHOICE
  scaleValue  Int?      // SCALE (nilai mentah yang dipilih)
  textValue   String?   @db.VarChar(500)  // TEXT
  score       Int?      // null = belum dinilai (TEXT)
  scoredById  String?   // admin penilai isian
  scoredAt    DateTime?
  scoreNote   String?
  attempt     EvalAttempt  @relation(fields: [attemptId], references: [id], onDelete: Cascade)
  question    EvalQuestion @relation(fields: [questionId], references: [id])
  @@unique([attemptId, questionId])
}

// ── Admin & analitik ────────────────────────────────────
model AuditLog {
  id        String   @id @default(cuid())
  actorId   String
  action    String   // content.publish, user.ban, report.export, ...
  target    String
  meta      Json?
  createdAt DateTime @default(now())
}

model ActivityEvent {                // untuk statistik agregat, tanpa isi data kesehatan
  id        String   @id @default(cuid())
  userId    String?
  type      String   // lesson.view, checklist.save, tracker.save, danger.alert_shown
  refId     String?
  createdAt DateTime @default(now())
  @@index([type, createdAt])
}

model SiteSetting {
  key   String @id
  value Json
}
```

Catatan:

- Waktu disimpan dalam UTC; `ChecklistDay.date` disimpan sebagai tanggal lokal pengguna (berdasarkan `User.timezone`).
- Usia anak dihitung dari `birthDate` di `lib/dates.ts`, tidak disimpan.
- Kartu Progres Penanganan di beranda dihitung di `src/server/queries/home.ts` dari `CareLog` dan rencana di `DiarrheaEpisode`: total ml hari ini, hari ke-n zinc (jumlah hari berbeda dengan log `ZINC`), dan pemberian oralit terakhir. Tidak ada label status klinis yang dihitung.
- Hapus akun: `User` dihapus → cascade ke anak, pelacak, checklist, pengingat; `Participant.userId` menjadi null sehingga data evaluasi tetap anonim. Diimplementasikan di `src/server/services/account.ts` (halaman `/profil/hapus-akun`, konfirmasi dengan mengetik HAPUS); `ActivityEvent.userId` ikut diputus (null) agar statistik penggunaan tetap ada tanpa identitas. Nomor HP yang sama dapat mendaftar lagi dan mendapat kode responden baru.
- Profil anak (`/profil/anak`, `/profil/anak/[id]`, CHILD-03..05): validasi bersama di `src/lib/validation/child.ts` (teruji unit; usia 0–59 bulan). Ubah dan hapus selalu lewat `requireChildOwnership`. Hapus anak menghapus catatan diare, episode, dan catatan pemberiannya (cascade Prisma); bila anak itu aktif, anak lain dijadikan aktif, atau pengguna diarahkan ke `/onboarding/anak` bila tidak ada lagi. Avatar = pilihan ilustrasi bawaan (`avatarKey`, ikon di `src/components/child/child-avatar.tsx`, label di `src/content/copy/avatars.ts`); tanpa avatar tampil huruf awal. Unggah foto anak (opsional di PRD) belum dibuat: butuh keputusan penyimpanan file dan menambah data sensitif.
- Ubah data akun (`/profil/akun`, AUTH-11): responden mengubah nama dan nomor HP sendiri; nomor dinormalkan dan dicek unik (juga ditangkap lewat P2002 dari partial unique index). Kode akses dan sesi tidak berubah. Dicatat sebagai `ActivityEvent` `account.update` tanpa nilai lama/baru.
- Riwayat aktivitas di Profil (PROFILE-01, `src/server/queries/profile.ts`) dihitung dari data utama milik pengguna (`LessonProgress`, `ChecklistDay` yang berisi centang, `TrackerEntry`, `EvalAttempt` yang sudah dikirim), bukan dari `ActivityEvent`. Skor kuis tidak ditampilkan di sini.

## 8. Evaluasi dan Data Penelitian

- Saat registrasi, sistem membuat `Participant` dengan kode responden berurutan (`R-0001`; format dapat dikonfigurasi di `SiteSetting`, PRD Q4). Kode responden **bukan** kode akses: kode akses adalah kredensial login, sedangkan kode responden adalah identitas penelitian.
- Query untuk halaman soal memakai `select` eksplisit ke DTO `PublicEvalQuestion` (`id`, `order`, `section`, `type`, `prompt`, `required`, `options`, `scaleMin`, `scaleMax`, `scaleLabels`, `textVariant`). `answerKey`, `reverseScored`, dan `rubric` tidak pernah ikut terkirim.
- Jawaban disimpan otomatis per soal (upsert `EvalAnswer`, debounce 800 ms untuk isian) selama `submittedAt` null. Validasi Zod per tipe: `optionId` harus milik soal, `scaleValue` dalam rentang, `textValue` ≤ 500 karakter.
- Submit: server memvalidasi jendela waktu dan soal wajib, lalu menghitung skor otomatis (`src/server/services/eval-scoring.ts`, fungsi murni + unit test):
  - **SCALE**: `score = reverseScored ? (scaleMin + scaleMax − scaleValue) : scaleValue`.
  - **CHOICE**: `score = optionId === answerKey ? points : 0`.
  - **TEXT**: `score = null` (menunggu penilaian manual); bila `scored = false`, tidak dihitung.
  - `autoScore` dan `sectionScores` sementara disimpan; `submittedAt` diisi dan attempt menjadi read-only.
- Penilaian isian (`/admin/evaluasi/[id]/penilaian`): admin memberi skor 0..`points` per `EvalAnswer`. Saat semua isian yang dinilai pada sebuah attempt sudah terisi, `totalScore` dan `sectionScores` dihitung ulang. Penilai hanya melihat kode responden.
- Instrumen dikunci untuk diedit setelah ada attempt yang masuk (mencegah perubahan soal di tengah pengukuran). Posttest dibuat dengan "Salin dari Pretest" (soal disalin sebagai baris baru dengan id baru).
- Ekspor hasil (`/admin/evaluasi/[id]/ekspor`): CSV lebar, satu baris per responden yang sudah mengirim, pemisah **titik koma** + BOM UTF-8 agar langsung terbaca di Excel berbahasa Indonesia (di SPSS pilih pemisah `;`). Kolom: `kode_responden, fase, versi, mulai, selesai, Q01_jawaban, Q01_skor, …, subskor_<bagian>, skor_otomatis, skor_total`. Untuk SCALE diekspor nilai mentah dan skor (setelah dibalik); untuk CHOICE teks pilihannya. Sel yang diawali `= + - @` diberi tanda kutip satu untuk mencegah formula injection.
- Instrumen yang dikerjakan responden untuk sebuah fase adalah **versi terbaru yang sudah dijadwalkan** (punya waktu buka). Instrumen tanpa waktu buka berstatus draft.
- Pratinjau sebagai responden (`/admin/evaluasi/[id]/pratinjau`, ADMIN-08): `QuizRunner` yang sama dengan prop `preview` (tidak memanggil `saveAnswer`/`submitAttempt`), soal dari `getInstrumentPreview` yang memakai DTO `PublicEvalQuestion` yang sama sehingga kunci/rubrik tidak pernah ikut.
- Implementasi: `src/server/queries/eval.ts` (DTO `PublicEvalQuestion`), `src/server/services/eval.ts` (kirim & hitung ulang skor), `src/server/actions/eval.ts` (responden), `src/server/actions/admin-eval.ts` (admin), `src/components/eval/quiz-runner.tsx`, halaman `/evaluasi`, `/evaluasi/[phase]`, `/admin/evaluasi/**`.
- Posttest hanya dapat dibuka jika attempt pretest sudah submit dan `now()` di dalam jendela posttest.
- Laporan skor membaca `Participant.code` + `EvalAttempt` tanpa join ke `User`. Ekspor CSV skor berisi kode responden, fase, skor, dan waktu, dan tidak pernah berisi kode akses.
- Halaman **Responden** (`/admin/responden`) menampilkan seluruh responden: nama, nomor HP, kode akses (didekripsi di server, hanya untuk role `ADMIN`), kode responden, tanggal daftar, jumlah anak, status pretest/posttest (belum/sedang/selesai), aktivitas terakhir, dan status akun. Skor tidak ditampilkan di halaman ini. Membuka halaman, menyalin, dan membuat ulang kode akses dicatat di `AuditLog`. Ekspor CSV daftar responden (`/admin/responden/ekspor?q=`, ADMIN-09) memuat nama, nomor HP, kode responden, tanggal daftar, jumlah anak, status kuis, aktivitas terakhir, dan status akun, **tanpa kode akses** (kredensial; hanya dilihat/disalin di halaman), dan dicatat di audit (`respondent.export`).

### 8.x Laporan admin (`/admin/laporan`)

- Statistik penggunaan dan Aktivitas Harian per rentang tanggal WIB dari `ActivityEvent`; "responden aktif" = `userId` berbeda yang punya event di rentang itu. Rentang (`parseReportPeriod`): pilihan cepat `?periode=7` (bawaan) | `30` | `semua` (sejak pendaftaran/aktivitas pertama), atau tanggal manual `?dari=&sampai=` yang diutamakan; selalu maks. 366 hari. Kartu statistik, tabel, dan ekspor CSV memakai rentang yang sama.
- Ringkasan evaluasi per kode responden (seluruh waktu): skor total Kuis Awal/Akhir versi terbaru yang dikirim, selisih bila keduanya lengkap, dan jumlah pemakaian (materi dibaca, hari checklist, catatan diare). Akun yang sudah dihapus tetap muncul dengan kodenya, tanpa data pemakaian. Rata-rata hanya statistik deskriptif.
- Ekspor CSV `/admin/laporan/ekspor?jenis=evaluasi|aktivitas` dicatat di audit (`report.export`). Tidak ada nama, nomor HP, atau kode akses di halaman maupun file ekspor. Logika di `src/lib/report/summary.ts` (teruji unit).

## 9. Mesin Keselamatan (Tanda Bahaya)

Lokasi: `src/lib/safety/danger-signs.ts`. Fungsi murni tanpa dependensi database atau UI.

```ts
export type DangerSign =
  | "LETHARGIC"            // sangat lemas atau lesu
  | "UNABLE_TO_DRINK"      // tidak mampu minum/menyusu
  | "SUNKEN_EYES"          // mata cekung
  | "DRY_MOUTH"            // mulut kering
  | "PERSISTENT_VOMITING"  // muntah terus-menerus
  | "BLOOD_IN_STOOL"       // darah dalam tinja
  | "WORSENING";           // kondisi memburuk

export interface DangerInput {
  generalCondition?: "ACTIVE" | "FUSSY" | "LETHARGIC";
  drinkingAbility?: "NORMAL" | "REDUCED" | "UNABLE";
  bloodInStool?: boolean;
  persistentVomiting?: boolean;
  sunkenEyes?: boolean;
  dryMouth?: boolean;
  worsening?: boolean;
}

/** Mengembalikan tanda bahaya yang DILAPORKAN pengguna. Bukan diagnosis. */
export function detectDangerSigns(input: DangerInput): DangerSign[];
```

Aturan penggunaan:

- Dipanggil di server (Server Action pelacak/kalkulator) **dan** di client (umpan balik instan); hasil server adalah sumber kebenaran.
- Kalkulator: jika `detectDangerSigns(...)` tidak kosong → kembalikan `{ kind: "danger", signs }` dan **tidak** membaca `GuidanceRule`.
- Pelacak: catatan tetap disimpan, lalu respons membawa `signs` untuk menampilkan `DangerAlert`; event `danger.alert_shown` dicatat.
- Ringkasan untuk tenaga kesehatan (`/fitur/pelacak/ringkasan`, TRACK-07): halaman siap cetak untuk anak aktif (`?hari=7|14|30`; bawaan sejak awal pemantauan yang berjalan, maks. 30 hari, atau 14 hari). Rekap per hari di `src/lib/tracker/summary.ts` (teruji unit) hanya menjumlahkan data yang dicatat; tidak ada label diagnosis atau penilaian membaik/memburuk. Header, footer, dan navigasi disembunyikan saat dicetak (`print:hidden`).
- Fungsi hanya memetakan input yang dilaporkan ke daftar tanda; tidak menghitung skor dehidrasi dan tidak mengeluarkan label klinis.
- Teks setiap tanda dan pesan rujukan berasal dari konten tanda bahaya yang disetujui; fallback teks statis ada di `src/content/copy/danger.ts`.
- Ambang "muntah terus-menerus" pada pelacak ditentukan oleh peninjau klinis dan disimpan di `SiteSetting` (`danger.vomitThreshold`), tidak ditebak oleh developer.
- Setiap perubahan wajib lulus `danger-signs.test.ts` (tabel kasus: setiap tanda tunggal, kombinasi, input kosong).
- Panduan Takaran (`/fitur/panduan-takaran`, CALC-01..06): `src/server/actions/guidance.ts` membaca skrining (`readScreening`) **sebelum** usia (`parseCheckAge`), sehingga tanda bahaya tetap menghentikan alur walau usia salah isi; form client memeriksa seketika dan menyembunyikan tombol hasil. Usia otomatis dari anak aktif (dapat diubah); berat badan tidak ditanyakan karena aturan dipilih per usia (minimisasi data). Hasil hanya dari `VISIBLE_GUIDANCE` (`src/server/queries/guidance.ts`: `PUBLISHED` + `approvedById` terisi); pemilihan per usia di `src/lib/guidance/rules.ts` (`pickRules`, teruji unit): tidak ada aturan, aturan ganda, atau isi JSON rusak → pesan konsultasi, tidak pernah nilai bawaan.

## 10. Alur Konten dan Persetujuan Klinis

```
DRAFT ──(admin kirim)──▶ IN_REVIEW ──(peninjau klinis setuju)──▶ APPROVED ──(admin terbitkan)──▶ PUBLISHED
  ▲                          │                                                                    │
  └──────(minta revisi)──────┘                                     ARCHIVED ◀──(arsipkan)─────────┘
```

- Konten `kind = GENERAL` boleh langsung `DRAFT → PUBLISHED` oleh admin.
- Konten `kind = CLINICAL` (materi Penanganan, Tanda Bahaya, FAQ oralit/zinc/dehidrasi, seluruh `GuidanceRule`) wajib melewati `APPROVED` oleh pengguna dengan `isClinicalReviewer`; transisi didefinisikan di `src/lib/content/workflow.ts` (teruji unit) dan diperiksa di server (`src/server/actions/admin-content.ts`). Konten klinis yang terbit juga wajib punya `approvedById` (dicek lagi saat menerbitkan dan di query responden `VISIBLE_LESSON`).
- Hanya peninjau klinis yang dapat mengubah jenis konten dari `CLINICAL` ke `GENERAL`. Konten `GENERAL` yang memuat angka takaran (ml, mg, sachet, tablet, dll.) ditolak dan harus dijadikan `CLINICAL`.
- Mengubah isi konten klinis yang sudah `IN_REVIEW`/`APPROVED`/`PUBLISHED` mengembalikannya ke `DRAFT` dan menghapus persetujuan; submateri langsung hilang dari responden sampai disetujui dan diterbitkan ulang. (Rancangan awal: versi draft terpisah sementara versi terbit tetap tampil. Belum dibangun; perlu model versi.) Menarik publikasi tanpa mengubah isi (`PUBLISHED → APPROVED`) tetap menyimpan persetujuan.
- Materi (topik) hanya bisa diterbitkan bila punya minimal satu submateri yang terlihat responden. Topik `tanda-bahaya` tidak dikelola di sini; ia diarahkan ke `/tanda-bahaya`.
- Setiap transisi status dicatat di `AuditLog`.
- Panduan Takaran (`/admin/panduan`, ADMIN-04): `GuidanceRule` selalu diperlakukan `CLINICAL` (alur `workflow.ts` dengan kind tetap), isi `{ dose, howTo, notes, seekCare }` + minimal satu referensi (`src/lib/validation/guidance.ts`). Rentang usia (0–59 bulan, inklusif) tidak boleh beririsan dengan aturan lain bersubject sama yang belum diarsipkan; dicek saat simpan dan saat memulihkan dari arsip. Setiap simpan membatalkan persetujuan; panduan terbit tidak dapat dihapus.
- Tanya Jawab (`/admin/faq`) memakai alur yang sama: `FaqItem` punya `approvedById`/`approvedAt`/`publishedAt`, kategori tetap dari `src/content/copy/faq.ts`, dan halaman responden hanya membaca lewat `VISIBLE_FAQ`. Panel status editor materi dan FAQ memakai komponen bersama `WorkflowPanel`. Pencarian Tanya Jawab (`/faq?q=`, FAQ-04) dicocokkan di JavaScript atas jawaban yang lolos `VISIBLE_FAQ` (`src/lib/faq/search.ts`: semua kata harus muncul, tanpa membedakan huruf besar/aksen, dengan beberapa sinonim sehari-hari seperti mencret → diare).
- Checklist Harian (`/admin/checklist`, ADMIN-06) juga memakai alur yang sama dan `WorkflowPanel`. Item dikelompokkan per `scope` (`PREVENTION` setiap hari, `EPISODE` hanya saat episode diare aktif); item `EPISODE` wajib `CLINICAL`, dan teks item tidak boleh memuat angka takaran apa pun jenisnya (`src/lib/validation/checklist.ts`). Beranda, halaman checklist, dan aksi simpan responden hanya membaca lewat `VISIBLE_CHECKLIST_ITEM` (`src/server/queries/checklist.ts`: aktif, terbit, dan bila klinis sudah disetujui). Item yang pernah dicentang di `ChecklistDay` tidak dapat dihapus (riwayat responden menyimpan id-nya); nonaktifkan atau arsipkan saja.
- Isi materi disimpan sebagai **blok JSON** (paragraph, heading, image, callout, list, steps) yang dirender oleh komponen sendiri, sehingga tidak ada HTML mentah dari admin yang dirender (aman dari XSS). Admin menulisnya dengan format teks sederhana (`## subjudul`, `- butir`, `1. langkah`, `> penting`, `![keterangan](/path.png)`) yang diurai `src/lib/content/lesson-body.ts`.
- Ilustrasi diunggah ke object storage lewat presigned URL; hanya `image/png|jpeg|webp|svg+xml` (SVG disanitasi) maks 2 MB. (Belum dibangun: saat ini gambar materi hanya boleh berupa path file di `public/`.)
- Halaman edukasi dirender dinamis (butuh session untuk progres baca); `revalidatePath` tetap dipanggil setiap konten berubah.
- Progres baca: tombol "Sudah Paham, Lanjut" menyimpan `LessonProgress`; setiap tampilan submateri dicatat sebagai `ActivityEvent` `lesson.view` (dipakai dashboard admin).
- Bacaan pilihan di beranda (HOME-08, `getFeaturedLesson`): submateri terbit berikutnya yang belum dibaca pengguna, menurut urutan materi; kartu tidak tampil bila semua sudah dibaca. Tidak ada pengaturan manual oleh admin.

## 11. Pengingat dan Notifikasi

1. Pengguna membuat `Reminder` (waktu dikonversi dari zona lokal ke UTC).
2. Pengguna dapat mengaktifkan notifikasi → browser meminta izin → `PushSubscription` disimpan via `/api/push/subscribe`.
3. Cron setiap 1–5 menit memanggil `/api/cron/reminders` (header `Authorization: Bearer CRON_SECRET`):
   - Ambil `Reminder` aktif dengan `dueAt <= now()` dan belum terkirim untuk jadwal ini.
   - Kirim web push ke semua subscription pengguna (library `web-push`); hapus subscription yang mengembalikan 404/410.
   - `ONCE` → tandai terkirim; `DAILY` → majukan `dueAt` +1 hari.
4. Fallback in-app: beranda menampilkan pengingat yang jatuh tempo hari ini.
5. Isi notifikasi tidak memuat data kesehatan rinci (cukup judul pengingat).

Catatan iOS: web push di Safari iOS hanya bekerja jika website ditambahkan ke Home Screen (PWA). Tampilkan petunjuk "Tambahkan ke Layar Utama" bagi pengguna iOS.

Status implementasi: langkah 1–5 sudah dibangun, dengan penyesuaian berikut.

- Web push: `public/sw.js` (hanya notifikasi, tanpa cache halaman), manifest `src/app/manifest.ts`, ikon dari logo (`src/components/layout/app-icon.tsx` → `/icon-192.png`, `/icon-512.png`, `/apple-icon`). Langganan lewat Server Action `src/server/actions/push.ts` (bukan `/api/push/subscribe`); tombol `PushToggle` di `/fitur/pengingat` tampil hanya bila `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` diatur, dengan petunjuk Layar Utama untuk iOS. Endpoint langganan dibatasi ke layanan push resmi (FCM, Mozilla, Apple, WNS) di `src/lib/validation/push.ts` untuk mencegah SSRF.
- Cron `/api/cron/reminders` (GET/POST, `Authorization: Bearer CRON_SECRET`, dibandingkan waktu-konstan; tanpa `CRON_SECRET` selalu 401). Keputusan kirim di `pushDecision` (`src/lib/reminders/schedule.ts`, teruji unit): satu kali per jadwal (`lastSentAt` < `dueAt`), diklaim atomik dengan `updateMany` sebelum dikirim. **Berbeda dari rancangan awal:** cron tidak memajukan `dueAt` pengingat harian; jadwal maju saat pengguna menekan "Sudah", agar pengingat tetap tampil in-app sampai ditangani. Pengingat yang terlambat > 12 jam tidak dikirim lagi.
- Notifikasi kuis (`dispatchEvalNotices`, dipanggil cron yang sama): saat Kuis Awal/Akhir versi terjadwal terbaru sedang dibuka, responden yang berlangganan push dan belum mengirim fase itu mendapat "sudah dibuka", lalu "akan segera ditutup" ≤ 2 hari sebelum `closesAt`; Kuis Akhir hanya untuk yang sudah mengirim Kuis Awal (EVAL-05). Aturan di `src/lib/eval/notify.ts` (teruji unit): paling banyak satu notifikasi per pemanggilan, tidak dikirim pukul 20.00–07.00 WIB. Pengiriman dicatat di `EvalNotice` (`@@unique([userId, instrumentId, kind])`) **sebelum** dikirim sebagai klaim anti-dobel; kegagalan kirim tidak diulang (banner beranda tetap ada). Halaman kuis admin menampilkan jumlah penerima.
- Penjadwal di produksi: Vercel Cron (`vercel.json`) atau cron sistem, misalnya `*/5 * * * * curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://<domain>/api/cron/reminders`.

- `/fitur/pengingat` (daftar: Saatnya sekarang, Akan datang, Selesai/nonaktif; template contoh dari `src/content/copy/reminder.ts`), `/fitur/pengingat/baru`, `/fitur/pengingat/[id]`. Tanggal & jam diisi terpisah dan dibaca sebagai WIB (`src/lib/validation/reminder.ts`).
- Jadwal di `src/lib/reminders/schedule.ts` (teruji unit): "Sudah" pada pengingat sekali mengisi `completedAt`; pada pengingat harian memajukan `dueAt` ke jadwal berikutnya pada jam yang sama. Pengingat harian dengan jam yang sudah lewat dimulai besok; pengingat sekali di masa lalu ditolak.
- In-app: beranda menampilkan kartu "Pengingat Saat Ini" dan ikon lonceng di header memberi angka pengingat jatuh tempo (`countDueReminders`, dihitung di layout).

## 12. Keamanan

| Area | Implementasi |
|---|---|
| Transport | HTTPS wajib, HSTS |
| Header | CSP ketat (`default-src 'self'`, gambar dari domain storage), `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` |
| CSRF | Server Actions memverifikasi Origin bawaan Next.js; cookie `SameSite=Lax` |
| Otorisasi | Guard server di setiap action/query; uji e2e akses lintas akun |
| Validasi | Zod di semua input server; batas panjang teks |
| Rate limit | Login kode akses, login admin, registrasi, submit form (in-memory untuk satu instance; Redis/Upstash bila multi-instance) |
| Password admin | Hash scrypt (`node:crypto`), minimal 12 karakter; tidak pernah di-log |
| Kode akses | HMAC-SHA256 + pepper untuk login, AES-256-GCM untuk tampilan; kunci terpisah di env; dapat dibuat ulang bila bocor |
| Logging | Logger terstruktur dengan redaksi PII (`phoneNumber`, `email`, `accessCode`, `nickname`, `notes`) |
| Audit | `AuditLog` untuk aksi admin dan ekspor data; dibaca di `/admin/audit` (khusus Super Admin, filter kelompok & admin, 50 per halaman). Label aksi di `src/lib/audit/describe.ts` (teruji unit; aksi baru di `logAudit` perlu label di sana). Target responden hanya ditampilkan sebagai kode responden, tidak pernah nama/nomor HP; konten ditautkan ke editornya. |
| Secrets | Variabel lingkungan; tidak ada secret di repo |
| Backup | Backup database harian terenkripsi, retensi 14 hari, uji restore sebelum uji coba |
| Retensi | Cron `/api/cron/retention` menganonimkan/menghapus data sesuai masa simpan yang ditetapkan (PRD Q5) |

## 13. Lingkungan dan Deployment

| Lingkungan | Tujuan |
|---|---|
| Local | `npm run db:local` (MongoDB replica set lewat `mongodb-memory-server`, data di `.mongo-data/`); email mode console (tautan reset password admin ditulis ke terminal) |
| Staging | Data dummy, uji validasi materi oleh nakes, uji usability |

Data contoh: `npm run db:demo` (`prisma/demo.ts`) membuat 3 responden contoh (nomor HP `0811-0000-000x`, kode akses dicetak di terminal), submateri `contoh-*`, kuis `[CONTOH]` (Kuis Awal dibuka, dua jawaban terkirim dengan isian menunggu penilaian), item checklist `[Contoh]` dan panduan contoh. Konten klinis contoh hanya `DRAFT`/`IN_REVIEW`, tanpa persetujuan dan tanpa angka takaran. Perintah ini selalu menghapus data contoh lama lebih dulu; `npm run db:demo -- --hapus` hanya menghapus dan mengembalikan `Counter` peserta. **Wajib dijalankan sebelum penelitian dimulai.** Penanda dicocokkan di JavaScript, bukan dengan `startsWith` Prisma (di MongoDB menjadi regex tanpa escape).
| Production | Uji coba penelitian |

Opsi hosting (dipilih berdasarkan PRD Q7):

- **A. VPS di Indonesia** (Docker: Next.js standalone + MongoDB replica set + Caddy untuk TLS, cron sistem). Data tetap di dalam negeri; perawatan server dan backup MongoDB mandiri.
- **B. Managed** (Vercel/VPS untuk Next.js + **MongoDB Atlas** + R2). Paling mudah dioperasikan dan Atlas sudah replica set. Pilih region Atlas terdekat (cek ketersediaan region Jakarta); data di luar Indonesia perlu dinilai terhadap UU PDP dan persetujuan etik. Batasi akses jaringan Atlas (IP allowlist) dan pakai user database khusus aplikasi.

Variabel lingkungan utama:

```
DATABASE_URL=
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=
EMAIL_PROVIDER=console|resend|smtp
EMAIL_API_KEY=
EMAIL_FROM=
ACCESS_CODE_PEPPER=          # kunci HMAC kode akses (32 byte acak)
ACCESS_CODE_ENC_KEY=         # kunci AES-256-GCM (32 byte, base64)
ADMIN_SEED_EMAIL=
STORAGE_ENDPOINT=  STORAGE_BUCKET=  STORAGE_ACCESS_KEY=  STORAGE_SECRET_KEY=
VAPID_PUBLIC_KEY=  VAPID_PRIVATE_KEY=  VAPID_SUBJECT=mailto:
CRON_SECRET=
APP_TIMEZONE=Asia/Jakarta
```

CI (GitHub Actions): lint → typecheck → unit test → build → e2e (Playwright terhadap MongoDB replica set dari `mongodb-memory-server`) pada setiap pull request.

## 14. Strategi Pengujian

| Jenis | Cakupan |
|---|---|
| Unit (Vitest) | `lib/safety` (wajib 100% cabang), perhitungan usia, normalisasi nomor HP, generator dan normalisasi kode akses, enkripsi/dekripsi kode, penilaian skor evaluasi (skala termasuk skor terbalik, pilihan, isian manual, subskor), transisi status konten, perhitungan progres penanganan |
| Komponen | `DangerAlert`, form pelacak, quiz (tidak membocorkan kunci) |
| Integrasi | Server Actions dengan database uji: kepemilikan data, aturan transisi konten klinis |
| E2E (Playwright) — **terpasang** (`npm run test:e2e`; `tests/e2e/`, perangkat Pixel 7, uji keselamatan di 360×640; server uji `scripts/e2e-server.mjs` = MongoDB sementara + `next start` port 3100, akun admin khusus uji). Sudah dicakup: tanda bahaya publik & 1 klik, redirect login, daftar → kode → profil anak → keluar → masuk, nomor HP ganda, kode salah, responden ke `/admin` = 404, peringatan pelacak sebelum & sesudah simpan, panduan takaran berhenti saat tanda bahaya & tanpa nilai bawaan, IDOR catatan diare, admin melihat kode akses, laporan tanpa identitas, audit log, terbit checklist umum, checklist klinis tidak bisa terbit tanpa peninjau. Rencana awal: | Daftar dengan nama + nomor HP → kode akses tampil → logout → masuk dengan kode → onboarding anak → beranda; nomor HP ganda ditolak; login admin lewat tautan footer; admin melihat dan membuat ulang kode akses responden; responden tidak dapat membuka `/admin`; pelacak dengan tanda bahaya; kalkulator berhenti saat tanda bahaya; pretest → posttest; `/tanda-bahaya` tanpa login; admin menerbitkan materi |
| Responsif | Snapshot viewport 360, 768, 1280 px |
| Aksesibilitas | `@axe-core/playwright` pada halaman utama |
| Keamanan | Uji IDOR (akses `childId` milik orang lain), uji payload evaluasi tidak mengandung `answerKey`, ekspor skor tidak mengandung kode akses, tebakan kode akses beruntun terkena rate limit |

## 15. Observability

- Error tracking (Sentry atau setara) dengan scrubbing PII.
- Health check `/api/health` (cek koneksi database).
- Metrik produk dihitung dari `ActivityEvent` di dashboard admin, bukan dari analitik pihak ketiga, untuk menjaga privasi.

## 16. Keputusan Arsitektur (ADR ringkas)

| # | Keputusan | Alternatif yang ditolak | Alasan |
|---|---|---|---|
| 001 | Monolit Next.js untuk user + admin | Backend terpisah (Laravel/Express) + SPA | Tim kecil, satu deploy, type sharing |
| 002 | Takaran disimpan sebagai konten yang disetujui, bukan rumus | Kalkulator berbasis rumus di kode | Keselamatan; perubahan pedoman tidak butuh deploy; jejak persetujuan |
| 003 | Data evaluasi via `Participant` terpisah dari `User` | Kolom skor di `User` | Pemisahan identitas untuk penelitian, anonimisasi mudah |
| 004 | Konten materi sebagai blok JSON | HTML/MDX dari admin | Aman dari XSS, mudah dirender konsisten |
| 005 | Web Push untuk pengingat | SMS/WhatsApp | Tanpa biaya per pesan; WA dapat ditambah kemudian |
| 006 | Auth buatan sendiri (session database + cookie) | Better Auth, Auth.js | Library auth umumnya mewajibkan email pada setiap akun, sedangkan responden hanya punya nomor HP. Kebutuhannya kecil (kode akses + email/password admin), jadi lebih jelas ditulis sendiri dengan `node:crypto` |
| 007 | Responden masuk dengan kode akses acak, disimpan HMAC + terenkripsi | Password; magic link email; kode berurutan | Permintaan peneliti: mudah bagi ibu dan admin dapat membantu responden yang lupa. Kode 8 angka acak mudah diketik di keyboard angka, dengan rate limit login sebagai pelindung dari tebakan; enkripsi memungkinkan admin melihat kode tanpa menyimpan teks asli |
| 008 | Kode responden terpisah dari kode akses | Satu kode untuk login dan penelitian | Ekspor data penelitian tidak membocorkan kredensial login |
| 009 | Responden daftar hanya dengan nama + nomor HP, tanpa email dan tanpa OTP | Email wajib; OTP SMS/WhatsApp | Paling sederhana bagi ibu dan tanpa biaya OTP; pemulihan kode lewat admin |
| 011 | MongoDB + Prisma 6.19 | PostgreSQL + Prisma 7; MongoDB + Mongoose | Permintaan tim proyek memakai MongoDB. Prisma 7 belum punya driver adapter MongoDB; Prisma 6 tetap type-safe dan kode query hampir tidak berubah, dibanding menulis ulang lapisan data dengan Mongoose |
| 010 | `cacheComponents` dimatikan; semua halaman dirender dinamis | Cache Components (default template Next 16) | Hampir semua halaman bersifat pribadi per pengguna; data kesehatan tidak boleh di-cache di server; model render lebih sederhana untuk tim kecil |

Simpan ADR lengkap di `docs/adr/NNN-judul.md` saat keputusan berubah.
