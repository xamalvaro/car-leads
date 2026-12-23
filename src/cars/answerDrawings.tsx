import type { ReactNode } from "react";
import { UNSURE, type Amount, type Timing } from "@/budgetPlan/budgetPlan";
import type { Language } from "@/language/language";
import { californiaDay } from "@/leads/californiaDay";
import { formatDollars } from "@/money/dollars";
import type { Words } from "@/words/words";
import styles from "./answerDrawings.module.css";
import { calendarDays } from "./calendarDays";

type SceneWords = Words["onTheCar"];

const BUNDLE = 500;
// How far each bundle of cash sits from straight, from the bottom up
const BUNDLE_SHIFTS = [0, 2, -1.5, 1, -1, 1.5];

export function amountText(amount: Amount | undefined) {
  if (amount === undefined) return "";
  return amount === UNSURE ? "?" : formatDollars(amount);
}

/** Something that appears once its question is answered. */
export function Appearing({
  shown,
  className = "",
  children,
}: {
  shown: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <g className={`${styles.answer} ${shown ? styles.shown : ""} ${className}`}>
      {children}
    </g>
  );
}

/**
 * The paper sheet in a new car's window, 53 by 36. It says whose number it is,
 * so nobody takes it for the price of the car.
 */
export function WindowSticker({ amount, words }: { amount?: Amount; words: SceneWords }) {
  const text = amountText(amount);
  return (
    <>
      <rect width="53" height="36" rx="1.2" className={styles.paper} />
      <path d="M.4 1.5a1 1 0 0 1 1-1h50.2a1 1 0 0 1 1 1V8.4H.4z" className={styles.stickerHead} />
      <text x="26.5" y="6.1" className={`${styles.text} ${styles.onDark}`} fontSize="4.5">
        {words.myMonthlyTotal}
      </text>
      <text x="26.5" y="21.6" className={styles.text} fontSize={text.length > 6 ? 11 : 14.5}>
        {text}
      </text>
      <path d="M3.5 25h46" className={styles.thinLine} />
      <text x="26.5" y="29.8" className={styles.text} fontSize="3.5">
        {words.everythingTogether}
      </text>
      <path
        d="M4 31.8h1.2v2.6H4zm2 0h.6v2.6H6zm1.6 0h1.6v2.6H7.6zm2.4 0h.6v2.6H10zm1.6 0h1.2v2.6h-1.2zm2.2 0h.5v2.6h-.5zm1.4 0h1.7v2.6h-1.7z"
        className={styles.ink}
      />
      <text x="49" y="34.4" className={`${styles.text} ${styles.atEnd}`} fontSize="3.4">
        {words.everyMonth}
      </text>
    </>
  );
}

/** The card a driver carries, taped to the hood. 46 by 30. */
export function InsuranceCard({ amount, words }: { amount?: Amount; words: SceneWords }) {
  return (
    <>
      <rect width="46" height="30" rx="2" className={styles.paper} />
      <path d="M.4 2.4a2 2 0 0 1 2-2h41.2a2 2 0 0 1 2 2V8H.4z" className={styles.cardHead} />
      <text x="23" y="5.9" className={`${styles.text} ${styles.onDark}`} fontSize="4.3">
        {words.myInsurance}
      </text>
      <text x="23" y="19.8" className={styles.text} fontSize="11">
        {amountText(amount)}
      </text>
      <text x="23" y="26" className={styles.text} fontSize="4">
        {words.everyMonth}
      </text>
      <path d="M16-2.5h14v5H16z" className={styles.tape} />
    </>
  );
}

/** One bundle for every $500, standing on the curb. `x` is its middle. */
export function CashStack({ x, asked, amount }: { x: number; asked: boolean; amount?: Amount }) {
  const bundles = typeof amount === "number" ? Math.min(BUNDLE_SHIFTS.length, Math.ceil(amount / BUNDLE)) : 0;
  const answered = amount !== undefined;
  return (
    <>
      <Appearing shown={(asked || answered) && !bundles}>
        <rect x={x - 22} y="97" width="44" height="12" rx="2" className={styles.emptySpot} />
      </Appearing>
      {BUNDLE_SHIFTS.map((shift, index) => (
        <g
          key={index}
          className={index < bundles ? `${styles.bundle} ${styles.landed}` : styles.bundle}
          style={{ transitionDelay: `calc(var(--motion-answer) * ${index * 0.08})` }}
        >
          <g transform={`translate(${x - 22 + shift} ${103 - index * 6})`}>
            <rect width="44" height="6" rx="1" className={styles.cash} />
            <path d="M2 2h40M2 4h40" className={styles.cashLines} />
            <rect x="17" width="10" height="6" className={styles.cashBand} />
          </g>
        </g>
      ))}
      <Appearing shown={answered} className={styles.label}>
        {/* Moves with the height of the stack */}
        <g className={styles.sliding} style={{ transform: `translate(${x}px, ${bundles ? 100 - bundles * 6 : 88}px)` }}>
          <rect x="-17" y="-6.5" width="34" height="13" rx="2" className={styles.tag} />
          <text y="2.6" className={styles.text} fontSize="7.4">
            {amountText(amount)}
          </text>
        </g>
      </Appearing>
    </>
  );
}

/** This month on a stand, 88 by 102. Yellow days: the ones left to buy, or the visit. */
export function Calendar({
  timing,
  visitDay,
  language,
  words,
}: {
  timing?: Timing;
  visitDay?: string | null;
  language: Language;
  words: SceneWords;
}) {
  const today = californiaDay(new Date());
  const month = new Date(today).toLocaleDateString(language, { month: "long", timeZone: "UTC" });
  return (
    <>
      <path d="M12 84v18M76 84v18" className={styles.post} />
      <rect y="4" width="88" height="84" rx="3" className={styles.paper} />
      <path d="M0 7a3 3 0 0 1 3-3h82a3 3 0 0 1 3 3v12H0z" className={styles.calendarHead} />
      <path d="M16 0v8M72 0v8" className={styles.ring} />
      <text x="44" y="15.5" className={`${styles.text} ${styles.month}`} fontSize="9">
        {month}
      </text>
      {calendarDays(today, visitDay ?? timing).map(({ number, inMonth, daysAway, marked }, index) => (
        <g key={index} transform={`translate(${5 + (index % 7) * 11.1} ${22.5 + Math.floor(index / 7) * 10.6})`}>
          <rect width="10.3" height="9.8" rx="1" className={styles.day} />
          <rect
            width="10.3"
            height="9.8"
            rx="1"
            className={marked ? `${styles.mark} ${styles.marked}` : styles.mark}
            style={{ transitionDelay: `calc(var(--motion-answer) * ${marked && !visitDay ? daysAway * 0.02 : 0})` }}
          />
          {daysAway === 0 && (
            <rect x=".6" y=".6" width="9.1" height="8.6" rx="1" className={styles.today} />
          )}
          <text
            x="5.15"
            y="6.9"
            className={inMonth || marked ? styles.text : `${styles.text} ${styles.otherMonth}`}
            fontSize="5.8"
          >
            {number}
          </text>
        </g>
      ))}
      <Appearing shown={timing === "justLooking"}>
        <g transform="rotate(-6 44 50)">
          <rect x="10" y="40" width="68" height="20" rx="3" className={styles.noRush} />
          <text x="44" y="54" className={`${styles.text} ${styles.onDark}`} fontSize="11">
            {words.noRush}
          </text>
        </g>
      </Appearing>
    </>
  );
}
