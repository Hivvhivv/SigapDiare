import { isStaff } from "@/lib/auth/roles";
import { ArrowRight, Siren, Users } from "lucide-react";
import { redirect } from "next/navigation";
import { Illustration } from "@/components/illustrations/illustration";
import { SceneDecor } from "@/components/illustrations/scene";
import { TONES } from "@/components/ui/icon-bubble";
import { ButtonLink } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { SectionHeader } from "@/components/ui/section-header";
import { LANDING_AUDIENCE, LANDING_CLOSING, LANDING_DANGER, LANDING_INTRO, LANDING_PILLARS, LANDING_STEPS } from "@/content/copy/landing";
import { TAGLINE } from "@/content/copy/site";
import { cn } from "@/lib/utils";
import { getSessionUser } from "@/server/session";

export default async function LandingPage(props: PageProps<"/">) {
  const user = await getSessionUser();
  if (user) redirect(isStaff(user.role) ? "/admin" : "/beranda");
  const { akun } = await props.searchParams;

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-4 py-6 lg:gap-16 lg:px-8 lg:py-12">
      {akun === "dihapus" && (
        <Callout variant="success" title="Akun sudah dihapus">
          Terima kasih sudah memakai SIGAP DIARE. Data akun dan data si kecil sudah kami hapus.
        </Callout>
      )}
      <section className="relative isolate grid items-center gap-4 overflow-hidden rounded-xl border border-primary-100 bg-linear-to-b from-secondary-100 via-primary-50 to-surface p-6 pb-4 lg:grid-cols-12 lg:gap-8 lg:p-10">
        <SceneDecor />
        <div className="flex flex-col gap-4 lg:col-span-7 lg:pb-10">
          <h1 className="text-display font-bold lg:text-display-lg">
            Selamat Datang di{" "}
            <span className="block text-[2.75rem] leading-tight font-extrabold tracking-tight text-primary-800 lg:text-[4rem]">
              SIGAP DIARE!
            </span>
          </h1>
          <p className="text-h3 font-semibold text-primary-800">{TAGLINE}</p>
          <p className="max-w-prose text-body-lg text-on-surface-variant">{LANDING_INTRO}</p>
          <p className="flex items-center gap-2 text-body font-semibold text-secondary-800">
            <Users aria-hidden className="size-5 shrink-0" />
            {LANDING_AUDIENCE}
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <ButtonLink href="/daftar" variant="sunny">
              Daftar Sekarang
              <ArrowRight aria-hidden className="size-5" />
            </ButtonLink>
            <ButtonLink href="/masuk" variant="outlined" className="bg-white/70">
              Masuk dengan Kode Akses
            </ButtonLink>
          </div>
        </div>
        <div className="mx-auto w-full max-w-[300px] lg:col-span-5 lg:max-w-none">
          <Illustration name="keluarga" priority />
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-danger-border bg-danger-soft p-6 sm:flex-row sm:items-center sm:gap-6">
        <div className="flex flex-1 gap-3">
          <Siren aria-hidden className="size-8 shrink-0 text-danger" />
          <div className="flex flex-col gap-3">
            <div>
              <h2 className="text-h3 font-bold text-danger-strong">{LANDING_DANGER.title}</h2>
              <p className="text-body">{LANDING_DANGER.text}</p>
            </div>
            <ButtonLink href="/tanda-bahaya" variant="danger" className="w-fit">
              {LANDING_DANGER.cta}
            </ButtonLink>
          </div>
        </div>
        <Illustration name="tanda-bahaya" decorative className="hidden w-48 shrink-0 sm:block lg:w-60" />
      </section>

      <section aria-labelledby="pilar-title">
        <SectionHeader id="pilar-title" eyebrow="Isi website" title="Apa yang Ada di SIGAP DIARE?" />
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {LANDING_PILLARS.map(({ title, text, illustration, tone }) => (
            <li key={title} className={cn("flex flex-col overflow-hidden rounded-xl border", TONES[tone].tile)}>
              <Illustration name={illustration} decorative className="mx-auto w-full max-w-[220px] px-2 pt-3" />
              <div className="flex flex-1 flex-col gap-1 bg-white/70 p-4">
                <h3 className="text-h3 font-bold">{title}</h3>
                <p className="text-caption text-on-surface-variant sm:text-body">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="langkah-title">
        <SectionHeader id="langkah-title" eyebrow="Cara mulai" title="Tiga Langkah Mudah" />
        <ol className="grid gap-3 sm:grid-cols-3 sm:gap-4">
          {LANDING_STEPS.map(({ title, text, Icon }, index) => (
            <li key={title} className="flex gap-4 rounded-xl border border-outline-variant bg-surface p-5">
              <span className="relative flex size-14 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700">
                <Icon aria-hidden className="size-7" />
                <span className="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full bg-tertiary-400 text-caption font-bold text-neutral-900">
                  {index + 1}
                </span>
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-h3 font-bold">{title}</span>
                <span className="text-body text-on-surface-variant">{text}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col items-center gap-4 overflow-hidden rounded-xl bg-linear-to-br from-primary-600 to-primary-800 p-6 text-center text-white sm:flex-row sm:p-8 sm:text-left">
        <Illustration name="sambut" decorative className="w-48 shrink-0 sm:order-last sm:w-60" />
        <div className="flex flex-1 flex-col items-center gap-3 sm:items-start">
          <h2 className="text-h2 font-bold lg:text-h2-lg">{LANDING_CLOSING.title}</h2>
          <p className="max-w-prose text-body-lg text-primary-100">{LANDING_CLOSING.text}</p>
          <ButtonLink href="/daftar" variant="sunny" className="mt-1">
            Daftar Sekarang
            <ArrowRight aria-hidden className="size-5" />
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
