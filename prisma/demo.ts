// Data contoh untuk mencoba semua fitur di lingkungan pengembangan.
//   npm run db:demo            → hapus data contoh lama, lalu buat ulang
//   npm run db:demo -- --hapus → hapus data contoh saja (WAJIB sebelum penelitian dimulai)
//
// Semua data contoh bertanda sehingga bisa dihapus tanpa menyentuh data sungguhan:
// responden bernomor HP DEMO_PHONE_PREFIX…, submateri ber-slug "contoh-", kuis berjudul "[CONTOH]",
// item checklist berawalan "[Contoh]", panduan dengan referensi DEMO_REF.
// Keselamatan medis: konten klinis contoh TIDAK disetujui/diterbitkan dan tidak memuat angka takaran.
import type { Prisma } from "@prisma/client";
import { formatAccessCode, decryptAccessCode } from "@/lib/auth/access-code";
import { detectDangerSigns } from "@/lib/safety/danger-signs";
import { parseChecklistItemForm } from "@/lib/validation/checklist";
import { parseLessonForm } from "@/lib/validation/content";
import { parseGuidanceRuleForm } from "@/lib/validation/guidance";
import { db } from "@/server/db";
import { finalizeAttempt } from "@/server/services/eval";
import { createRespondent } from "@/server/services/respondents";

const DEMO_PHONE_PREFIX = "+628110000000";
const DEMO_LESSON_PREFIX = "contoh-";
const DEMO_EVAL_PREFIX = "[CONTOH]";
const DEMO_CHECKLIST_PREFIX = "[Contoh] ";
const DEMO_REF = "[CONTOH] Ganti dengan pedoman yang dipakai peninjau klinis";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const now = new Date();
/** Jam tertentu (WIB) pada `daysAgo` hari lalu. */
const wib = (daysAgo: number, hour: number, minute = 0) => {
  const local = new Date(now.getTime() + 7 * HOUR - daysAgo * DAY);
  local.setUTCHours(hour, minute, 0, 0);
  return new Date(local.getTime() - 7 * HOUR);
};
/** Tanggal lokal sebagai tengah malam UTC (format ChecklistDay.date dan birthDate). */
const dateOnly = (daysAgo: number) => {
  const local = new Date(now.getTime() + 7 * HOUR - daysAgo * DAY);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
};
const monthsAgo = (months: number) => {
  const d = dateOnly(0);
  d.setUTCMonth(d.getUTCMonth() - months);
  return d;
};

function must<T>(result: { ok: true; data: T } | { ok: false; errors: Record<string, string[]> }, label: string): T {
  if (!result.ok) throw new Error(`Data contoh "${label}" tidak lolos validasi: ${JSON.stringify(result.errors)}`);
  return result.data;
}

// ── Hapus ────────────────────────────────────────────────

// Penanda dicocokkan di JavaScript, bukan dengan `startsWith` Prisma: di MongoDB itu menjadi regex tanpa
// escape, sehingga "+" membuat query gagal dan "[CONTOH]" terbaca sebagai kelas karakter (bisa
// mencocokkan data sungguhan).
async function idsWithPrefix(rows: Promise<{ id: string; value: string | null }[]>, prefix: string) {
  return (await rows).filter((row) => row.value?.startsWith(prefix)).map((row) => row.id);
}

