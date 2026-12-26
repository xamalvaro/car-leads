"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import forms from "@/forms/forms.module.css";
import { formatDollars } from "@/money/dollars";
import { carName } from "@/stock/car";
import { fill, type Words } from "@/words/words";
import styles from "./carPicks.module.css";
import type { Offer, OpenLead } from "./leads";
import { confirmCars, takeBackCars } from "./offerActions";
import { messageLink, offerMessage } from "./offerMessage";
import { OfferPreview } from "./OfferPreview";

type Props = {
  lead: OpenLead;
  offer: Offer;
  sentAt: string;
  dealerName: string;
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
  lead, offer, sentAt, dealerName, words, inFocus, onConfirmed, onTakenBack,
}: Props) {
  const { carPicks } = words;
  const [news, setNews] = useState("");
  const [working, startWork] = useTransition();
  const title = useRef<HTMLHeadingElement>(null);
  const message = offerMessage({
    name: lead.name, dealerName, language: lead.language, priceRange: lead.priceRange, cars: offer.cars,
  });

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
    startWork(async () => {
      try {
        const result = await work();
        if (result === "saved") done();
        else setNews(carPicks.problems.changedMeanwhile);
      } catch {
        setNews(carPicks.problems.failed);
      }
    });
  }

  const takeBack = () =>
    answer(() => takeBackCars(lead.id, offer.id, offer.confirmed), onTakenBack);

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
        <OfferPreview message={message.body} language={lead.language} words={words} />
      </details>
      <div className={styles.buttons}>
        <a className={forms.quietButton} href={messageLink(lead, message)}>{carPicks.openAgain}</a>
        <button className={forms.quietButton} onClick={copy}>{carPicks.copy}</button>
        {offer.confirmed && (
          <button className={forms.quietButton} onClick={takeBack}>{carPicks.takeBack}</button>
        )}
      </div>
      <p role="status" className={forms.news}>{news}</p>
    </section>
  );
}
