import { CircleX, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { ConfirmSubmit } from "@/components/admin/eval/confirm-submit";
import { ChildForm } from "@/components/forms/child-form";
import { Container, PageHeader } from "@/components/layout/page-header";
import { localDateString } from "@/lib/dates";
import { deleteChild } from "@/server/actions/child";
import { db } from "@/server/db";
import { requireChildOwnership, requireRespondent } from "@/server/guards";

export const metadata: Metadata = { title: "Ubah Profil Anak" };

export default async function EditChildPage(props: PageProps<"/profil/anak/[id]">) {
  const user = await requireRespondent({ allowNoChild: true });
  const { id } = await props.params;
  const child = await requireChildOwnership(user.id, id);
  const entries = await db.trackerEntry.count({ where: { childId: child.id } });
  const today = localDateString(new Date(), user.timezone);
  const [year, month, day] = today.split("-");

  return (
    <Container narrow>
      <PageHeader title={`Ubah Profil ${child.nickname}`} back={{ href: "/profil/anak", label: "Daftar Anak" }} />

      <div className="flex flex-col gap-6">
        <section className="rounded-xl border border-outline-variant bg-surface p-6">
          <ChildForm
            childId={child.id}
            maxDate={today}
            minDate={`${Number(year) - 5}-${month}-${day}`}
            initial={{
              nickname: child.nickname,
              birthDate: child.birthDate.toISOString().slice(0, 10),
              sex: child.sex,
              weightKg: child.weightKg ? String(child.weightKg).replace(".", ",") : "",
              avatarKey: child.avatarKey ?? "",
            }}
          />
        </section>

        <section aria-labelledby="delete-child-title" className="flex flex-col gap-3 rounded-xl border border-danger-border bg-surface p-6">
          <h2 id="delete-child-title" className="text-h3 font-bold">
            Hapus Profil {child.nickname}
          </h2>
          <p className="text-body">Yang akan dihapus permanen dan tidak dapat dikembalikan:</p>
          <ul className="flex flex-col gap-1">
            {[`Profil ${child.nickname}`, `${entries} Catatan Diare, beserta rencana dan catatan pemberian cairan/zinc`].map((item) => (
              <li key={item} className="flex items-start gap-2 text-body">
                <CircleX aria-hidden className="mt-0.5 size-5 shrink-0 text-danger" />
                {item}
              </li>
            ))}
          </ul>
          <form action={deleteChild}>
            <input type="hidden" name="childId" value={child.id} />
            <ConfirmSubmit
              message={`Hapus profil ${child.nickname} beserta ${entries} catatan diarenya? Tindakan ini tidak dapat dibatalkan.`}
              className="inline-flex h-12 items-center gap-2 rounded-full border border-danger-border px-6 text-label font-semibold text-danger-strong hover:bg-danger-soft"
            >
              <Trash2 aria-hidden className="size-5" />
              Hapus Profil Anak
            </ConfirmSubmit>
          </form>
        </section>
      </div>
    </Container>
  );
}
