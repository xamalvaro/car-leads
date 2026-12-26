import Link from "next/link";
import type { Language } from "@/language/language";
import { Office } from "@/office/Office";
import office from "@/office/office.module.css";
import { pickCars } from "@/stock/pickCars";
import type { Stock } from "@/stock/stock";
import { fill, type Words } from "@/words/words";
import { momentFormat } from "./californiaDay";
import styles from "./carPicks.module.css";
import { CarPicks } from "./CarPicks";
import { ContactLinks } from "./ContactLinks";
import type { OpenLead } from "./leads";
import { SentCars } from "./SentCars";

type Props = {
  lead: OpenLead;
  stock: Stock | null;
  dealerName: string;
  /** Who is signed in. */
  email: string;
  language: Language;
  words: Words;
};

/** One lead: who it is at the side, and next to it the cars to check and send. */
export function LeadScreen({ lead, stock, dealerName, email, language, words }: Props) {
  const { carPicks, signIn } = words;
  const time = momentFormat(language);
  const shared = { lead, dealerName, words };

  let cars;
  if (lead.offer) {
    cars = <SentCars {...shared} offer={lead.offer} sentAt={time.format(lead.offer.sentAt)} />;
  } else if (!stock?.cars.length) {
    cars = <p className={office.notice}>{carPicks.noStock}</p>;
  } else {
    const picked = pickCars(stock.cars, lead);
    const { inStock, inRange, fitting } = picked.counts;
    const steps = [
      [inStock, carPicks.counts.inStock],
      ...(lead.priceRange ? [[inRange, carPicks.counts.inRange]] : []),
      [fitting, carPicks.counts.fitting],
      [picked.picks.length, carPicks.counts.picked],
    ];
    cars = (
      <>
        <div>
          <p>{carPicks.intro}</p>
          <p className={styles.quiet}>
            {fill(carPicks.updated, { time: time.format(stock.updatedAt) })}
          </p>
        </div>
        <ol className={styles.counts}>
          {steps.map(([count, label]) => (
            <li key={label}>
              <strong>{count}</strong> {label}
            </li>
          ))}
        </ol>
        <CarPicks {...shared} picked={picked} />
      </>
    );
  }

  return (
    <Office
      language={language}
      words={signIn}
      email={email}
      graphs={<ShopperFacts lead={lead} language={language} words={words} />}
    >
      <h1 className={office.title}>{fill(carPicks.title, { name: lead.name })}</h1>
      {cars}
    </Office>
  );
}

/** What the shopper told us that helps to pick and send cars. Leaves out what they skipped. */
function ShopperFacts({ lead, language, words }: Pick<Props, "lead" | "language" | "words">) {
  const { carUse, contact, dealerHome, languageNames, leadPage, leadStatus } = words;
  const facts = [
    [leadPage.carUse, carUse[lead.carUse]],
    [leadPage.priceRange, lead.priceRange && contact.priceRanges[lead.priceRange]],
    [leadPage.wantedCar, lead.wantedCar],
    [leadPage.timing, lead.timing && contact.timings[lead.timing]],
    [leadPage.contactMethod, contact.contactMethods[lead.contactMethod]],
    [dealerHome.language, languageNames[lead.language]],
    [dealerHome.received, momentFormat(language).format(lead.receivedAt)],
  ].filter(([, value]) => value);

  return (
    <section className={styles.shopper} aria-label={dealerHome.shopper}>
      <Link className={office.contact} href={`/${language}/dealer`}>{leadPage.back}</Link>
      <p className={styles.who}>
        <strong>{lead.name}</strong>{" "}
        <span className={office.tag} data-tag={lead.status}>{leadStatus[lead.status]}</span>
      </p>
      <div>
        <ContactLinks {...lead} />
      </div>
      <dl className={office.facts}>
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
