"use client";

import { useId, useRef, useState, useTransition } from "react";
import { CarDrawing, DRAWING_OF } from "@/cars/CarDrawing";
import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import { formatDollars } from "@/money/dollars";
import office from "@/office/office.module.css";
import { carName, formatMiles, listingLink } from "@/stock/car";
import { MOST_CARS, type AskedNote, type Picked, type Suggestion } from "@/stock/pickCars";
import { fill, type Words } from "@/words/words";
import { CarChooser } from "./CarChooser";
import { callsFirst } from "./askedFor";
import styles from "./carPicks.module.css";
import type { OpenLead } from "./leads";
import { sendCars } from "./offerActions";
import { chosen, saveDraft, useDraft, type Choice } from "./offerDraft";
import { isPrice, messageLink, offerMessage, sendsBy } from "./offerMessage";
import { OfferPreview } from "./OfferPreview";
import { openMessage } from "./openMessage";
import { PickCounts } from "./PickCounts";
import { Problem } from "./Problem";

type Props = {
  lead: OpenLead;
  dealerName: string;
  picked: Picked;
  /** The last sending so far. Null before the first one. */
  after: string | null;
  language: Language;
  words: Words;
  onSent: () => void;
  /** Someone else sent cars while this page was open. */
  onAlreadySent: () => void;
};

type ProblemName = keyof Words["carPicks"]["problems"];

/** Null if it is not whole dollars. */
function readPrice(typed: string) {
  const price = /^\$?[\d,]+$/.test(typed.trim()) ? Number(typed.replace(/\D/g, "")) : null;
  return isPrice(price) ? price : null;
}

function noteText(note: AskedNote, { askedNotes }: Words["carPicks"]) {
  switch (note.kind) {
    case "notInStock":
      return fill(askedNotes.notInStock, { car: note.name });
    case "outsideRange":
      return fill(askedNotes.outsideRange, { car: carName(note.car), price: formatDollars(note.car.price) });
    default:
      return askedNotes[note.kind];
  }
}

/** The bot's cars, for a salesperson to check, change and send. */
export function CarPicks({
  lead, dealerName, picked, after, language, words, onSent, onAlreadySent,
}: Props) {
  const { carPicks } = words;
  const choices = useDraft(lead.id, after) ?? picked.picks.map(chosen);
  const setChoices = (changed: Choice[]) => saveDraft(lead.id, after, changed);
  const [problem, setProblem] = useState<ProblemName | null>(null);
  /** What the open list of cars is for: replacing this car, or adding one. */
  const [choosing, setChoosing] = useState<{ replaces: string | null } | null>(null);
  const [sending, startSending] = useTransition();
  const addButton = useRef<HTMLButtonElement>(null);

  // The stock can change while this page is open. A car that is gone drops out here.
  const suggestions = [...picked.picks, ...picked.others];
  const cards = choices.flatMap((choice) => {
    const suggestion = suggestions.find(({ car }) => car.id === choice.id);
    if (!suggestion) return [];
    // Its price in the list changed since, so what was checked no longer holds.
    return [{ choice: suggestion.car.price === choice.listed ? choice : chosen(suggestion), suggestion }];
  });
  const left = suggestions.filter(({ car }) => !cards.some(({ choice }) => choice.id === car.id));

  const messageIn = (language: Language) =>
    offerMessage({
      lead,
      dealerName,
      language,
      again: after !== null,
      cars: cards.map(({ choice, suggestion: { car } }) => ({
        ...car,
        price: readPrice(choice.price) ?? car.price,
      })),
    });

  function change(id: string, changes: Partial<Choice>) {
    setProblem(null);
    setChoices(cards.map(({ choice }) => (choice.id === id ? { ...choice, ...changes } : choice)));
  }

  function choose(suggestion: Suggestion) {
    const replaces = choosing?.replaces;
    setProblem(null);
    setChoices(
      replaces
        ? cards.map(({ choice }) => (choice.id === replaces ? chosen(suggestion) : choice))
        : [...cards.map(({ choice }) => choice), chosen(suggestion)],
    );
    setChoosing(null);
  }

  function takeOut(id: string) {
    setProblem(null);
    setChoices(cards.flatMap(({ choice }) => (choice.id === id ? [] : [choice])));
    // The button that was pressed is gone, so the keyboard needs somewhere to go on.
    requestAnimationFrame(() => addButton.current?.focus());
  }

  function send() {
    const cars = cards.map(({ choice }) => ({ id: choice.id, price: readPrice(choice.price) }));
    if (!cars.length) return setProblem("noCars");
    const priced = cars.flatMap(({ id, price }) => (price === null ? [] : [{ id, price }]));
    if (priced.length < cars.length) return setProblem("price");
    if (!cards.every(({ choice }) => choice.checked)) return setProblem("unchecked");
    setProblem(null);
    startSending(async () => {
      try {
        const result = await sendCars(lead.id, priced, after);
        // First the record, then the message: never a text about a car that was just sold.
        if (result === "saved") {
          openMessage(messageLink(lead, messageIn(lead.language)));
          onSent();
        }
        if (result === "alreadySent") onAlreadySent();
        if (result === "carGone") setProblem("carGone");
      } catch {
        setProblem("failed");
      }
    });
  }

  const few = after
    ? { some: carPicks.fewNew, none: carPicks.noneNew }
    : { some: carPicks.fewFit, none: carPicks.noneFit };
  // The main button is for calling them.
  const calls = callsFirst(lead);

  return (
    <>
      <PickCounts
        counts={picked.counts}
        picked={cards.length}
        hasRange={!!lead.priceRange}
        words={carPicks.counts}
      />
      {!lead.priceRange && <p className={styles.few}>{carPicks.noPriceRange}</p>}
      {picked.notes.length > 0 && (
        <p className={styles.few}>{picked.notes.map((note) => noteText(note, carPicks)).join(" ")}</p>
      )}
      {cards.length < MOST_CARS && picked.picks.length < MOST_CARS && (
        <p className={styles.few}>{picked.picks.length ? few.some : few.none}</p>
      )}
      <ul className={styles.cards}>
        {cards.map(({ choice, suggestion }) => (
          <CarCard
            key={choice.id}
            choice={choice}
            suggestion={suggestion}
            carUse={lead.carUse}
            words={carPicks}
            bodyTypes={words.bodyTypes}
            problem={problem}
            onChange={(changes) => change(choice.id, changes)}
            onSwap={() => setChoosing({ replaces: choice.id })}
            onTakeOut={() => takeOut(choice.id)}
          />
        ))}
        {cards.length < MOST_CARS && left.length > 0 && (
          <li className={styles.empty}>
            <button
              ref={addButton}
              className={forms.quietButton}
              onClick={() => setChoosing({ replaces: null })}
            >
              {carPicks.add}
            </button>
          </li>
        )}
      </ul>
      {choosing && (
        <CarChooser
          suggestions={left}
          words={words}
          onChoose={choose}
          onClose={() => setChoosing(null)}
        />
      )}
      <section className={forms.band}>
        {calls && <h2 className={forms.title}>{carPicks.orSend}</h2>}
        {cards.length > 0 && (
          <OfferPreview
            messageIn={(one) => messageIn(one).body}
            language={lead.language}
            pageLanguage={language}
            words={words}
          />
        )}
        <div className={styles.send}>
          <button
            className={calls ? forms.quietButton : forms.mainButton}
            onClick={send}
            disabled={sending}
          >
            {carPicks.send[sendsBy(lead)]}
          </button>
          {problem && <Problem key={problem} text={carPicks.problems[problem]} />}
          <p className={styles.quiet}>{carPicks.opens[sendsBy(lead)]}</p>
        </div>
      </section>
    </>
  );
}

