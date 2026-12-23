import type { ReactNode } from "react";
import type { Language } from "@/language/language";
import { californiaDay } from "@/leads/californiaDay";
import { DOWN_PAYMENTS, type Timing } from "@/leads/newLead";
import { formatDollars } from "@/money/dollars";
import type { Words } from "@/words/words";
import styles from "./answerDrawings.module.css";
import { calendarDays } from "./calendarDays";

type SceneWords = Words["onTheCar"];

const BUNDLE = 500;
// How far each bundle of cash sits from straight, from the bottom up
const BUNDLE_SHIFTS = [0, 2, -1.5, 1, -1, 1.5];

/** The highest answer means "or more". */
function cashText(amount: number) {
  return formatDollars(amount) + (amount === DOWN_PAYMENTS.at(-1) ? "+" : "");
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

/** One bundle for every $500, standing on the curb. `x` is its middle. */
export function CashStack({ x, asked, amount }: { x: number; asked: boolean; amount?: number }) {
  const bundles = Math.min(BUNDLE_SHIFTS.length, (amount ?? 0) / BUNDLE);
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
      <Appearing shown={answered}>
        {/* Moves with the height of the stack */}
        <g className={styles.sliding} style={{ transform: `translate(${x}px, ${bundles ? 100 - bundles * 6 : 88}px)` }}>
          <rect x="-17" y="-6.5" width="34" height="13" rx="2" className={styles.tag} />
          <text y="2.6" className={styles.text} fontSize="7.4">
            {amount !== undefined && cashText(amount)}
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
  timing?: Timing | null;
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
      {calendarDays(today, visitDay ?? timing ?? undefined).map(({ number, inMonth, daysAway, marked }, index) => (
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
