import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/layout/page-header";
import { ReminderForm } from "@/components/reminders/reminder-form";
import { REMINDER_TEMPLATES, type ReminderTemplateKey } from "@/content/copy/reminder";
import { nextHourJakartaLocalInput } from "@/lib/dates";
import { requireRespondent } from "@/server/guards";

export const metadata: Metadata = { title: "Buat Pengingat" };

export default async function NewReminderPage(props: PageProps<"/fitur/pengingat/baru">) {
  await requireRespondent();
  const { contoh } = await props.searchParams;
  const template = typeof contoh === "string" && Object.hasOwn(REMINDER_TEMPLATES, contoh) ? REMINDER_TEMPLATES[contoh as ReminderTemplateKey] : null;
  const next = nextHourJakartaLocalInput();

  return (
    <Container narrow>
      <PageHeader title="Buat Pengingat" back={{ href: "/fitur/pengingat", label: "Pengingat" }} />
      <ReminderForm
        initial={{
          title: template?.title ?? "",
          description: template?.description ?? "",
          date: next.slice(0, 10),
          time: next.slice(11, 16),
          repeat: template?.repeat ?? "ONCE",
        }}
      />
    </Container>
  );
}
