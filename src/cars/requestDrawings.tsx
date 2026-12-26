import type { Details } from "@/leads/newLead";
import type { Words } from "@/words/words";
import { Appearing } from "./answerDrawings";
import text from "./answerDrawings.module.css";
import { CarShape } from "./CarDrawing";
import type { CarUse } from "./carUse";
import styles from "./requestDrawings.module.css";

// Each of these stands beside the car, 88 wide with its feet at y = 102.

/** A phone as tall as the car. Its screen shows how the dealer gets in touch. */
export function Phone({ shows }: { shows: Details["contactMethod"] }) {
  return (
    <>
      <rect x="22" y="8" width="46" height="94" rx="7" className={styles.phone} />
      <rect x="26" y="16" width="38" height="75" rx="1" className={styles.phoneScreen} />
      <circle cx="45" cy="96.5" r="2.2" className={styles.phoneButton} />
      <Appearing shown={shows === "call"}>
        <circle cx="45" cy="52" r="13" className={styles.callButton} />
        <path
          d="M39 46c0 7 5 12 12 12l2.5-3.5-4.5-2.5-2 1.5c-2-1-3.5-2.5-4.5-4.5l1.5-2-2.5-4.5z"
          className={styles.onColor}
        />
        <path d="M16 38q-7 14 0 28M9 32q-11 20 0 40M74 38q7 14 0 28M81 32q11 20 0 40" className={styles.ringing} />
      </Appearing>
      <Appearing shown={shows === "text"}>
        <path d="M31 28h28a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H40l-6 6v-6h-3a3 3 0 0 1-3-3V31a3 3 0 0 1 3-3z" className={styles.bubble} />
        <path d="M33 34h23M33 40h15" className={styles.bubbleText} />
        <path d="M34 60h25a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3v5l-5-5H34a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3z" className={styles.reply} />
      </Appearing>
      <Appearing shown={shows === "email"}>
        <rect x="29" y="40" width="32" height="23" rx="2" className={styles.bubble} />
        <path d="M30 42l15 11 15-11" className={styles.bubbleText} />
      </Appearing>
    </>
  );
}

/** A price tag on a stand, for the price the shopper has in mind. */
export function PriceTag({ priceRange, words }: { priceRange: Details["priceRange"]; words: Words }) {
  return (
    <>
      <path d="M44 72v30M30 102h28" className={styles.post} />
      <path d="M44 4 92 26v44a3 3 0 0 1-3 3H-1a3 3 0 0 1-3-3V26z" className={styles.priceTag} />
      <circle cx="44" cy="17" r="4" className={text.tag} />
      <text x="44" y="35" className={text.text} fontSize="9">
        {words.onTheCar.myPrice}
      </text>
      <rect x="0" y="42" width="88" height="22" rx="2" className={text.tag} />
      <Appearing shown={!!priceRange}>
        <text x="44" y="56" className={text.text} fontSize="8.4">
          {priceRange && words.contact.priceRanges[priceRange]}
        </text>
      </Appearing>
    </>
  );
}

const HOURS = { morning: 9, afternoon: 14, evening: 19 };

/** A street clock. Its face shows day or night, its hands the time of day. */
export function StreetClock({ time }: { time: Details["callTime"] }) {
  return (
    <>
      <path d="M44 60v42M34 102h20" className={styles.post} />
      <circle cx="44" cy="36" r="32" className={time === "evening" ? styles.nightFace : styles.face} />
      {Array.from({ length: 12 }, (_, hour) => (
        <path key={hour} d="M44 8v4" transform={`rotate(${hour * 30} 44 36)`} className={styles.tick} />
      ))}
      <g className={time === "evening" ? styles.nightHands : styles.hands}>
        <path d="M44 36V14" />
        <path
          d="M44 36V21"
          className={styles.hourHand}
          style={{ transform: `rotate(${(time ? HOURS[time] : 0) * 30}deg)` }}
        />
      </g>
      <circle cx="44" cy="36" r="2.6" className={styles.pin} />
    </>
  );
}

