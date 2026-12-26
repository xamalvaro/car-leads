"use client";

import { useRef, useState, type ReactNode } from "react";
import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import { formatDollars } from "@/money/dollars";
import type { Picked } from "@/stock/pickCars";
import { fill, type Words } from "@/words/words";
import { CarPicks } from "./CarPicks";
import type { Offer, OpenLead } from "./leads";
import { saveDraft } from "./offerDraft";
import { SentCars } from "./SentCars";

type Props = {
  lead: OpenLead;
  /** When each sending went out, in the same order as the lead's offers. */
  times: string[];
  /** Null when there is nothing to pick from, or nobody to send it to. */
  picked: Picked | null;
  dealerName: string;
  language: Language;
  words: Words;
  /** Shown above the bot's cars. */
  children: ReactNode;
};

/** Every sending so far, and the bot's cars for the next one. */
export function CarOffers({ lead, times, picked, dealerName, language, words, children }: Props) {
  const { carPicks } = words;
  const { offers } = lead;
  const [sendsMore, setSendsMore] = useState(false);
  /** The sending this page just answered, or "new" while it asks about the one it just made. */
  const [here, setHere] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const last = offers.at(-1);
  // After a sale, the bot's cars wait until someone asks for them.
  const sold = lead.status === "sold";
  const mayPick = !last || last.confirmed;
  const picks = mayPick && (sendsMore || (!last && !sold));

  /** The same cars come back, checked and with the prices they had, to change or send again. */
  function bringBack(offer: Offer) {
    if (offer !== last) return;
    const stock = picked ? [...picked.picks, ...picked.others] : [];
    saveDraft(
      lead.id,
      offers.at(-2)?.id ?? null,
      offer.cars.flatMap(({ id, price }) => {
        const listed = stock.find(({ car }) => car.id === id)?.car.price;
        return listed === undefined ? [] : [{ id, price: formatDollars(price), listed, checked: true }];
      }),
    );
    setHere(null);
    setSendsMore(true);
    title.current?.focus();
  }

  return (
    <>
      <h2 ref={title} tabIndex={-1} className={forms.title}>{fill(carPicks.title, { name: lead.name })}</h2>
      {problem && <p role="alert" className={forms.problem}>{problem}</p>}
      {offers.map((offer, index) => (
        <SentCars
          key={offer.id}
          lead={lead}
          offer={offer}
          sentAt={times[index]}
          again={index > 0}
          dealerName={dealerName}
          language={language}
          words={words}
          inFocus={here === offer.id || (here === "new" && !offer.confirmed)}
          onConfirmed={() => setHere(offer.id)}
          onTakenBack={() => bringBack(offer)}
        />
      ))}
      {picks && children}
      {picks && picked && (
        <CarPicks
          key={last?.id}
          lead={lead}
          dealerName={dealerName}
          picked={picked}
          after={last?.id ?? null}
          language={language}
          words={words}
          onSent={() => {
            setProblem("");
            setSendsMore(false);
            setHere("new");
          }}
          onAlreadySent={() => {
            setProblem(carPicks.problems.alreadySent);
            title.current?.focus();
          }}
        />
      )}
      {mayPick && !picks && picked && (
        <div>
          <button
            className={sold ? forms.quietButton : forms.mainButton}
            onClick={() => setSendsMore(true)}
          >
            {carPicks.sendMore}
          </button>
        </div>
      )}
    </>
  );
}
