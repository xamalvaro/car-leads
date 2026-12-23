import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddDealerForm } from "@/dealers/AddDealerForm";
import { DealerTable } from "@/dealers/DealerTable";
import { listDealers, type Dealer } from "@/dealers/dealers";
import { isLanguage } from "@/language/language";
import { BarGraph, BarGraphChoices } from "@/office/BarGraph";
import { Office } from "@/office/Office";
import office from "@/office/office.module.css";
import { requireRole } from "@/signIn/session";
import { wordsFor } from "@/words/words";

type Props = PageProps<"/[language]/admin">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  return { title: wordsFor(language).admin.title, description: null };
}

/** The ZIP codes that the most dealers serve, at most eight. */
function mostServed(dealers: Dealer[]) {
  const counts = new Map<string, number>();
  for (const zipCode of dealers.flatMap(({ zipCodes }) => zipCodes)) {
    counts.set(zipCode, (counts.get(zipCode) ?? 0) + 1);
  }
  return [...counts]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 8);
}

export default async function AdminPage({ params, searchParams }: Props) {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  const { admin, signIn, languageNames } = wordsFor(language);
  const { session, user } = await requireRole("admin", language);
  const dealers = await listDealers(session);
  const active = dealers.filter(({ paused }) => !paused);
  const paused = dealers.filter(({ paused }) => paused);

  const { show } = await searchParams;
  const shown = show === "active" ? active : show === "paused" ? paused : dealers;
  const home = `/${language}/admin`;

  return (
    <Office
      language={language}
      words={signIn}
      email={user.email}
      graphs={
        <>
          <BarGraphChoices
            title={admin.title}
            total={{
              href: home,
              label: admin.all,
              count: dealers.length,
              current: shown === dealers,
            }}
            bars={[
              {
                href: `${home}?show=active`,
                label: admin.active,
                count: active.length,
                current: shown === active,
              },
              {
                href: `${home}?show=paused`,
                label: admin.paused,
                count: paused.length,
                current: shown === paused,
              },
            ]}
          />
          {active.length > 0 && <BarGraph title={admin.perZipCode} bars={mostServed(active)} />}
        </>
      }
    >
      <h1 className={office.title}>{admin.title}</h1>
      <DealerTable dealers={shown} words={admin} languageNames={languageNames} />
      <AddDealerForm words={admin} languageNames={languageNames} />
    </Office>
  );
}
