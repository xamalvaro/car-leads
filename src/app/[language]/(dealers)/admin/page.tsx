import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddDealerForm } from "@/dealers/AddDealerForm";
import { DealerCard } from "@/dealers/DealerCard";
import { listDealers } from "@/dealers/dealers";
import forms from "@/forms/forms.module.css";
import { isLanguage } from "@/language/language";
import { requireRole } from "@/signIn/session";
import { SignedInBar } from "@/signIn/SignedInBar";
import { wordsFor } from "@/words/words";

type Props = PageProps<"/[language]/admin">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  return { title: wordsFor(language).admin.title, description: null };
}

export default async function AdminPage({ params }: Props) {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  const { admin, signIn, languageNames } = wordsFor(language);
  const { session, user } = await requireRole("admin", language);
  const dealers = await listDealers(session);

  return (
    <main className={forms.page}>
      <h1 className={forms.heading}>{admin.title}</h1>
      <ul className={forms.form}>
        {dealers.map((dealer) => (
          <DealerCard key={dealer.id} dealer={dealer} words={admin} languageNames={languageNames} />
        ))}
      </ul>
      <AddDealerForm words={admin} languageNames={languageNames} />
      <SignedInBar language={language} words={signIn} email={user.email} />
    </main>
  );
}
