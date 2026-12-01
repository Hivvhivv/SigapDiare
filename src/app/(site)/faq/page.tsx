import { ChevronDown, MessageCircle, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/illustrations/empty-state";
import { Container, PageHeader } from "@/components/layout/page-header";
import { buttonClass } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { inputClass } from "@/components/ui/field";
import { FAQ_SEARCH } from "@/content/copy/faq";
import { FAQ_QUERY_MAX, filterFaqGroups } from "@/lib/faq/search";
import { requireRespondent } from "@/server/guards";
import { listFaqForReader } from "@/server/queries/faq";
import { getSupportContact, getSupportWhatsapp } from "@/server/queries/settings";

export const metadata: Metadata = { title: "Tanya Jawab (FAQ)" };

export default async function FaqPage(props: PageProps<"/faq">) {
  await requireRespondent();
  const { q } = await props.searchParams;
  const query = typeof q === "string" ? q.slice(0, FAQ_QUERY_MAX) : "";
  const [allGroups, whatsapp, contact] = await Promise.all([listFaqForReader(), getSupportWhatsapp(), getSupportContact()]);
  const { groups, terms, count } = filterFaqGroups(allGroups, query);
  const searching = terms.length > 0;

  return (
    <Container narrow>
      <PageHeader
        title="Tanya Jawab"
        description="Pertanyaan yang sering diajukan orang tua seputar diare dan penggunaan website."
        illustration="tanya-jawab"
      />
      {allGroups.length === 0 ? (
        <Callout variant="info">Jawaban sedang disiapkan dan ditinjau tenaga kesehatan.</Callout>
      ) : (
        <form method="get" role="search" className="mb-6 flex flex-col gap-2">
          <label htmlFor="faq-q" className="text-label font-semibold">
            {FAQ_SEARCH.label}
          </label>
          <div className="flex gap-2">
            <input
              id="faq-q"
              name="q"
              type="search"
              defaultValue={query}
              maxLength={FAQ_QUERY_MAX}
              placeholder={FAQ_SEARCH.placeholder}
              className={inputClass}
            />
            <button type="submit" className={buttonClass("primary", "md", "shrink-0")}>
              <Search aria-hidden className="size-5" />
              <span className="sr-only sm:not-sr-only">{FAQ_SEARCH.submit}</span>
            </button>
          </div>
          {searching && (
            <p aria-live="polite" className="flex flex-wrap items-center gap-x-3 text-caption text-on-surface-variant">
              {count} pertanyaan cocok dengan “{query.trim()}”.
              <Link href="/faq" className="font-semibold text-primary-700 hover:underline">
                {FAQ_SEARCH.reset}
              </Link>
            </p>
          )}
        </form>
      )}
      {searching && count === 0 && <EmptyState illustration="mengenal-diare">{FAQ_SEARCH.none}</EmptyState>}
      <div className="flex flex-col gap-8">
        {groups.map(([category, faqs]) => (
          <section key={category}>
            <h2 className="mb-3 text-h3 font-bold">{category}</h2>
            <div className="flex flex-col gap-3">
              {faqs.map((faq) => (
                <details key={faq.id} open={searching} className="group rounded-lg border border-outline-variant bg-surface">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 text-[1.0625rem] font-semibold [&::-webkit-details-marker]:hidden">
                    {faq.question}
                    <ChevronDown aria-hidden className="size-5 shrink-0 text-on-surface-variant transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="px-5 pb-5 text-body whitespace-pre-line text-on-surface-variant">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
      <section aria-labelledby="help-title" className="mt-10 flex flex-col gap-3 rounded-xl border border-primary-100 bg-primary-50 p-6">
        <h2 id="help-title" className="text-h3 font-bold">
          Masih ada pertanyaan?
        </h2>
        <p className="text-body text-on-surface-variant">
          {contact ?? "Hubungi pengelola SIGAP DIARE. Untuk kondisi si kecil yang mengkhawatirkan, segera ke fasilitas kesehatan terdekat."}
        </p>
        {whatsapp && (
          <a
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 w-fit items-center gap-2 rounded-full bg-primary-600 px-6 text-label font-semibold text-white hover:bg-primary-700"
          >
            <MessageCircle aria-hidden className="size-5" />
            Tanya Admin via WhatsApp
          </a>
        )}
      </section>
    </Container>
  );
}
