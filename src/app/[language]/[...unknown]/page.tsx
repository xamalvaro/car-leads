import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLanguage } from "@/language/language";
import { wordsFor } from "@/words/words";

type Props = PageProps<"/[language]/[...unknown]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  return { title: wordsFor(language).notFound.title, description: null };
}

/** Every address that no other page has. What it shows is in ../not-found.tsx. */
export default function UnknownPage() {
  notFound();
}