async function removeDemo() {
  const userIds = await idsWithPrefix(
    db.user.findMany({ where: { role: "USER" }, select: { id: true, phoneNumber: true } }).then((rows) => rows.map((r) => ({ id: r.id, value: r.phoneNumber }))),
    DEMO_PHONE_PREFIX,
  );
  const participants = await db.participant.findMany({ where: { userId: { in: userIds } }, select: { id: true } });
  const instrumentIds = await idsWithPrefix(
    db.evalInstrument.findMany({ select: { id: true, title: true } }).then((rows) => rows.map((r) => ({ id: r.id, value: r.title }))),
    DEMO_EVAL_PREFIX,
  );

  const attempts = await db.evalAttempt.findMany({
    where: { OR: [{ participantId: { in: participants.map((p) => p.id) } }, { instrumentId: { in: instrumentIds } }] },
    select: { id: true },
  });
  const attemptIds = attempts.map((a) => a.id);
  await db.evalAnswer.deleteMany({ where: { attemptId: { in: attemptIds } } });
  await db.evalAttempt.deleteMany({ where: { id: { in: attemptIds } } });
  await db.evalQuestion.deleteMany({ where: { instrumentId: { in: instrumentIds } } });
  await db.evalInstrument.deleteMany({ where: { id: { in: instrumentIds } } });

  await db.participant.deleteMany({ where: { id: { in: participants.map((p) => p.id) } } });
  await db.activityEvent.deleteMany({ where: { userId: { in: userIds } } });
  // Satu per satu agar cascade (anak, catatan, checklist, pengingat, sesi) dijalankan Prisma.
  for (const id of userIds) await db.user.delete({ where: { id } });

  const lessonIds = await idsWithPrefix(
    db.lesson.findMany({ select: { id: true, slug: true } }).then((rows) => rows.map((r) => ({ id: r.id, value: r.slug }))),
    DEMO_LESSON_PREFIX,
  );
  for (const id of lessonIds) await db.lesson.delete({ where: { id } });
  const guidance = await db.guidanceRule.deleteMany({ where: { references: { has: DEMO_REF } } });
  const checklistIds = await idsWithPrefix(
    db.checklistItem.findMany({ select: { id: true, label: true } }).then((rows) => rows.map((r) => ({ id: r.id, value: r.label }))),
    DEMO_CHECKLIST_PREFIX,
  );
  await db.checklistItem.deleteMany({ where: { id: { in: checklistIds } } });

  // Nomor peserta berikutnya melanjutkan dari peserta sungguhan terakhir.
  const last = await db.participant.findFirst({ orderBy: { seq: "desc" }, select: { seq: true } });
  await db.counter.updateMany({ where: { id: "participant" }, data: { value: last?.seq ?? 0 } });

  console.log(
    `Data contoh dihapus: ${userIds.length} responden, ${instrumentIds.length} kuis, ${lessonIds.length} submateri, ` +
      `${guidance.count} panduan, ${checklistIds.length} item checklist.`,
  );
}

// ── Konten ───────────────────────────────────────────────

const LESSONS: { topic: string; slug: string; title: string; body: string; kind: "GENERAL" | "CLINICAL"; status: "PUBLISHED" | "IN_REVIEW" }[] = [
  {
    topic: "mengenal-diare",
    slug: "apa-itu-diare",
    title: "Apa Itu Diare?",
    kind: "GENERAL",
    status: "PUBLISHED",
    body: `Diare merupakan kondisi ketika anak mengalami buang air besar dengan konsistensi tinja lebih cair atau lembek dan frekuensinya lebih sering dari biasanya.

## Tanda yang perlu diperhatikan
- Tinja lebih cair atau lembek dari biasanya
- BAB lebih sering dari biasanya
- Anak tampak rewel atau kurang nafsu makan

> Bila anak sangat lemas, tidak mau minum, atau ada darah di tinja, segera bawa ke fasilitas kesehatan.`,
  },
  {
    topic: "mengenal-diare",
    slug: "penyebab-dan-penularan",
    title: "Penyebab dan Cara Penularan",
    kind: "GENERAL",
    status: "PUBLISHED",
    body: `Diare dapat disebabkan oleh infeksi virus, bakteri, atau parasit. Kuman ini bisa masuk lewat tangan, makanan, minuman, atau peralatan makan yang kotor.

## Jalur penularan yang sering terjadi
- Tangan yang tidak dicuci setelah mengganti popok
- Air minum yang tidak dimasak
- Makanan yang dibiarkan terbuka`,
  },
  {
    topic: "pencegahan",
    slug: "cuci-tangan-pakai-sabun",
    title: "Cuci Tangan Pakai Sabun",
    kind: "GENERAL",
    status: "PUBLISHED",
    body: `Cegah diare dimulai dari rumah! Mencuci tangan dengan sabun dan air mengalir adalah cara sederhana yang sangat penting.

## Waktu penting cuci tangan
1. Sebelum menyiapkan makanan
2. Sebelum makan atau menyuapi anak
3. Setelah BAB atau mengganti popok

> Gosok sela jari, punggung tangan, dan kuku sampai bersih, lalu bilas dengan air mengalir.`,
  },
  {
    topic: "pencegahan",
    slug: "air-dan-makanan-bersih",
    title: "Air dan Makanan Bersih",
    kind: "GENERAL",
    status: "PUBLISHED",
    body: `Gunakan air bersih untuk minum dan memasak. Simpan makanan dalam keadaan tertutup dan masak sampai matang.

- Rebus air minum sampai mendidih
- Cuci buah dan sayur dengan air bersih
- Bersihkan peralatan makan dan botol minum anak setiap selesai dipakai`,
  },
  {
    topic: "penanganan",
    slug: "oralit",
    title: "Oralit",
    kind: "CLINICAL",
    status: "IN_REVIEW",
    body: `[CONTOH] Fungsi oralit, cara menyiapkan, dan hal yang perlu diperhatikan.

> Isi submateri ini ditulis dan disetujui tenaga kesehatan sebelum diterbitkan.`,
  },
];

