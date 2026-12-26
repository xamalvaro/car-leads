import type { ReactNode } from "react";
import type { Language } from "@/language/language";
import { asksCall } from "@/leads/newLead";
import { fill, type Words } from "@/words/words";
import { ContactShown } from "./ContactShown";
import { dayName } from "./dayName";
import { contactShown, type DealerRequest } from "./dealerRequest";
import { answerShown, type TapStep } from "./RequestQuestion";
import { listSteps, type RequestStep } from "./requestSteps";
import styles from "./SendScreen.module.css";

/** A screen where an answer can be changed. */
export type Correctable = "carUse" | "zipCode" | RequestStep;

type Line = [label: string, value: ReactNode, step: Correctable];

/** What is about to be sent: who and how to contact, and on request the rest. Each line can still be changed. */
export function SendSummary({
  request: { askIncome, carUse, zipCode, details },
  language,
  words,
  onCorrect,
}: {
  request: DealerRequest;
  language: Language;
  words: Words;
  onCorrect: (step: Correctable) => void;
}) {
  const { contact } = words;
  const { summary } = contact;
  const { request, contactMethod, visitDay, callTime } = details;
  const visit = request === "visit";
  const method = contactMethod ?? "call";
  const lines: Line[] = [
    [summary.you, <>{details.name.trim()}, <ContactShown {...details} contact={contactShown(details)} /></>, "details"],
    [summary.way, visit ? summary.visits[method] : contact.requests[method], "request"],
  ];
  if (visit) {
    lines.push([summary.visitDay, visitDay ? dayName(visitDay, language) : contact.noVisitDay, "visitDay"]);
  }
  if (asksCall(details)) {
    lines.push([summary.callTime, callTime ? contact.timesOfDay[callTime] : summary.anyTime, "callTime"]);
  }

  const { others } = summary;
  const tapped = [...listSteps(details, !!askIncome), "priceRange", "timing"] as (TapStep & keyof typeof others)[];
  const otherLines: Line[] = [
    [others.carUse, carUse && words.carUse[carUse], "carUse"],
    ...tapped.map((step): Line => [others[step], answerShown(step, details, words, language) ?? summary.skipped, step]),
    [others.wantedCar, details.wantedCar.trim() || summary.skipped, "details"],
    [others.zipCode, zipCode, "zipCode"],
  ];

  const list = (label: string, lines: Line[]) => (
    <ul className={styles.summary} aria-label={label}>
      {lines.map(([label, value, step]) => (
        <li key={label}>
          <span>
            {label}: <strong>{value}</strong>
          </span>
          <button
            type="button"
            aria-label={fill(summary.changeWhat, { what: label })}
            onClick={() => onCorrect(step)}
          >
            {summary.change}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div>
      {list(summary.title, lines)}
      <details className={styles.others}>
        <summary>{summary.seeAll}</summary>
        {list(summary.seeAll, otherLines)}
      </details>
    </div>
  );
}
