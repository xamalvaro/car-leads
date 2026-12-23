import { notFound } from "next/navigation";
import { isLanguage } from "@/language/language";
import { ShopperFlow } from "@/shopper/ShopperFlow";

export default async function ShopperPage({ params }: PageProps<"/[language]">) {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  return <ShopperFlow language={language} />;
}