async function seedLessons() {
  const progress: string[] = [];
  for (const [index, lesson] of LESSONS.entries()) {
    const topic = await db.topic.findUnique({ where: { slug: lesson.topic } });
    if (!topic) throw new Error(`Topik ${lesson.topic} belum ada. Jalankan npm run db:seed dulu.`);
    const data = must(
      parseLessonForm({ title: lesson.title, body: lesson.body, references: lesson.kind === "CLINICAL" ? DEMO_REF : "", kind: lesson.kind }),
      lesson.title,
    );
    const created = await db.lesson.create({
      data: {
        topicId: topic.id,
        slug: `${DEMO_LESSON_PREFIX}${lesson.slug}`,
        title: data.title,
        body: data.body as Prisma.InputJsonValue,
        references: data.references,
        kind: data.kind,
        status: lesson.status,
        order: 100 + index,
        publishedAt: lesson.status === "PUBLISHED" ? now : null,
      },
    });
    if (lesson.status === "PUBLISHED") progress.push(created.id);
  }
  return progress;
}

async function seedChecklistItems() {
  const items = [
    { label: `${DEMO_CHECKLIST_PREFIX}Memberi zinc sesuai anjuran tenaga kesehatan`, status: "IN_REVIEW" as const },
    { label: `${DEMO_CHECKLIST_PREFIX}Menyusui lebih sering selama si kecil diare`, status: "DRAFT" as const },
  ];
  for (const [index, item] of items.entries()) {
    const data = must(parseChecklistItemForm({ label: item.label, scope: "EPISODE", kind: "CLINICAL" }), item.label);
    await db.checklistItem.create({ data: { ...data, order: 100 + index, status: item.status } });
  }
}

async function seedGuidance() {
  const rules = [
    { subject: "ORALIT", minAgeMonths: "0", maxAgeMonths: "59", status: "IN_REVIEW" as const },
    { subject: "ZINC", minAgeMonths: "6", maxAgeMonths: "59", status: "DRAFT" as const },
  ];
  for (const rule of rules) {
    const overlap = await db.guidanceRule.count({
      where: { subject: rule.subject, status: { not: "ARCHIVED" }, minAgeMonths: { lte: Number(rule.maxAgeMonths) }, maxAgeMonths: { gte: Number(rule.minAgeMonths) } },
    });
    if (overlap > 0) continue; // jangan bertabrakan dengan panduan sungguhan
    const data = must(
      parseGuidanceRuleForm({
        ...rule,
        dose: "[CONTOH] Takaran ditulis oleh tenaga kesehatan.",
        howTo: "[CONTOH] Langkah menyiapkan dan memberikan ditulis oleh tenaga kesehatan.",
        notes: "",
        seekCare: "[CONTOH] Kondisi yang membuat anak harus diperiksa ditulis oleh tenaga kesehatan.",
        references: DEMO_REF,
      }),
      rule.subject,
    );
    await db.guidanceRule.create({ data: { ...data, content: data.content, status: rule.status } });
  }
}

