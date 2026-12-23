import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLanguage } from "@/language/language";
import { About } from "@/shopper/About";
import { Footer } from "@/shopper/Footer";
import { wordsFor } from "@/words/words";

type Props = PageProps<"/[language]/about">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  const { about } = wordsFor(language);
  return { title: about.link, description: about.why };
}

export default async function AboutPage({ params }: Props) {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  const words = wordsFor(language);
  return (
    <>
      <About language={language} words={words} />
      <Footer language={language} words={words} />
    </>
  );
}
