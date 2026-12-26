"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import { formatDollars } from "@/money/dollars";
import { carName } from "@/stock/car";
import { fill, type Words } from "@/words/words";
import styles from "./carPicks.module.css";
import type { Offer, OpenLead } from "./leads";
import { confirmCars, takeBackCars } from "./offerActions";
import { messageLink, offerMessage } from "./offerMessage";
import { OfferPreview } from "./OfferPreview";
import { Problem } from "./Problem";

type Props = {
  lead: OpenLead;
  offer: Offer;
  sentAt: string;
  /** They had cars from this dealer before it. */
  again: boolean;
  dealerName: string;
  language: Language;
  words: Words;
  /** Something about it just changed here, so bring it into view. */
  inFocus: boolean;
  onConfirmed: () => void;
  onTakenBack: () => void;
};

/**
 * One sending: what, by whom and when. Until someone answers "Did you send it?" we only
 * know that their texting or email app was opened.
 */
export function SentCars({
  lead, offer, sentAt, again, dealerName, language, words, inFocus, onConfirmed, onTakenBack,
}: Props) {
  const { carPicks } = words;
  const [news, setNews] = useState("");
  /** What went wrong, below the buttons where someone pressed. */
  const [problem, setProblem] = useState<{ at: "question" | "sent"; text: string } | null>(null);
  const [working, startWork] = useTransition();
  const title = useRef<HTMLHeadingElement>(null);
  const messageIn = (language: Language) =>
    offerMessage({
      lead, dealerName, language, again, cars: offer.cars,
      // Until it is sent, it can still ask about a visit as things are now.
      at: offer.confirmed ? offer.sentAt : undefined,
    });
  const message = messageIn(lead.language);

  useEffect(() => {
    if (!inFocus) return;
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView({ block: "center" });
  }, [inFocus, offer.confirmed]);

  function copy() {
    navigator.clipboard.writeText(message.body).then(
      () => setNews(carPicks.copied),
      () => setNews(carPicks.problems.failed),
    );
  }

  function answer(work: () => Promise<"saved" | "changedMeanwhile">, done: () => void) {
    if (working) return;
    const at = offer.confirmed ? "sent" : "question";
    setProblem(null);
    startWork(async () => {
      try {
        const result = await work();
        if (result === "saved") done();
        else setProblem({ at, text: carPicks.problems.changedMeanwhile });
      } catch {
        setProblem({ at, text: carPicks.problems.failed });
      }
    });
  }

  const takeBack = () =>
    answer(() => takeBackCars(lead.id, offer.id, offer.confirmed), onTakenBack);

  const problemAt = (place: NonNullable<typeof problem>["at"]) =>
    problem?.at === place && <Problem text={problem.text} />;

  return (
    <section className={styles.sent} data-confirmed={offer.confirmed} aria-labelledby={`sent-${offer.id}`}>
      <h2 id={`sent-${offer.id}`} ref={title} tabIndex={-1} className={forms.title}>
        {offer.confirmed ? carPicks.sentTitle : carPicks.question}
      </h2>
      {!offer.confirmed && (
        <>
          <p>{carPicks.questionHelp}</p>
          <div className={styles.buttons}>
            <button
              className={forms.mainButton}
              onClick={() => answer(() => confirmCars(lead.id, offer.id), onConfirmed)}
            >
              {carPicks.yes}
            </button>
            <button className={forms.quietButton} onClick={takeBack}>{carPicks.no}</button>
          </div>
        </>
      )}
      {problemAt("question")}
      <p>
        {fill(offer.confirmed ? carPicks.sentBy : carPicks.openedBy, { person: offer.sentBy, time: sentAt })}
      </p>
      <ul className={styles.sentCars}>
        {offer.cars.map((car) => (
          <li key={car.id}>
            {carName(car)}, {formatDollars(car.price)}
          </li>
        ))}
      </ul>
      <details>
        <summary>{carPicks.messageTitle}</summary>
        <OfferPreview
          messageIn={(one) => messageIn(one).body}
          language={lead.language}
          pageLanguage={language}
          words={words}
        />
      </details>
      <div className={styles.buttons}>
        <a className={forms.quietButton} href={messageLink(lead, message)}>{carPicks.openAgain}</a>
        <button className={forms.quietButton} onClick={copy}>{carPicks.copy}</button>
        {offer.confirmed && (
          <button className={forms.quietButton} onClick={takeBack}>{carPicks.takeBack}</button>
        )}
      </div>
      {problemAt("sent")}
      <p role="status" className={forms.news}>{news}</p>
    </section>
  );
}
