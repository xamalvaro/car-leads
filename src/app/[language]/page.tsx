import { notFound } from "next/navigation";
import { isLanguage } from "@/language/language";
import { Footer } from "@/shopper/Footer";
import { ShopperFlow } from "@/shopper/ShopperFlow";
import { wordsFor } from "@/words/words";

export default async function ShopperPage({ params }: PageProps<"/[language]">) {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  return (
    <>
      <ShopperFlow language={language} />
      <Footer language={language} words={wordsFor(language)} />
    </>
  );
}
