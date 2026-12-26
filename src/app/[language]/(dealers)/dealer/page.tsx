import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ownDealer } from "@/dealers/dealers";
import { isLanguage } from "@/language/language";
import { listLeads } from "@/leads/leads";
import { leadsPerWeek } from "@/leads/leadsPerWeek";
import { LeadTable } from "@/leads/LeadTable";
import table from "@/leads/leadTable.module.css";
import { LEAD_STATUSES, type LeadStatus } from "@/leads/status";
import { byUrgency } from "@/leads/urgency";
import { WeekGraph } from "@/leads/WeekGraph";
import { BarGraphChoices } from "@/office/BarGraph";
import { Office } from "@/office/Office";
import office from "@/office/office.module.css";
import { requireRole } from "@/signIn/session";
import { wordsFor } from "@/words/words";

type Props = PageProps<"/[language]/dealer">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  return { title: wordsFor(language).dealerHome.title, description: null };
}

export default async function DealerPage({ params, searchParams }: Props) {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  const words = wordsFor(language);
  const { admin, dealerHome, languageNames, leadStatus, signIn } = words;
  const { session, user } = await requireRole("dealer", language);
  const [dealer, leads] = await Promise.all([ownDealer(session), listLeads(session)]);

  const { status, sort } = await searchParams;
  const chosen = LEAD_STATUSES.find((name) => name === status);
  const urgent = sort === "urgent";
  const linkTo = (name?: LeadStatus, urgentFirst = urgent) => {
    const choices = new URLSearchParams({
      ...(name && { status: name }), ...(urgentFirst && { sort: "urgent" }),
    });
    return `/${language}/dealer${choices.size ? `?${choices}` : ""}`;
  };
  const withStatus = (name: LeadStatus) => leads.filter((lead) => lead.status === name);
  const shown = chosen ? withStatus(chosen) : leads;

  return (
    <Office
      language={language}
      words={signIn}
      email={user.email}
      graphs={
        <>
          <BarGraphChoices
            title={dealerHome.title}
            total={{ href: linkTo(), label: dealerHome.all, count: leads.length, current: !chosen }}
            bars={LEAD_STATUSES.map((name) => ({
              href: linkTo(name),
              label: leadStatus[name],
              count: withStatus(name).length,
              current: name === chosen,
            }))}
          />
          <WeekGraph
            weeks={leadsPerWeek(leads.map(({ receivedAt }) => receivedAt))}
            language={language}
            words={dealerHome}
          />
        </>
      }
    >
      <h1 className={office.title}>{dealer.name}</h1>
      {dealer.paused && <p className={office.notice}>{dealerHome.paused}</p>}
      {shown.length > 1 && (
        <nav className={table.order} aria-label={dealerHome.order}>
          <Link href={linkTo(chosen, false)} aria-current={urgent ? undefined : "true"}>
            {dealerHome.newest}
          </Link>
          <Link href={linkTo(chosen, true)} aria-current={urgent ? "true" : undefined}>
            {dealerHome.urgent}
          </Link>
        </nav>
      )}
      <LeadTable leads={urgent ? byUrgency(shown) : shown} language={language} words={words} />
      <dl className={office.facts}>
        <div>
          <dt>{admin.zipCodes}</dt>
          <dd>{dealer.zipCodes.join(", ")}</dd>
        </div>
        <div>
          <dt>{admin.languages}</dt>
          <dd>{dealer.languages.map((name) => languageNames[name]).join(", ")}</dd>
        </div>
      </dl>
    </Office>
  );
}
