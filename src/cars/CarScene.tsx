import { useLayoutEffect, useRef } from "react";
import type { Answers } from "@/budgetPlan/budgetPlan";
import type { Language } from "@/language/language";
import type { Details } from "@/leads/newLead";
import type { RequestStep } from "@/shopper/requestSteps";
import { motionTime } from "@/theme/motion";
import type { Words } from "@/words/words";
import {
  amountText,
  Appearing,
  Calendar,
  CashStack,
  InsuranceCard,
  WindowSticker,
} from "./answerDrawings";
import { CarDrawing, CarShape } from "./CarDrawing";
import styles from "./CarScene.module.css";
import type { CarUse } from "./carUse";
import {
  ParkingSign,
  PaymentSign,
  PaySlip,
  Phone,
  StreetClock,
  TradeInCar,
} from "./requestDrawings";
import { Skyline } from "./Skyline";

type Point = readonly [x: number, y: number];
type Camera = { at: Point; zoom: number };
/** The questions about the budget. Each has its own place on the car. */
type BudgetStop = Exclude<keyof Answers, "carUse">;
type Stop = BudgetStop | Exclude<RequestStep, "send"> | "code";

// Where things sit on each car, in the 300 by 110 box it is drawn in
const STICKER: Record<CarUse, Point> = {
  family: [96, 21],
  work: [122, 20],
  school: [107, 20],
  errands: [92, 29],
};
const CARD: Point = [228, 38];
const CASH: Record<CarUse, number> = {
  family: 178,
  work: 178,
  school: 172,
  errands: 178,
};
const DOOR_HANDLE: Record<CarUse, number> = {
  family: 186,
  work: 186,
  school: 170,
  errands: 190,
};
const FUEL_CAP: Point = [31, 64];
/** Beside the car, for whatever the question is about. */
const STAND: Point = [306, 2];
const TRADE_IN: Point = [-335, 0];

const WHOLE_CAR: Camera = { at: [150, 55], zoom: 0.93 };
const CAR_AND_STAND: Camera = { at: [201, 55], zoom: 0.74 };

/**
 * The shopper's car. The camera moves to the part each question is about, and
 * the answers appear on the car. Decoration only: everything is said elsewhere.
 */
export function CarScene({
  use,
  answers,
  details,
  language,
  words,
  lookAt,
  small = false,
  leaving = false,
  drivingFrom,
  onArrived,
}: {
  use: CarUse;
  answers: Partial<Answers>;
  /** What the shopper told us for their request to a dealer, if they are at it. */
  details?: Details;
  language: Language;
  words: Words;
  /** The question being asked. Null shows the whole car. */
  lookAt: Stop | null;
  /** Leaves more of a phone's screen to a long form. */
  small?: boolean;
  /** The car drives away, because the request was sent. */
  leaving?: boolean;
  /** Where on the screen the car drives in from, if it is not here yet. */
  drivingFrom: DOMRect | null;
  onArrived: () => void;
}) {
  const parkingSpot = useRef<SVGRectElement>(null);
  const handle = DOOR_HANDLE[use];
  const [stickerX, stickerY] = STICKER[use];
  const [cardX, cardY] = CARD;
  const besideCar: Camera = { at: [269, 51], zoom: 1.1 };
  const cameras: Partial<Record<Stop, Camera>> & Record<BudgetStop, Camera> = {
    total: { at: [stickerX + 26, stickerY + 18], zoom: 2.2 },
    insurance: { at: [cardX + 23, cardY + 20], zoom: 2.4 },
    gas: { at: FUEL_CAP, zoom: 2.4 },
    downPayment: { at: [CASH[use], 78], zoom: 1.7 },
    timing: besideCar,
    tradeIn: { at: [TRADE_IN[0] + 150, 55], zoom: 0.95 },
  };
  const target = drivingFrom ? null : lookAt;
  const stand = standing(target);
  const wholeCar = stand ? CAR_AND_STAND : WHOLE_CAR;
  const scene = [styles.scene, !lookAt && styles.whole, small && styles.small];

  /** What stands beside the car: nothing at the stops on the car itself, where it
      would be behind the question. */
  function standing(stop: Stop | null) {
    const calendar = (visitDay?: string | null) => ({
      key: visitDay === undefined ? "calendar" : "visit",
      drawing: (
        <Calendar
          timing={visitDay === undefined ? answers.timing : undefined}
          visitDay={visitDay}
          language={language}
          words={words.onTheCar}
        />
      ),
    });
    const phone = (shows: Details["contactMethod"]) => ({
      key: "phone",
      drawing: <Phone shows={shows} />,
    });
    if (stop === "timing" || (!stop && !details && answers.timing)) return calendar();
    if (!details) return null;
    switch (stop) {
      case "request":
        return details.request === "visit" ? calendar(null) : phone(details.request);
      case "visitDay":
        return calendar(details.visitDay);
      case "callTime":
      case "visitTime":
        return { key: "clock", drawing: <StreetClock time={details[stop]} /> };
      case "contactMethod":
        return phone(details.contactMethod);
      case "code":
        return phone("text");
      case "payment":
        return {
          key: "payment",
          drawing: <PaymentSign payment={details.payment} words={words.onTheCar} />,
        };
      case "incomeRange":
      case "incomeSource":
      case "incomeTime":
        return { key: "income", drawing: <PaySlip details={details} words={words} /> };
      case "details":
      case null:
        return {
          key: "sign",
          drawing: <ParkingSign name={details.name} words={words.onTheCar} />,
        };
      default:
        return null;
    }
  }

  return (
    <div
      className={scene.filter(Boolean).join(" ")}
      aria-hidden="true"
    >
      <svg className={styles.drawing} viewBox="0 0 300 132">
        <g
          className={styles.world}
          style={{ transform: cameraOn(target ? (cameras[target] ?? besideCar) : wholeCar) }}
        >
          <Street />
          <g className={drivingFrom ? styles.hidden : leaving ? styles.leaving : undefined}>
            <rect ref={parkingSpot} width="300" height="110" fill="none" />
            <CarShape use={use} />
            <path
              d={`M${handle + 10} 50v20M${handle - 34} 50v20`}
              className={styles.crease}
            />
            <rect
              x="25"
              y="59"
              width="12"
              height="11"
              rx="2"
              className={styles.capHole}
            />
            <rect
              x="25"
              y="59"
              width="12"
              height="11"
              rx="2"
              fill={`var(--color-car-${use})`}
              className={
                target === "gas" ? `${styles.cap} ${styles.open}` : styles.cap
              }
            />
            {hasSpot(target) && answers[target] === undefined && (
              <Spot key={target} at={cameras[target].at} />
            )}
            <g transform={`translate(${stickerX} ${stickerY})`}>
              <Appearing shown={answers.total !== undefined}>
                <WindowSticker amount={answers.total} words={words.onTheCar} />
              </Appearing>
            </g>
            <g transform={`translate(${cardX} ${cardY}) rotate(-5 23 15)`}>
              <Appearing shown={answers.insurance !== undefined}>
                <InsuranceCard amount={answers.insurance} words={words.onTheCar} />
              </Appearing>
            </g>
            <Appearing shown={answers.gas !== undefined}>
              <path d="M31 64H14q-6 0-6 7v30" className={styles.hose} />
              <rect
                x="8"
                y="58"
                width="17"
                height="12"
                rx="3"
                className={styles.nozzle}
              />
              <Label x={1} y={40} width={32} height={13}>
                {amountText(answers.gas)}
              </Label>
            </Appearing>
          </g>
          {/* The cash is spent and the calendar stays when the car leaves */}
          <CashStack
            x={CASH[use]}
            asked={target === "downPayment"}
            amount={leaving ? undefined : answers.downPayment}
          />
          {details && (
            <g transform={`translate(${TRADE_IN.join(" ")})`}>
              <TradeInCar
                use={use}
                asked={target === "tradeIn"}
                tradeIn={details.tradeIn}
                words={words.onTheCar}
              />
            </g>
          )}
          <g transform={`translate(${STAND.join(" ")})`}>
            {/* A new thing appears with each change */}
            <g key={stand?.key} className={styles.stand}>
              {stand?.drawing}
            </g>
          </g>
        </g>
      </svg>
      {drivingFrom && (
        <DrivingCar
          use={use}
          from={drivingFrom}
          to={parkingSpot}
          onArrived={onArrived}
        />
      )}
    </div>
  );
}

