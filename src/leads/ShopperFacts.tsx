import Link from "next/link";
import type { Language } from "@/language/language";
import office from "@/office/office.module.css";
import { fill, type Words } from "@/words/words";
import { askedFor, askedForText } from "./askedFor";
import { dayFormat, momentFormat } from "./californiaDay";
import { ContactLinks } from "./ContactLinks";
import styles from "./leadPage.module.css";
import type { OpenLead } from "./leads";
import { downPaymentText, leadSummary } from "./leadSummary";
import { listQuery, type ListView } from "./listView";
import { isOpen } from "./status";
import { waitingText } from "./urgency";

type Props = {
  lead: OpenLead;
  /** The list this person came from. */
  view: ListView;
  language: Language;
  words: Words;
};

type Answer = [string, string | false | 0 | null | undefined];

/** Who the shopper is and everything they told us. Leaves out what they skipped. */
export function ShopperFacts({ lead, view, language, words }: Props) {
  const { carUse, contact, dealerHome, languageNames, leadPage, leadStatus } = words;
  const asked = askedFor(lead);
  const sent = lead.offers.some(({ confirmed }) => confirmed);
  const time = momentFormat(language);
  const day = dayFormat(language);
  const answers: Answer[] = [
    [leadPage.contactMethod, asked.kind === "visit" && contact.contactMethods[lead.contactMethod]],
    [leadPage.timing, lead.timing && contact.timings[lead.timing]],
    [leadPage.wantedCar, lead.wantedCar],
    [leadPage.carUse, carUse[lead.carUse]],
    [leadPage.priceRange, lead.priceRange && contact.priceRanges[lead.priceRange]],
    [
      leadPage.downPayment,
      lead.downPayment === 0
        ? contact.noDownPayment
        : lead.downPayment && downPaymentText(lead.downPayment, words),
    ],
    [leadPage.payment, lead.payment && leadPage.payments[lead.payment]],
    [leadPage.tradeIn, lead.tradeIn && leadPage.tradeIns[lead.tradeIn]],
    [leadPage.incomeRange, lead.incomeRange && contact.incomeRanges[lead.incomeRange]],
    [leadPage.incomeSource, lead.incomeSource && leadPage.incomeSources[lead.incomeSource]],
    [leadPage.incomeTime, lead.incomeTime && contact.incomeTimes[lead.incomeTime]],
    [dealerHome.language, languageNames[lead.language]],
    [dealerHome.zipCode, lead.zipCode],
    [dealerHome.received, time.format(lead.receivedAt)],
  ];

  return (
    <section className={styles.shopper} aria-label={dealerHome.shopper}>
      <Link className={office.contact} href={`/${language}/dealer${listQuery(view)}`}>{leadPage.back}</Link>
      <div className={styles.who}>
        <h1>{lead.name}</h1>
        <span className={office.tag} data-tag={lead.status}>{leadStatus[lead.status]}</span>
        <span>{waitingText(lead, sent, language, words)}</span>
      </div>
      <div className={styles.asked}>
        <strong>{askedForText(lead, language, words)}</strong>
        {asked.kind === "visit" && isOpen(lead.status) && (
          <p>
            {asked.coming
              ? leadPage.asked.confirmTime
              : asked.passed
                ? leadPage.asked.dayPassed
                : leadPage.asked.askDay}
          </p>
        )}
      </div>
      <div>
        <ContactLinks {...lead} />
      </div>
      <p>{leadSummary(lead, language, words)}</p>
      {lead.alsoAsked.map(({ id, receivedAt, status, wantedCar, priceRange }) => (
        <div key={id} className={styles.other}>
          <div className={styles.who}>
            <Link className={office.contact} href={`/${language}/dealer/leads/${id}${listQuery(view)}`}>
              {fill(leadPage.alsoAsked, { day: day.format(receivedAt) })}
            </Link>
            <span className={office.tag} data-tag={status}>{leadStatus[status]}</span>
          </div>
          <Facts
            answers={[
              [leadPage.wantedCar, wantedCar],
              [leadPage.priceRange, priceRange && contact.priceRanges[priceRange]],
            ]}
          />
        </div>
      ))}
      <Facts answers={answers} />
    </section>
  );
}

/** Leaves out what they skipped. */
function Facts({ answers }: { answers: Answer[] }) {
  const facts = answers.filter(([, value]) => value);
  if (!facts.length) return null;
  return (
    <dl className={office.facts}>
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