type DemoQuestion = Omit<Prisma.EvalQuestionCreateManyInput, "instrumentId" | "order">;

const QUESTIONS: DemoQuestion[] = [
  {
    section: "Pengetahuan",
    type: "CHOICE",
    prompt: "Diare adalah BAB cair atau lembek yang lebih sering dari biasanya.",
    options: [
      { id: "a1", label: "Benar" },
      { id: "a2", label: "Salah" },
    ],
    answerKey: "a1",
  },
  {
    section: "Pengetahuan",
    type: "CHOICE",
    prompt: "Kapan saja tangan perlu dicuci dengan sabun?",
    options: [
      { id: "b1", label: "Hanya bila tangan terlihat kotor" },
      { id: "b2", label: "Sebelum menyiapkan makanan dan setelah mengganti popok" },
      { id: "b3", label: "Cukup sekali sehari" },
    ],
    answerKey: "b2",
  },
  {
    section: "Pengetahuan",
    type: "TEXT",
    prompt: "Sebutkan dua tanda bahaya diare pada anak.",
    textVariant: "SHORT",
    points: 2,
    rubric: "Contoh jawaban: sangat lemas, tidak mau minum/menyusu, mata cekung, darah di tinja, muntah terus-menerus.",
  },
  {
    section: "Sikap",
    type: "SCALE",
    prompt: "Saya yakin bisa mengenali tanda bahaya diare pada anak.",
    scaleMin: 1,
    scaleMax: 5,
    scaleLabels: { "1": "Sangat Tidak Setuju", "3": "Ragu-ragu", "5": "Sangat Setuju" },
  },
  {
    section: "Sikap",
    type: "SCALE",
    prompt: "Menurut saya, anak yang diare sebaiknya berhenti makan sampai sembuh.",
    scaleMin: 1,
    scaleMax: 5,
    scaleLabels: { "1": "Sangat Tidak Setuju", "3": "Ragu-ragu", "5": "Sangat Setuju" },
    reverseScored: true,
  },
  {
    section: "Perilaku",
    type: "SCALE",
    prompt: "Saya mencuci tangan dengan sabun sebelum menyuapi anak.",
    scaleMin: 1,
    scaleMax: 5,
    scaleLabels: { "1": "Tidak Pernah", "3": "Kadang-kadang", "5": "Selalu" },
  },
  {
    section: "Perilaku",
    type: "TEXT",
    prompt: "Apa yang ingin Ayah/Bunda pelajari lebih lanjut tentang diare?",
    textVariant: "LONG",
    required: false,
    scored: false,
  },
];

async function seedEval() {
  const instruments: Record<"PRETEST" | "POSTTEST", { id: string; questionIds: string[] }> = {} as never;
  for (const phase of ["PRETEST", "POSTTEST"] as const) {
    const last = await db.evalInstrument.findFirst({ where: { phase }, orderBy: { version: "desc" }, select: { version: true } });
    const instrument = await db.evalInstrument.create({
      data: {
        phase,
        version: (last?.version ?? 0) + 1,
        title: `${DEMO_EVAL_PREFIX} ${phase === "PRETEST" ? "Kuis Awal" : "Kuis Akhir"}`,
        // Kuis Awal sedang dibuka; Kuis Akhir masih draft (belum dijadwalkan).
        opensAt: phase === "PRETEST" ? wib(7, 8) : null,
        closesAt: phase === "PRETEST" ? wib(-14, 23, 59) : null,
      },
    });
    await db.evalQuestion.createMany({ data: QUESTIONS.map((q, i) => ({ ...q, instrumentId: instrument.id, order: i + 1 })) });
    const questions = await db.evalQuestion.findMany({ where: { instrumentId: instrument.id }, orderBy: { order: "asc" }, select: { id: true } });
    instruments[phase] = { id: instrument.id, questionIds: questions.map((q) => q.id) };
  }
  return instruments;
}

type Answer = { optionId?: string; scaleValue?: number; textValue?: string };