/** Centers a point of the lot in the 300 by 132 picture. */
function cameraOn({ at: [x, y], zoom }: Camera) {
  return `translate(150px, 66px) scale(${zoom}) translate(${-x}px, ${-y}px)`;
}

/** The other questions show an empty place, or the thing itself. */
function hasSpot(stop: Stop | null): stop is "total" | "insurance" | "gas" {
  return stop === "total" || stop === "insurance" || stop === "gas";
}

function Street() {
  return (
    <>
      <path
        d="M-1200-14h2700v116h-2700z"
        fill="var(--color-scene-wall-light)"
      />
      <path d="M-1200 60h2700v42h-2700z" fill="var(--color-scene-wall-dark)" />
      <g transform="translate(0 -14)">
        <Skyline sunX={150} />
      </g>
      <path d="M-1200 102h2700v600h-2700z" fill="var(--color-scene-ground)" />
      <path d="M-1200 100h2700v5h-2700z" fill="var(--color-curb)" />
      <path
        d="M-20 105h9L-34 190h-12zM311 105h9l26 85h-12z"
        fill="var(--color-painted-line)"
      />
    </>
  );
}

function Spot({ at: [x, y] }: { at: Point }) {
  return <circle cx={x} cy={y} r="12" className={styles.spot} />;
}

function Label({
  x,
  y,
  width,
  height,
  children,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  children: string;
}) {
  return (
    <g className={styles.label}>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx="2"
        className={styles.tag}
      />
      <text x={x + width / 2} y={y + height / 2 + 2.5} className={styles.text}>
        {children}
      </text>
    </g>
  );
}

/** Carries the tapped car from the landing page to its parking spot. */
function DrivingCar({
  use,
  from,
  to,
  onArrived,
}: {
  use: CarUse;
  from: DOMRect;
  to: React.RefObject<SVGRectElement | null>;
  onArrived: () => void;
}) {
  const car = useRef<HTMLDivElement>(null);
  const arrived = useRef(onArrived);

  useLayoutEffect(() => {
    if (!car.current || !to.current) return;
    // The new screen starts at the top, so measure from there
    window.scrollTo(0, 0);
    const spot = to.current.getBoundingClientRect();
    Object.assign(car.current.style, {
      left: `${spot.left}px`,
      top: `${spot.top}px`,
      width: `${spot.width}px`,
    });
    const drive = car.current.animate(
      [
        {
          transform: `translate(${from.left - spot.left}px, ${from.top - spot.top}px) scale(${from.width / spot.width})`,
        },
        { transform: "none" },
      ],
      {
        duration: motionTime("--motion-car-fly"),
        easing: "cubic-bezier(0.3, 0.9, 0.3, 1)",
      },
    );
    drive.onfinish = () => arrived.current();
    return () => drive.cancel();
  }, [from, to]);

  return (
    <div ref={car} className={styles.driving}>
      <CarDrawing use={use} />
    </div>
  );
}
