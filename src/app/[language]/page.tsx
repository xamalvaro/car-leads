import { notFound } from "next/navigation";
import { ParkingLot } from "@/cars/ParkingLot";
import { isLanguage } from "@/language/language";
import { wordsFor } from "@/words/words";
import styles from "./page.module.css";

export default async function LandingPage({ params }: PageProps<"/[language]">) {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  const { landing, carUse } = wordsFor(language);

  return (
    <main className={styles.landing}>
      <h1 className={styles.headline}>{landing.headline}</h1>
      <p>{landing.intro}</p>
      <ul className={styles.promises}>
        {Object.values(landing.promises).map((promise) => (
          <li key={promise}>{promise}</li>
        ))}
      </ul>
      <ParkingLot question={landing.carUseQuestion} useNames={carUse} />
    </main>
  );
}