async function submitPretest(userId: string, instrument: { id: string; questionIds: string[] }, answers: Answer[]) {
  const participant = await db.participant.findFirstOrThrow({ where: { userId } });
  const attempt = await db.evalAttempt.create({ data: { participantId: participant.id, instrumentId: instrument.id, startedAt: wib(3, 9) } });
  await db.evalAnswer.createMany({
    data: answers.map((a, i) => ({ attemptId: attempt.id, questionId: instrument.questionIds[i], ...a })),
  });
  await finalizeAttempt(attempt.id, instrument.id);
}

// ── Responden ────────────────────────────────────────────

async function respondent(index: number, name: string) {
  const user = await createRespondent(name, `${DEMO_PHONE_PREFIX}${index}`);
  await db.user.update({ where: { id: user.id }, data: { createdAt: wib(14, 10), lastActiveAt: now } });
  return user.id;
}

async function child(userId: string, nickname: string, ageMonths: number, sex: "MALE" | "FEMALE", weightKg: number | null) {
  return db.childProfile.create({ data: { userId, nickname, birthDate: monthsAgo(ageMonths), sex, weightKg } });
}

async function checklistHistory(userId: string, days: number[][]) {
  const items = await db.checklistItem.findMany({
    where: { scope: "PREVENTION", status: "PUBLISHED", active: true },
    orderBy: { order: "asc" },
    select: { id: true },
  });
  for (const [daysAgo, ...picked] of days) {
    await db.checklistDay.create({
      data: { userId, date: dateOnly(daysAgo), checkedItems: picked.map((i) => items[i]?.id).filter((id): id is string => Boolean(id)) },
    });
  }
}

type EntryInput = Omit<Prisma.TrackerEntryUncheckedCreateInput, "childId" | "dangerFlags">;

async function entry(childId: string, data: EntryInput) {
  // Tanda bahaya dihitung dengan mesin yang sama seperti aksi pelacak.
  const dangerFlags = detectDangerSigns(data);
  await db.trackerEntry.create({ data: { ...data, childId, dangerFlags } });
}

