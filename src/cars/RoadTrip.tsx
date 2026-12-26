import type { CSSProperties, ReactNode } from "react";
import type { Step } from "@/shopper/steps";
import type { Words } from "@/words/words";
import { CURB, PLACES, type Place } from "./places";
import styles from "./RoadTrip.module.css";

/** Where the car is at each step. A place left out of the trip is driven past. */
const PLACE_OF: Record<Step, Place> = {
  start: "home",
  carUse: "home",
  list: "gasStation",
  zipCode: "gasStation",
  timing: "beach",
  priceRange: "beach",
  request: "diner",
  callTime: "park",
  visitDay: "park",
  contactMethod: "postOffice",
  tradeIn: "gasStation",
  downPayment: "bank",
  payment: "bank",
  incomeRange: "bank",
  incomeSource: "bank",
  incomeTime: "bank",
  details: "carLot",
  send: "carLot",
  sent: "carLot",
};

const NAMES = Object.keys(PLACES) as Place[];
/** From one place to the next, in the measure they are drawn in. */
const APART = 400;
const HILLS_WIDE = 600;
const ROAD = { from: -800, wide: NAMES.length * APART + 1600 };
const STARS = [
  [24, 72, 1.3],
  [58, 108, 1],
  [92, 60, 1.5],
  [146, 98, 1],
  [160, 58, 1.2],
  [188, 116, 1],
  [276, 62, 1.2],
  [-60, 84, 1.2],
  [-130, 110, 1],
  [350, 96, 1.3],
  [420, 66, 1],
];

/**
 * What is behind the car on a phone: the same road all the way, with a new place for
 * each question. Each layer moves as a whole, so no frame draws it again.
 */
export function RoadTrip({ at, words }: { at: Step; words: Words["onTheCar"] }) {
  const stop = NAMES.indexOf(PLACE_OF[at]);

  return (
    <div className={styles.trip}>
      <div className={PLACE_OF[at] === "carLot" ? `${styles.sunset} ${styles.on}` : styles.sunset} />
      <Layer className={styles.sky} style={{ "--trip": stop / (NAMES.length - 1) } as CSSProperties}>
        {/* The sun and the moon fit between the name and the buttons in the header */}
        <g className={styles.day}>
          <circle cx="130" cy="62" r="30" fill="var(--color-scene-sun)" opacity=".35" />
          <circle cx="130" cy="62" r="21" fill="var(--color-scene-sun)" />
          <g fill="var(--color-panel)">
            <path d="M28 98q0-12 13-12 5-13 19-11 12 1 14 12 15-1 15 11z" />
            <path d="M196 104q0-9 10-9 4-9 14-8 9 1 11 9 11-1 11 8z" opacity=".8" />
            <path d="M-120 80q0-12 13-12 5-13 19-11 12 1 14 12 15-1 15 11zM340 90q0-9 10-9 4-9 14-8 9 1 11 9 11-1 11 8z" />
          </g>
        </g>
        <g className={styles.night} fill="var(--color-scene-moon)">
          <circle cx="130" cy="62" r="15" />
          {STARS.map(([x, y, size]) => (
            <circle key={x} cx={x} cy={y} r={size} />
          ))}
        </g>
      </Layer>
      <Layer className={styles.road} style={{ "--stop": stop } as CSSProperties}>
        <Hills />
        {NAMES.map((name, index) => {
          const Drawing = PLACES[name];
          return (
            <g key={name} transform={`translate(${index * APART})`}>
              <Drawing words={words} />
            </g>
          );
        })}
        <path d={`M${ROAD.from} ${CURB}h${ROAD.wide}v400h-${ROAD.wide}z`} fill="var(--color-scene-ground)" />
        <path d={`M${ROAD.from} ${CURB - 2}h${ROAD.wide}v6h-${ROAD.wide}z`} fill="var(--color-curb)" />
      </Layer>
    </div>
  );
}

function Layer({ children, ...layer }: { className: string; style: CSSProperties; children: ReactNode }) {
  return (
    <div {...layer}>
      <svg viewBox={`0 0 300 ${CURB}`} className={styles.layer}>
        {children}
      </svg>
    </div>
  );
}

function Hills() {
  const pieces = Array.from({ length: Math.ceil(ROAD.wide / HILLS_WIDE) });
  return pieces.map((_, index) => (
    <g key={index} transform={`translate(${ROAD.from + index * HILLS_WIDE} ${CURB})`}>
      <path
        d="M0 0v-52l70-34 52 26 78-46 74 44 60-24 84 46 72-52 60 34 50-26V0z"
        fill="var(--color-scene-far-hills)"
      />
      <path
        d="M0 0v-22l90-18 100 20 90-26 110 26 100-18 110 16V0z"
        fill="var(--color-scene-near-hills)"
      />
    </g>
  ));
}