type CardProps = {
  choice: Choice;
  suggestion: Suggestion;
  carUse: OpenLead["carUse"];
  words: Words["carPicks"];
  bodyTypes: Words["bodyTypes"];
  problem: ProblemName | null;
  onChange: (changes: Partial<Choice>) => void;
  onSwap: () => void;
  onTakeOut: () => void;
};

function CarCard({
  choice, suggestion, carUse, words, bodyTypes, problem, onChange, onSwap, onTakeOut,
}: CardProps) {
  const { car, asked, suitsUse, price, alreadySent } = suggestion;
  const id = useId();
  const name = carName(car);
  const link = listingLink(car);
  // The second half of each: whether it speaks for the car.
  const reasons: [string | false | null, boolean][] = [
    [alreadySent && words.alreadySent, false],
    [asked && words.asked[asked], true],
    [suitsUse && words.suits[carUse], true],
    [price && words.price[price], price === "within"],
  ];

  return (
    <li className={styles.card}>
      <CarDrawing use={DRAWING_OF[car.bodyType]} className={styles.drawing} />
      <h2 className={styles.name}>{name}</h2>
      <p>
        {bodyTypes[car.bodyType]}, {fill(words.miles, { miles: formatMiles(car.miles) })}
        <br />
        <span className={styles.quiet}>{fill(words.stockNumber, { number: car.id })}</span>
      </p>
      {link && (
        // In another tab, so the cars checked so far stay as they are.
        <a
          className={office.contact}
          href={link}
          target="_blank"
          rel="noreferrer"
          aria-label={fill(words.listingOf, { car: name })}
        >
          {words.listing}
        </a>
      )}
      <ul className={styles.reasons}>
        {reasons.map(([reason, good]) =>
          reason ? <li key={reason} data-good={good}>{reason}</li> : null,
        )}
      </ul>
      <div className={forms.field}>
        <label className={forms.label} htmlFor={`${id}-price`}>{words.totalPrice}</label>
        <input
          id={`${id}-price`}
          className={forms.input}
          inputMode="numeric"
          autoComplete="off"
          value={choice.price}
          aria-invalid={problem === "price" && readPrice(choice.price) === null}
          // Another price has to be checked again.
          onChange={(event) => onChange({ price: event.target.value, checked: false })}
        />
      </div>
      <label className={forms.choice}>
        <input
          type="checkbox"
          checked={choice.checked}
          onChange={(event) => onChange({ checked: event.target.checked })}
        />
        {words.confirm}
      </label>
      <div className={styles.buttons}>
        <button
          className={forms.quietButton}
          aria-label={fill(words.swapCar, { car: name })}
          onClick={onSwap}
        >
          {words.swap}
        </button>
        <button
          className={forms.quietButton}
          aria-label={fill(words.removeCar, { car: name })}
          onClick={onTakeOut}
        >
          {words.remove}
        </button>
      </div>
    </li>
  );
}
