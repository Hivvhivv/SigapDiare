import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container, PageHeader } from "@/components/layout/page-header";
import { ReminderForm } from "@/components/reminders/reminder-form";
import { utcToJakartaLocalInput } from "@/lib/dates";
import { isObjectId, requireRespondent } from "@/server/guards";
import { getReminder } from "@/server/queries/reminders";

export const metadata: Metadata = { title: "Ubah Pengingat" };

export default async function EditReminderPage(props: PageProps<"/fitur/pengingat/[id]">) {
  const user = await requireRespondent();
  const { id } = await props.params;
  if (!isObjectId(id)) notFound();
  const reminder = await getReminder(user, id);
  if (!reminder) notFound();
  const local = utcToJakartaLocalInput(reminder.dueAt);

  return (
    <Container narrow>
      <PageHeader
        title="Ubah Pengingat"
        description="Menyimpan perubahan akan mengaktifkan pengingat ini lagi dengan jadwal baru."
        back={{ href: "/fitur/pengingat", label: "Pengingat" }}
      />
      <ReminderForm
        reminderId={reminder.id}
        initial={{
          title: reminder.title,
          description: reminder.description ?? "",
          date: local.slice(0, 10),
          time: local.slice(11, 16),
          repeat: reminder.repeat,
        }}
      />
    </Container>
  );
}
