import type { ReactNode } from "react";
import type { Language } from "@/language/language";
import { asksCall, type Details } from "@/leads/newLead";
import { fill, type Words } from "@/words/words";
import { ContactShown } from "./ContactShown";
import { dayName } from "./dayName";
import { contactShown } from "./dealerRequest";
import type { RequestStep } from "./requestSteps";
import styles from "./SendScreen.module.css";

/** Who and how to contact, before it is sent. Each line can still be changed. */
export function SendSummary({
  details,
  language,
  words: { contact },
  onCorrect,
}: {
  details: Details;
  language: Language;
  words: Words;
  onCorrect: (step: RequestStep) => void;
}) {
  const { summary } = contact;
  const { request, contactMethod, visitDay, callTime } = details;
  const visit = request === "visit";
  const method = contactMethod ?? "call";
  const lines: [label: string, value: ReactNode, step: RequestStep][] = [
    [summary.you, <>{details.name.trim()}, <ContactShown {...details} contact={contactShown(details)} /></>, "details"],
    [summary.way, visit ? summary.visits[method] : contact.requests[method], "request"],
  ];
  if (visit) {
    lines.push([summary.visitDay, visitDay ? dayName(visitDay, language) : contact.noVisitDay, "visitDay"]);
  }
  if (asksCall(details)) {
    lines.push([summary.callTime, callTime ? contact.timesOfDay[callTime] : summary.anyTime, "callTime"]);
  }

  return (
    <ul className={styles.summary} aria-label={summary.title}>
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
}
