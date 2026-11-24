import "server-only";
import type { Prisma } from "@prisma/client";
import { earliestWeekOffset, parseWeekOffset, summarizeWeek, weekDays } from "@/lib/checklist/week";
import { dateOnlyToUtc, localDateString, todayAsDateOnly } from "@/lib/dates";
import { db } from "../db";
import type { SessionUser } from "../session";

/** Item yang boleh tampil ke responden: aktif, terbit, dan bila klinis, sudah disetujui peninjau klinis. */
export const VISIBLE_CHECKLIST_ITEM: Prisma.ChecklistItemWhereInput = {
  active: true,
  status: "PUBLISHED",
  OR: [{ kind: "GENERAL" }, { approvedById: { isSet: true, not: null } }],
};

/** Riwayat checklist satu minggu (CHECK-05). `rawOffset` dari ?minggu=, sudah dijepit ke rentang aman. */
export async function getChecklistWeek(user: SessionUser, rawOffset: string | string[] | undefined) {
  const today = todayAsDateOnly(user.timezone);
  const account = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { createdAt: true } });
  const earliest = earliestWeekOffset(today, dateOnlyToUtc(localDateString(account.createdAt, user.timezone)));
  const offset = parseWeekOffset(rawOffset, earliest);
  const days = weekDays(today, offset);

  const [records, items, visiblePrevention] = await Promise.all([
    db.checklistDay.findMany({
      where: { userId: user.id, date: { gte: days[0], lte: days[6] } },
      select: { date: true, checkedItems: true },
    }),
    // Termasuk item nonaktif agar riwayat lama tetap terbaca.
    db.checklistItem.findMany({ select: { id: true, label: true } }),
    db.checklistItem.count({ where: { ...VISIBLE_CHECKLIST_ITEM, scope: "PREVENTION" } }),
  ]);

  const labels = new Map(items.map((item) => [item.id, item.label]));
  const summary = summarizeWeek(days, today, new Map(records.map((r) => [r.date.getTime(), r.checkedItems])), new Set(labels.keys()));
  return {
    offset,
    earliest,
    today,
    activeCount: visiblePrevention,
    ...summary,
    days: summary.days.map((day) => ({ ...day, labels: day.checkedIds.map((id) => labels.get(id) ?? "") })),
  };
}

export async function listChecklistForAdmin() {
  const items = await db.checklistItem.findMany({ orderBy: [{ scope: "asc" }, { order: "asc" }] });
  return {
    groups: (["PREVENTION", "EPISODE"] as const).map((scope) => [scope, items.filter((item) => item.scope === scope)] as const),
    inReview: items.filter((item) => item.status === "IN_REVIEW").length,
  };
}

export async function getChecklistItemForAdmin(id: string) {
  const item = await db.checklistItem.findUnique({ where: { id } });
  if (!item) return null;
  const [approver, usedDays] = await Promise.all([
    item.approvedById ? db.user.findUnique({ where: { id: item.approvedById }, select: { name: true } }) : null,
    db.checklistDay.count({ where: { checkedItems: { has: item.id } } }),
  ]);
  return { ...item, approverName: approver?.name ?? null, usedDays };
}
