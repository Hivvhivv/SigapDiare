import "server-only";
import type { Prisma } from "@prisma/client";
import { FAQ_CATEGORIES } from "@/content/copy/faq";
import { db } from "../db";

/** Jawaban yang boleh dilihat responden: terbit, dan bila klinis, sudah disetujui peninjau klinis. */
export const VISIBLE_FAQ: Prisma.FaqItemWhereInput = {
  status: "PUBLISHED",
  OR: [{ kind: "GENERAL" }, { approvedById: { isSet: true, not: null } }],
};

const categoryRank = (category: string) => {
  const index = (FAQ_CATEGORIES as readonly string[]).indexOf(category);
  return index === -1 ? FAQ_CATEGORIES.length : index;
};

/** Kelompokkan per kategori sesuai urutan FAQ_CATEGORIES (kategori tak dikenal di akhir). */
function groupByCategory<T extends { category: string; order: number }>(items: T[]) {
  const sorted = [...items].sort((a, b) => categoryRank(a.category) - categoryRank(b.category) || a.order - b.order);
  return [...Map.groupBy(sorted, (item) => item.category)];
}

export async function listFaqForReader() {
  return groupByCategory(await db.faqItem.findMany({ where: VISIBLE_FAQ }));
}

export async function listFaqForAdmin() {
  const items = await db.faqItem.findMany();
  return { groups: groupByCategory(items), inReview: items.filter((item) => item.status === "IN_REVIEW").length };
}

export async function getFaqForAdmin(id: string) {
  const item = await db.faqItem.findUnique({ where: { id } });
  if (!item) return null;
  const approver = item.approvedById ? await db.user.findUnique({ where: { id: item.approvedById }, select: { name: true } }) : null;
  return { ...item, approverName: approver?.name ?? null };
}
