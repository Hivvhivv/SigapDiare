import { describe, expect, it } from "vitest";
import { auditGroupOf, describeAuditAction, describeAuditMeta, isAuditGroup } from "./describe";

describe("describeAuditAction", () => {
  it("memberi label untuk aksi tetap", () => {
    expect(describeAuditAction("access_code.regenerate")).toBe("Membuat ulang kode akses responden");
    expect(describeAuditAction("respondent.list_view")).toBe("Membuka daftar responden (beserta kode akses)");
    expect(describeAuditAction("admin.reset_password_email")).toBe("Mengatur ulang password lewat tautan email");
  });

  it("menyusun label aksi konten dari jenis dan operasinya", () => {
    expect(describeAuditAction("content.guidance.approve")).toBe("Panduan takaran disetujui peninjau klinis");
    expect(describeAuditAction("content.checklist.toggle")).toBe("Item checklist diaktifkan/dinonaktifkan");
    expect(describeAuditAction("content.lesson.publish")).toBe("Submateri diterbitkan");
  });

  it("menampilkan nama mentah untuk aksi yang belum dikenal", () => {
    expect(describeAuditAction("content.video.publish")).toBe("content.video.publish");
    expect(describeAuditAction("sesuatu.baru")).toBe("sesuatu.baru");
  });
});

describe("auditGroupOf", () => {
  it("mengelompokkan aksi, ekspor evaluasi masuk kelompok ekspor", () => {
    expect(auditGroupOf("access_code.copy")).toBe("akses");
    expect(auditGroupOf("user.ban")).toBe("akses");
    expect(auditGroupOf("content.faq.update")).toBe("konten");
    expect(auditGroupOf("eval.question.save")).toBe("evaluasi");
    expect(auditGroupOf("eval.export")).toBe("ekspor");
    expect(auditGroupOf("report.export")).toBe("ekspor");
    expect(auditGroupOf("respondent.export")).toBe("ekspor");
    expect(auditGroupOf("settings.update")).toBe("admin");
    expect(auditGroupOf("lain")).toBeNull();
  });

  it("memvalidasi nama kelompok dari URL", () => {
    expect(isAuditGroup("konten")).toBe(true);
    expect(isAuditGroup("toString")).toBe(false);
    expect(isAuditGroup(undefined)).toBe(false);
  });
});

describe("describeAuditMeta", () => {
  it("meringkas perubahan status, peran, dan jumlah baris", () => {
    expect(describeAuditMeta({ from: "IN_REVIEW", to: "APPROVED" })).toBe("Menunggu Tinjauan → Disetujui");
    expect(describeAuditMeta({ role: "SUPER_ADMIN" })).toBe("peran: Super Admin");
    expect(describeAuditMeta({ rows: 42 })).toBe("42 baris");
    expect(describeAuditMeta({ query: "ya", count: 3 })).toBe("3 responden tampil · dengan pencarian");
    expect(describeAuditMeta({ changed: ["support.whatsapp", "privacy.policy"] })).toBe("pengaturan: support.whatsapp, privacy.policy");
  });

  it("mengabaikan meta kosong atau tak dikenal", () => {
    expect(describeAuditMeta(null)).toBeNull();
    expect(describeAuditMeta([1, 2])).toBeNull();
    expect(describeAuditMeta({ lain: 1 })).toBeNull();
  });
});
