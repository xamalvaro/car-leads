"use client";

import { useState, useTransition } from "react";
import forms from "@/forms/forms.module.css";
import { fill, type Words } from "@/words/words";
import styles from "./carPicks.module.css";
import type { Offer, OpenLead } from "./leads";
import { takeBackCars } from "./offerActions";
import { messageLink, offerMessage } from "./offerMessage";
import { OfferPreview } from "./OfferPreview";

type Props = { lead: OpenLead; offer: Offer; sentAt: string; dealerName: string; words: Words };

/** What was sent, by whom and when. We only know that they pressed "Send" here. */
export function SentCars({ lead, offer, sentAt, dealerName, words }: Props) {
  const { carPicks } = words;
  const [news, setNews] = useState("");
  const [working, startWork] = useTransition();
  const message = offerMessage({
    name: lead.name, dealerName, language: lead.language, priceRange: lead.priceRange, cars: offer.cars,
  });

  function copy() {
    navigator.clipboard.writeText(message.body).then(
      () => setNews(carPicks.copied),
      () => setNews(carPicks.problems.failed),
    );
  }

  function takeBack() {
    startWork(async () => {
      try {
        await takeBackCars(lead.id);
      } catch {
        setNews(carPicks.problems.failed);
      }
    });
  }

  return (
    <>
      <div className={styles.sent}>
        <h2 className={forms.title}>{carPicks.sentTitle}</h2>
        <p>{fill(carPicks.sentBy, { person: offer.sentBy, time: sentAt })}</p>
      </div>
      <OfferPreview message={message.body} language={lead.language} words={words} />
      <div className={styles.buttons}>
        <a className={forms.quietButton} href={messageLink(lead, message)}>{carPicks.openAgain}</a>
        <button className={forms.quietButton} onClick={copy}>{carPicks.copy}</button>
        <button className={forms.quietButton} onClick={takeBack} disabled={working}>
          {carPicks.takeBack}
        </button>
      </div>
      <p role="status" className={forms.news}>{news}</p>
    </>
  );
}