/** What pays for the car: bills, the dealership, a bank, or nobody knows yet. */
export function PaymentSign({ payment, words }: { payment: Details["payment"]; words: Words["onTheCar"] }) {
  return (
    <>
      <Appearing shown={!payment || payment === "notSure"}>
        <path d="M44 40v62" className={styles.post} />
        <rect x="12" y="8" width="64" height="48" rx="4" className={text.tag} />
        <text x="44" y="46" className={text.text} fontSize="40">
          ?
        </text>
      </Appearing>
      <Appearing shown={payment === "cash"}>
        {[-14, 0, 14].map((turn) => (
          <g key={turn} transform={`rotate(${turn} 44 110)`}>
            <rect x="8" y="32" width="72" height="38" rx="2" className={text.cash} />
            <circle cx="44" cy="51" r="11" className={styles.billMiddle} />
            <text x="44" y="57" className={text.text} fontSize="17">
              $
            </text>
          </g>
        ))}
        <path d="M30 76h28l4 26H26z" className={styles.billHolder} />
      </Appearing>
      <Appearing shown={payment === "dealerFinancing"}>
        <path d="M4 38h80v64H4z" className={styles.building} />
        <path d="M10 60h42v42H10z" className={styles.glass} />
        <path d="M60 60h17v42H60z" className={styles.door} />
        <rect x="-2" y="20" width="92" height="26" rx="2" className={styles.dealerSign} />
        <text x="44" y="38.5" className={`${text.text} ${text.onDark}`} fontSize="16">
          {words.dealership}
        </text>
        <path d="M4 46h80l-6 8-7-8-7 8-7-8-7 8-7-8-7 8-7-8-7 8-7-8-6 8z" className={styles.pennants} />
      </Appearing>
      <Appearing shown={payment === "ownBank"}>
        <path d="M44 4 88 32H0z" className={styles.building} />
        <path d="M4 32h80v14H4zM0 94h88v8H0z" className={styles.building} />
        <text x="44" y="43" className={text.text} fontSize="11">
          {words.bank}
        </text>
        <path d="M10 46h11v48H10zM29 46h11v48H29zM48 46h11v48H48zM67 46h11v48H67z" className={styles.column} />
        <circle cx="44" cy="21" r="6" className={styles.coin} />
      </Appearing>
    </>
  );
}

/** A pay slip that fills in line by line. */
export function PaySlip({
  details: { incomeRange, incomeSource, incomeTime },
  words,
}: {
  details: Pick<Details, "incomeRange" | "incomeSource" | "incomeTime">;
  words: Words;
}) {
  const { incomeRanges, incomeSources, incomeTimes } = words.contact;
  const lines = [
    incomeRange && incomeRanges[incomeRange],
    incomeSource && incomeSources[incomeSource],
    incomeTime && incomeTimes[incomeTime],
  ];
  return (
    <>
      <path d="M14 70v32M74 70v32" className={styles.post} />
      <rect x="-4" y="14" width="96" height="66" rx="2" className={text.paper} />
      <path d="M-3.5 16a1.5 1.5 0 0 1 1.5-1.5h92a1.5 1.5 0 0 1 1.5 1.5v12h-95z" className={text.cardHead} />
      <text x="44" y="24.5" className={`${text.text} ${text.onDark}`} fontSize="8">
        {words.onTheCar.myIncome}
      </text>
      {lines.map((line, index) => (
        <g key={index}>
          <path d={`M4 ${44 + index * 14}h80`} className={text.thinLine} />
          <Appearing shown={!!line}>
            <text x="44" y={41 + index * 14} className={text.text} fontSize="8">
              {line}
            </text>
          </Appearing>
        </g>
      ))}
    </>
  );
}

/** The parking sign in front of the shopper's car, with their first name as they type it. */
export function ParkingSign({ name, words }: { name: string; words: Words["onTheCar"] }) {
  const [first = ""] = name.trim().split(/\s+/);
  const shown = first.slice(0, 12).toUpperCase();
  return (
    <>
      <path d="M44 60v42" className={styles.post} />
      <rect y="6" width="88" height="58" rx="4" className={styles.parkingSign} />
      <rect x="3" y="9" width="82" height="52" rx="2" className={styles.parkingLine} />
      <text x="44" y="24" className={`${text.text} ${text.onDark}`} fontSize="9">
        {words.parkingFor}
      </text>
      <text x="44" y="49" className={`${text.text} ${styles.name}`} fontSize={Math.min(22, 110 / Math.max(shown.length, 1))}>
        {shown || "…"}
      </text>
    </>
  );
}

/** The car they have now, driving in behind the new one. */
export function TradeInCar({
  use,
  asked,
  tradeIn,
  words,
}: {
  use: CarUse;
  asked: boolean;
  tradeIn: Details["tradeIn"];
  words: Words["onTheCar"];
}) {
  const owns = tradeIn === "paidOff" || tradeIn === "stillPaying";
  return (
    <>
      <Appearing shown={asked && !owns}>
        <rect x="20" y="84" width="260" height="22" rx="3" className={text.emptySpot} />
      </Appearing>
      <g className={owns ? `${styles.tradeIn} ${styles.parked}` : styles.tradeIn}>
        <CarShape use={use === "errands" ? "work" : "errands"} />
        <rect x="104" y="14" width="96" height="42" rx="2" className={text.paper} />
        <path d="M104.5 16a1.5 1.5 0 0 1 1.5-1.5h92a1.5 1.5 0 0 1 1.5 1.5v11h-95z" className={text.stickerHead} />
        <text x="152" y="24" className={`${text.text} ${text.onDark}`} fontSize="7.5">
          {words.myTradeIn}
        </text>
        <text x="152" y="45" className={text.text} fontSize="11">
          {owns && words.tradeIns[tradeIn]}
        </text>
      </g>
    </>
  );
}
