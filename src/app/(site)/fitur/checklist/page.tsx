import type { Metadata } from "next";
import { WeekHistory } from "@/components/checklist/week-history";
import { ChecklistCard } from "@/components/home/checklist-card";
import { Container, PageHeader } from "@/components/layout/page-header";
import { requireRespondent } from "@/server/guards";
import { getChecklistWeek } from "@/server/queries/checklist";
import { getHomeData } from "@/server/queries/home";

export const metadata: Metadata = { title: "Checklist Harian" };

export default async function ChecklistPage(props: PageProps<"/fitur/checklist">) {
  const user = await requireRespondent();
  const { minggu } = await props.searchParams;
  const [data, week] = await Promise.all([getHomeData(user), getChecklistWeek(user, minggu)]);

  return (
    <Container narrow>
      <PageHeader
        title="Checklist Pencegahan Harian"
        description="Centang kebiasaan sehat yang sudah dilakukan hari ini. Checklist dimulai baru setiap hari."
        back={{ href: "/fitur" }}
        illustration="checklist"
        tone="mint"
        compact
      />
      {data && <ChecklistCard items={data.checklist.items} checked={data.checklist.checked} />}
      <WeekHistory week={week} />
    </Container>
  );
}
