import type { Language } from "@/language/language";
import { Office } from "@/office/Office";
import office from "@/office/office.module.css";
import { pickCars } from "@/stock/pickCars";
import type { Stock } from "@/stock/stock";
import { fill, type Words } from "@/words/words";
import { wantsCall } from "./askedFor";
import { momentFormat } from "./californiaDay";
import { CarOffers } from "./CarOffers";
import styles from "./carPicks.module.css";
import { LeadProgress } from "./LeadProgress";
import type { OpenLead } from "./leads";
import { ShopperFacts } from "./ShopperFacts";
import { standing, triesOf, type LeadEvent } from "./status";

type Props = {
  lead: OpenLead;
  stock: Stock | null;
  dealerName: string;
  /** Who is signed in. */
  email: string;
  language: Language;
  words: Words;
};

/** One lead: who it is at the side, and next to it what to do and the cars to send. */
export function LeadScreen({ lead, stock, dealerName, email, language, words }: Props) {
  const { carPicks, contact, leadPage, signIn } = words;
  const time = momentFormat(language);
  const callsFirst = wantsCall(lead);
  const tries = triesOf(lead.history);
  const last = standing(lead.history).at(-1);
  // Nobody sends cars or calls about a wrong number.
  const isBad = lead.status === "bad";

  const sentIds = new Set(lead.offers.flatMap(({ cars }) => cars.map(({ id }) => id)));
  const picked = stock?.cars.length && !isBad ? pickCars(stock.cars, lead, sentIds) : null;

  return (
    <Office
      language={language}
      words={signIn}
      email={email}
      graphs={<ShopperFacts lead={lead} language={language} words={words} />}
    >
      <LeadProgress
        lead={{ id: lead.id, status: lead.status, badReason: lead.badReason }}
        seen={lead.history.length}
        lastChange={
          last
            ? fill(leadPage.lastChange, {
                what: eventText(last, words), person: last.by, time: time.format(last.at),
              })
            : null
        }
        call={
          callsFirst && lead.mobile && !isBad
            ? {
                name: lead.name,
                mobile: lead.mobile,
                bestTime: lead.callTime
                  ? fill(leadPage.bestTime, { time: contact.timesOfDay[lead.callTime].toLowerCase() })
                  : null,
                tries: tries.last
                  ? fill(leadPage.tries, { count: String(tries.count), time: time.format(tries.last) })
                  : null,
              }
            : null
        }
        words={words}
      />
      {(!isBad || lead.offers.length > 0) && (
        <CarOffers
          lead={lead}
          times={lead.offers.map(({ sentAt }) => time.format(sentAt))}
          picked={picked}
          dealerName={dealerName}
          words={words}
        >
          {picked && stock ? (
            <>
              <div>
                <p>{callsFirst ? carPicks.introCall : carPicks.intro}</p>
                <p className={styles.quiet}>
                  {fill(carPicks.updated, { time: time.format(stock.updatedAt) })}
                </p>
              </div>
              <Counts picked={picked} hasRange={!!lead.priceRange} words={carPicks} />
            </>
          ) : (
            !isBad && <p className={office.notice}>{carPicks.noStock}</p>
          )}
        </CarOffers>
      )}
    </Office>
  );
}

type CountsProps = {
  picked: ReturnType<typeof pickCars>;
  hasRange: boolean;
  words: Words["carPicks"];
};

function Counts({ picked: { counts, picks }, hasRange, words }: CountsProps) {
  const steps = [
    [counts.inStock, words.counts.inStock],
    ...(hasRange ? [[counts.inRange, words.counts.inRange]] : []),
    [counts.fitting, words.counts.fitting],
    [picks.length, words.counts.picked],
  ];
  return (
    <ol className={styles.counts}>
      {steps.map(([count, label]) => (
        <li key={label}>
          <strong>{count}</strong> {label}
        </li>
      ))}
    </ol>
  );
}

function eventText({ call, after }: LeadEvent, { leadPage, leadStatus }: Words) {
  if (call) return call === "reached" ? leadPage.calledReached : leadPage.calledNoAnswer;
  return after.badReason
    ? fill(leadPage.badBecause, { reason: leadPage.badReasons[after.badReason] })
    : leadStatus[after.status];
}
