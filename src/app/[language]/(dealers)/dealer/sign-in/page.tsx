import type { Metadata } from "next";
import { notFound } from "next/navigation";
import forms from "@/forms/forms.module.css";
import { isLanguage } from "@/language/language";
import { requestSignInLink } from "@/signIn/actions";
import { SignInForm } from "@/signIn/SignInForm";
import { wordsFor } from "@/words/words";

type Props = PageProps<"/[language]/dealer/sign-in">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  const { title, intro } = wordsFor(language).signIn;
  return { title, description: intro };
}

export default async function SignInPage({ params, searchParams }: Props) {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  const { signIn } = wordsFor(language);
  const expired = (await searchParams).link === "expired";

  return (
    <main className={forms.page}>
      <h1 className={forms.heading}>{signIn.title}</h1>
      <SignInForm
        words={signIn}
        expired={expired}
        requestLink={requestSignInLink.bind(null, language)}
      />
    </main>
  );
}
