import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { isLanguage } from "@/language/language";
import { listDealerNames } from "@/matching/matching";
import { Dealerships } from "@/shopper/Dealerships";
import { Footer } from "@/shopper/Footer";
import { wordsFor } from "@/words/words";

type Props = PageProps<"/[language]/dealerships">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  const { dealerships } = wordsFor(language);
  return { title: dealerships.title, description: dealerships.help };
}

export default async function DealershipsPage({ params }: Props) {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  // Dealers can join or pause at any time, so the list is never built ahead
  await connection();
  const words = wordsFor(language);
  return (
    <>
      <Dealerships names={await listDealerNames()} language={language} words={words} />
      <Footer language={language} words={words} />
    </>
  );
}
