import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddDealerForm } from "@/dealers/AddDealerForm";
import { DealerTable } from "@/dealers/DealerTable";
import { listDealers } from "@/dealers/dealers";
import { isLanguage } from "@/language/language";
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
      baysLabel={admin.title}
      bays={[
        { href: home, label: admin.all, count: dealers.length, current: shown === dealers },
        {
          href: `${home}?show=active`,
          label: admin.active,
          count: active.length,
          current: shown === active,
          car: "errands",
        },
        {
          href: `${home}?show=paused`,
          label: admin.paused,
          count: paused.length,
          current: shown === paused,
          car: "work",
        },
      ]}
    >
      <h1 className={office.title}>{admin.title}</h1>
      <DealerTable dealers={shown} words={admin} languageNames={languageNames} />
      <AddDealerForm words={admin} languageNames={languageNames} />
    </Office>
  );
}
