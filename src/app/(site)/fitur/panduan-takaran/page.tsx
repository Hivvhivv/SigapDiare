import type { Metadata } from "next";
import { GuidanceCheck } from "@/components/guidance/guidance-check";
import { Container, PageHeader } from "@/components/layout/page-header";
import { Callout } from "@/components/ui/callout";
import { GUIDANCE_DISCLAIMER, GUIDANCE_INTRO } from "@/content/copy/guidance";
import { ageInMonths, todayAsDateOnly } from "@/lib/dates";
import { MAX_CHILD_AGE_MONTHS } from "@/lib/guidance/rules";
import { db } from "@/server/db";
import { requireRespondent } from "@/server/guards";

export const metadata: Metadata = { title: "Panduan Takaran" };

export default async function GuidancePage() {
  const user = await requireRespondent();
  const child = user.activeChildId
    ? await db.childProfile.findFirst({ where: { id: user.activeChildId, userId: user.id }, select: { nickname: true, birthDate: true } })
    : null;
  const age = child ? ageInMonths(child.birthDate, todayAsDateOnly(user.timezone)) : null;

  return (
    <Container narrow>
      <PageHeader title="Panduan Takaran" description={GUIDANCE_INTRO} back={{ href: "/fitur" }} illustration="panduan-takaran" compact />
      <div className="flex flex-col gap-6">
        {/* CALC-05: disclaimer permanen, tampil sebelum formulir. */}
        <Callout variant="disclaimer">{GUIDANCE_DISCLAIMER}</Callout>
        <GuidanceCheck
          childName={child?.nickname ?? null}
          childAgeMonths={age !== null && age >= 0 && age <= MAX_CHILD_AGE_MONTHS ? age : null}
        />
      </div>
    </Container>
  );
}
