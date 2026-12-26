import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ownDealer } from "@/dealers/dealers";
import { isLanguage } from "@/language/language";
import { openLead } from "@/leads/leads";
import { LeadScreen } from "@/leads/LeadScreen";
import { readListView } from "@/leads/listView";
import { requireRole } from "@/signIn/session";
import { ownStock } from "@/stock/stock";
import { wordsFor } from "@/words/words";

type Props = PageProps<"/[language]/dealer/leads/[lead]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  // Without the shopper's name, which would stay in the browser's history.
  return { title: wordsFor(language).dealerHome.shopper, description: null };
}

export default async function LeadPage({ params, searchParams }: Props) {
  const { language, lead: leadId } = await params;
  if (!isLanguage(language)) notFound();
  const { session, user } = await requireRole("dealer", language);
  const [dealer, lead, stock] = await Promise.all([
    ownDealer(session),
    openLead(session, leadId),
    ownStock(session),
  ]);
  if (!lead) notFound();

  return (
    <LeadScreen
      lead={lead}
      stock={stock}
      dealerName={dealer.name}
      view={readListView(await searchParams)}
      email={user.email}
      language={language}
      words={wordsFor(language)}
    />
  );
}
