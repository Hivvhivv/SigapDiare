import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { AUDIT_GROUPS, auditGroupOf, describeAuditAction, describeAuditMeta, isAuditGroup } from "@/lib/audit/describe";
import { formatDateTimeId } from "@/lib/dates";
import { requireSuperAdmin } from "@/server/guards";
import { listAuditLogs } from "@/server/queries/audit";

export const metadata: Metadata = { title: "Audit Log" };

export default async function AuditLogPage(props: PageProps<"/admin/audit">) {
  await requireSuperAdmin();
  const search = await props.searchParams;
  const group = isAuditGroup(search.kelompok) ? search.kelompok : null;
  const actorId = typeof search.admin === "string" ? search.admin : null;
  const requested = Number(search.halaman);
  const page = Number.isInteger(requested) && requested > 0 ? requested : 1;
  const { entries, total, pages, admins } = await listAuditLogs({ group, actorId, page });

  const hrefFor = (target: number) => {
    const params = new URLSearchParams();
    if (group) params.set("kelompok", group);
    if (actorId) params.set("admin", actorId);
    if (target > 1) params.set("halaman", String(target));
    const query = params.toString();
    return `/admin/audit${query ? `?${query}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-h1 font-bold">Audit Log</h1>
        <p className="text-body text-on-surface-variant">
          Khusus Super Admin. Catatan aksi admin: perubahan konten dan persetujuan klinis, akses dan pembuatan ulang kode akses, perubahan
          akun admin, dan ekspor data. Responden hanya ditampilkan dengan kode responden.
        </p>
      </div>

      <form method="get" className="flex flex-wrap items-end gap-3 rounded-xl border border-outline-variant bg-surface p-4">
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-label font-semibold">
          Kelompok
          <select name="kelompok" defaultValue={group ?? ""} className={inputClass}>
            <option value="">Semua aksi</option>
            {Object.entries(AUDIT_GROUPS).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-label font-semibold">
          Admin
          <select name="admin" defaultValue={actorId ?? ""} className={inputClass}>
            <option value="">Semua admin</option>
            {admins.map((admin) => (
              <option key={admin.id} value={admin.id}>
                {admin.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={buttonClass("primary", "sm")}>
          Terapkan
        </button>
        {(group || actorId) && (
          <Link href="/admin/audit" className={buttonClass("text", "sm")}>
            Hapus filter
          </Link>
        )}
      </form>

      <p className="text-caption text-on-surface-variant">
        {total} catatan{pages > 1 ? ` · halaman ${Math.min(page, pages)} dari ${pages}` : ""}
      </p>

      {entries.length === 0 ? (
        <p className="rounded-lg border border-dashed border-outline-variant p-8 text-center text-body text-on-surface-variant">
          Belum ada catatan.
        </p>
      ) : (
        <ol className="flex flex-col divide-y divide-outline-variant rounded-xl border border-outline-variant bg-surface">
          {entries.map((entry) => {
            const meta = describeAuditMeta(entry.meta);
            const groupKey = auditGroupOf(entry.action);
            return (
              <li key={entry.id} className="grid gap-1 p-4 sm:grid-cols-[170px_1fr] sm:gap-4">
                <time dateTime={entry.createdAt.toISOString()} className="text-caption text-on-surface-variant">
                  {formatDateTimeId(entry.createdAt)} WIB
                </time>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="text-body">
                    <span className="font-semibold">{entry.actor}</span> · {describeAuditAction(entry.action)}
                  </p>
                  <p className="text-caption break-words text-on-surface-variant">
                    {entry.target.href ? (
                      <Link href={entry.target.href} className="font-semibold text-primary-700 hover:underline">
                        {entry.target.label}
                      </Link>
                    ) : (
                      entry.target.label
                    )}
                    {meta ? ` · ${meta}` : ""}
                    {groupKey ? ` · ${AUDIT_GROUPS[groupKey].label}` : ""}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {pages > 1 && (
        <nav aria-label="Halaman audit log" className="flex items-center justify-between gap-3">
          {page > 1 ? (
            <Link href={hrefFor(page - 1)} className={buttonClass("outlined", "sm")}>
              <ChevronLeft aria-hidden className="size-4" />
              Lebih baru
            </Link>
          ) : (
            <span />
          )}
          {page < pages && (
            <Link href={hrefFor(page + 1)} className={buttonClass("outlined", "sm")}>
              Lebih lama
              <ChevronRight aria-hidden className="size-4" />
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
