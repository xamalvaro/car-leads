import type { Language } from "@/language/language";
import { Office } from "@/office/Office";
import office from "@/office/office.module.css";
import { pickCars } from "@/stock/pickCars";
import type { Stock } from "@/stock/stock";
import { fill, type Words } from "@/words/words";
import { callsFirst } from "./askedFor";
import { momentFormat } from "./californiaDay";
import { CarOffers } from "./CarOffers";
import styles from "./carPicks.module.css";
import { LeadProgress } from "./LeadProgress";
import type { OpenLead } from "./leads";
import type { ListView } from "./listView";
import { ShopperFacts } from "./ShopperFacts";
import { standing, triesOf, type LeadEvent } from "./status";

type Props = {
  lead: OpenLead;
  stock: Stock | null;
  dealerName: string;
  /** The list this person came from. */
  view: ListView;
  /** Who is signed in. */
  email: string;
  language: Language;
  words: Words;
};

/** One lead: who it is at the side, and next to it what to do and the cars to send. */
export function LeadScreen({ lead, stock, dealerName, view, email, language, words }: Props) {
  const { carPicks, contact, leadPage, signIn } = words;
  const time = momentFormat(language);
  const calls = callsFirst(lead);
  const tries = triesOf(lead.history);
  const last = standing(lead.history).at(-1);
  // Nobody sends cars or calls about a wrong number.
  const isBad = lead.status === "bad";
  const isSold = lead.status === "sold";

  const sentIds = new Set(lead.offers.flatMap(({ cars }) => cars.map(({ id }) => id)));
  const picked = stock?.cars.length && !isBad ? pickCars(stock.cars, lead, sentIds) : null;

  return (
    <Office
      language={language}
      words={signIn}
      email={email}
      graphs={<ShopperFacts lead={lead} view={view} language={language} words={words} />}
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
          calls && lead.mobile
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
      {(lead.offers.length > 0 || (isSold ? picked : !isBad)) && (
        <CarOffers
          // Selling a car puts away the cars that were being picked.
          key={String(isSold)}
          lead={lead}
          times={lead.offers.map(({ sentAt }) => time.format(sentAt))}
          picked={picked}
          dealerName={dealerName}
          language={language}
          words={words}
        >
          {picked && stock ? (
            <div>
              <p>{calls ? carPicks.introCall : carPicks.intro}</p>
              <p className={styles.quiet}>
                {fill(carPicks.updated, { time: time.format(stock.updatedAt) })}
              </p>
            </div>
          ) : (
            !isBad && <p className={office.notice}>{carPicks.noStock}</p>
          )}
        </CarOffers>
      )}
    </Office>
  );
}

function eventText({ call, after }: LeadEvent, { leadPage, leadStatus }: Words) {
  if (call) return call === "reached" ? leadPage.calledReached : leadPage.calledNoAnswer;
  return after.badReason
    ? fill(leadPage.badBecause, { reason: leadPage.badReasons[after.badReason] })
    : leadStatus[after.status];
}
