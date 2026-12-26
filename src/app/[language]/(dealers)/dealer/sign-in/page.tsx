import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { isLanguage } from "@/language/language";
import { FrontDoor } from "@/office/FrontDoor";
import { requestSignInLink } from "@/signIn/actions";
import { homePage, signedIn } from "@/signIn/session";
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
  const current = await signedIn();
  if (current) redirect(homePage(language, current.user.role));
  const { signIn } = wordsFor(language);
  const expired = (await searchParams).link === "expired";

  return (
    <FrontDoor title={signIn.title} words={signIn}>
      <SignInForm
        words={signIn}
        expired={expired}
        requestLink={requestSignInLink.bind(null, language)}
      />
    </FrontDoor>
  );
}
