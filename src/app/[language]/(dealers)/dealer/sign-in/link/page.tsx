import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import forms from "@/forms/forms.module.css";
import { isLanguage } from "@/language/language";
import { FrontDoor } from "@/office/FrontDoor";
import { signIn } from "@/signIn/actions";
import { linkWorks } from "@/signIn/signIn";
import { wordsFor } from "@/words/words";

type Props = PageProps<"/[language]/dealer/sign-in/link">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  return { title: wordsFor(language).signIn.confirmTitle, description: null };
}

/**
 * Where the emailed link leads. Opening it changes nothing: signing in takes a tap.
 * Many offices have a mail filter that opens every link first, which would otherwise
 * use up the link before the dealer sees it.
 */
export default async function LinkPage({ params, searchParams }: Props) {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  const words = wordsFor(language).signIn;
  const { token } = await searchParams;
  if (typeof token !== "string" || !(await linkWorks(token))) {
    redirect(`/${language}/dealer/sign-in?link=expired`);
  }

  return (
    <FrontDoor title={words.confirmTitle} words={words}>
      <form action={signIn.bind(null, language)} className={forms.form}>
        <input type="hidden" name="token" value={token} />
        <button className={forms.mainButton}>{words.confirm}</button>
      </form>
    </FrontDoor>
  );
}
