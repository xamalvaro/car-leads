import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ownDealer } from "@/dealers/dealers";
import { isLanguage } from "@/language/language";
import { LEAD_STATUSES, listLeads, type LeadStatus } from "@/leads/leads";
import { leadsPerWeek } from "@/leads/leadsPerWeek";
import { LeadTable } from "@/leads/LeadTable";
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

  const { status } = await searchParams;
  const chosen = LEAD_STATUSES.find((name) => name === status);
  const home = `/${language}/dealer`;
  const withStatus = (name: LeadStatus) => leads.filter((lead) => lead.status === name);

  return (
    <Office
      language={language}
      words={signIn}
      email={user.email}
      graphs={
        <>
          <BarGraphChoices
            title={dealerHome.title}
            total={{ href: home, label: dealerHome.all, count: leads.length, current: !chosen }}
            bars={LEAD_STATUSES.map((name) => ({
              href: `${home}?status=${name}`,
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
      <div className={office.heading}>
        <h1 className={office.title}>{dealer.name}</h1>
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
      </div>
      {dealer.paused && <p className={office.notice}>{dealerHome.paused}</p>}
      <LeadTable
        leads={chosen ? withStatus(chosen) : leads}
        language={language}
        words={words}
      />
    </Office>
  );
}