async function seedRespondents(instruments: Awaited<ReturnType<typeof seedEval>>, lessonIds: string[]) {
  // 1. Sari: dua anak, sedang memantau episode diare, banyak riwayat.
  const sari = await respondent(1, "Sari Wulandari");
  const bima = await child(sari, "Bima", 18, "MALE", 10.5);
  const nayla = await child(sari, "Nayla", 46, "FEMALE", 14.2);
  await db.user.update({ where: { id: sari }, data: { activeChildId: bima.id } });

  const episode = await db.diarrheaEpisode.create({
    data: {
      childId: bima.id,
      startedAt: wib(2, 7),
      instructionNote: "Kontrol ke puskesmas bila belum membaik (pesan bidan saat kunjungan, contoh).",
    },
  });
  await entry(bima.id, { episodeId: episode.id, recordedAt: wib(2, 8), stoolCount: 4, consistency: "WATERY", drinkingAbility: "NORMAL", generalCondition: "FUSSY" });
  await entry(bima.id, {
    episodeId: episode.id,
    recordedAt: wib(1, 19, 30),
    stoolCount: 5,
    consistency: "WATERY",
    vomitCount: 1,
    drinkingAbility: "REDUCED",
    generalCondition: "FUSSY",
    notes: "Mau minum sedikit-sedikit.",
  });
  await entry(bima.id, { episodeId: episode.id, recordedAt: wib(0, 7, 15), stoolCount: 2, consistency: "SOFT", drinkingAbility: "NORMAL", generalCondition: "ACTIVE" });
  // Catatan lama dengan tanda bahaya, untuk melihat tampilan riwayat.
  await entry(nayla.id, { recordedAt: wib(20, 16), stoolCount: 3, consistency: "WATERY", bloodInStool: true, generalCondition: "FUSSY", notes: "Sudah dibawa ke puskesmas." });

  await db.careLog.createMany({
    data: [
      { episodeId: episode.id, type: "ORALIT", amountMl: 100, givenAt: wib(1, 9) },
      { episodeId: episode.id, type: "FLUID", amountMl: 120, givenAt: wib(1, 13) },
      { episodeId: episode.id, type: "ZINC", givenAt: wib(1, 8) },
      { episodeId: episode.id, type: "ORALIT", amountMl: 100, givenAt: wib(0, 8) },
      { episodeId: episode.id, type: "ZINC", givenAt: wib(0, 8, 30) },
    ],
  });

  await checklistHistory(sari, [[0, 0, 1, 2], [1, 0, 1, 2, 3, 4], [2, 0, 1, 2, 3, 4, 5, 6], [3, 0, 2, 4], [5, 0, 1, 2, 3, 4, 5], [6, 1, 2], [8, 0, 1, 2, 3]]);
  await db.reminder.createMany({
    data: [
      { userId: sari, title: "Cuci tangan pakai sabun", description: "Sebelum menyiapkan makanan dan setelah mengganti popok.", dueAt: wib(0, 6), repeat: "DAILY" },
      { userId: sari, title: "Siapkan oralit baru", description: "Sesuai instruksi bidan.", dueAt: wib(-1, 7), repeat: "DAILY" },
      { userId: sari, title: "Jadwal kontrol ke puskesmas", description: "Bawa buku KIA dan catatan diare Bima.", dueAt: wib(-3, 9), repeat: "ONCE" },
      { userId: sari, title: "Imunisasi Nayla", dueAt: wib(5, 9), repeat: "ONCE", completedAt: wib(5, 10) },
    ],
  });
  for (const [i, lessonId] of lessonIds.entries()) {
    await db.lessonProgress.create({ data: { userId: sari, lessonId, completedAt: wib(6 - i, 20) } });
  }
  await submitPretest(sari, instruments.PRETEST, [
    { optionId: "a1" },
    { optionId: "b2" },
    { textValue: "Anak sangat lemas dan tidak mau minum" },
    { scaleValue: 4 },
    { scaleValue: 2 },
    { scaleValue: 5 },
    { textValue: "Cara membuat oralit yang benar." },
  ]);

  // 2. Dewi: satu anak, tidak ada episode, sudah ikut Kuis Awal.
  const dewi = await respondent(2, "Dewi Lestari");
  const rafa = await child(dewi, "Rafa", 30, "MALE", 12.8);
  await db.user.update({ where: { id: dewi }, data: { activeChildId: rafa.id } });
  await checklistHistory(dewi, [[1, 0, 1, 2, 3, 4, 5, 6], [2, 0, 1, 2, 3, 4, 5, 6], [4, 0, 1, 4]]);
  await db.lessonProgress.create({ data: { userId: dewi, lessonId: lessonIds[0], completedAt: wib(2, 21) } });
  await submitPretest(dewi, instruments.PRETEST, [
    { optionId: "a2" },
    { optionId: "b2" },
    { textValue: "Mencret terus" },
    { scaleValue: 3 },
    { scaleValue: 4 },
    { scaleValue: 3 },
  ]);

  // 3. Rina: baru mendaftar, belum ada aktivitas.
  const rina = await respondent(3, "Rina Maharani");
  const alya = await child(rina, "Alya", 7, "FEMALE", null);
  await db.user.update({ where: { id: rina }, data: { activeChildId: alya.id } });

  return [sari, dewi, rina];
}

async function main() {
  await removeDemo();
  if (process.argv.includes("--hapus")) return;

  const lessonIds = await seedLessons();
  await seedChecklistItems();
  await seedGuidance();
  const instruments = await seedEval();
  const userIds = await seedRespondents(instruments, lessonIds);

  console.log("\nData contoh dibuat. Masuk sebagai responden contoh di /masuk dengan kode akses berikut:");
  const users = await db.user.findMany({
    where: { id: { in: userIds } },
    select: { name: true, accessCodeEnc: true, participants: { select: { code: true } } },
  });
  for (const user of users) {
    const code = user.accessCodeEnc ? formatAccessCode(decryptAccessCode(user.accessCodeEnc)) : "-";
    console.log(`  ${code}  ${user.name} (${user.participants[0]?.code ?? "-"})`);
  }
  console.log("\nHapus sebelum penelitian dimulai: npm run db:demo -- --hapus");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
