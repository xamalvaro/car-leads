import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ownDealer } from "@/dealers/dealers";
import { isLanguage } from "@/language/language";
import type { CarUse } from "@/cars/carUse";
import { LEAD_STATUSES, listLeads, type LeadStatus } from "@/leads/leads";
import { LeadTable } from "@/leads/LeadTable";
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

const CARS: Record<LeadStatus, CarUse> = {
  new: "family",
  reached: "work",
  came_in: "school",
  sold: "errands",
};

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
      baysLabel={dealerHome.title}
      bays={[
        { href: home, label: dealerHome.all, count: leads.length, current: !chosen },
        ...LEAD_STATUSES.map((name) => ({
          href: `${home}?status=${name}`,
          label: leadStatus[name],
          count: withStatus(name).length,
          current: name === chosen,
          car: CARS[name],
        })),
      ]}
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
