import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ownDealer } from "@/dealers/dealers";
import forms from "@/forms/forms.module.css";
import { isLanguage } from "@/language/language";
import { countLeads } from "@/leads/leads";
import { requireRole } from "@/signIn/session";
import { SignedInBar } from "@/signIn/SignedInBar";
import { wordsFor } from "@/words/words";

type Props = PageProps<"/[language]/dealer">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  return { title: wordsFor(language).dealerHome.leads, description: null };
}

export default async function DealerPage({ params }: Props) {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  const { signIn, dealerHome } = wordsFor(language);
  const { session, user } = await requireRole("dealer", language);
  const [dealer, leads] = await Promise.all([ownDealer(session), countLeads(session)]);

  return (
    <main className={forms.page}>
      <h1 className={forms.heading}>{dealer.name}</h1>
      <div className={forms.panel}>
        {dealer.paused && <p>{dealerHome.paused}</p>}
        <dl className={forms.facts}>
          <div>
            <dt>{dealerHome.leads}</dt>
            <dd className={forms.number}>{leads}</dd>
          </div>
        </dl>
      </div>
      <SignedInBar language={language} words={signIn} email={user.email} />
    </main>
  );
}
