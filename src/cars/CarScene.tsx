import { useLayoutEffect, useRef, type CSSProperties } from "react";
import type { Language } from "@/language/language";
import type { Details } from "@/leads/newLead";
import type { RequestStep } from "@/shopper/requestSteps";
import type { Step } from "@/shopper/steps";
import { motionTime } from "@/theme/motion";
import type { Words } from "@/words/words";
import { Calendar, CashStack } from "./answerDrawings";
import { CarDrawing, CarShape } from "./CarDrawing";
import styles from "./CarScene.module.css";
import type { CarUse } from "./carUse";
import {
  ParkingSign,
  PaymentSign,
  PaySlip,
  Phone,
  PriceTag,
  StreetClock,
  TradeInCar,
} from "./requestDrawings";
import { RoadTrip } from "./RoadTrip";
import { Skyline } from "./Skyline";

type Point = readonly [x: number, y: number];
type Camera = { at: Point; zoom: number };
type Stop = Exclude<RequestStep, "send"> | "code";

// Where things sit on each car, in the 300 by 110 box it is drawn in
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
/** Beside the car, for whatever the question is about. */
const STAND: Point = [306, 2];
const TRADE_IN: Point = [-335, 0];

const WHOLE_CAR: Camera = { at: [150, 55], zoom: 0.93 };
const CAR_AND_STAND: Camera = { at: [201, 55], zoom: 0.74 };
const BESIDE_CAR: Camera = { at: [269, 51], zoom: 1.1 };
const OTHER_CAR: Camera = { at: [TRADE_IN[0] + 150, 55], zoom: 0.95 };

/**
 * The shopper's car. On a computer the camera moves to what each question is
 * about. On a phone the car drives to a new place instead. Decoration only:
 * everything is said elsewhere.
 */
export function CarScene({
  use,
  at,
  details,
  language,
  words,
  lookAt,
  leaving = false,
  drivingFrom,
  onArrived,
}: {
  use: CarUse;
  /** The step they are at, which decides where the car is on a phone. */
  at: Step;
  /** What the shopper told us for their request to a dealer, if they are at it. */
  details?: Details;
  language: Language;
  words: Words;
  /** The question being asked. Null shows the whole car. */
  lookAt: Stop | null;
  /** The car drives away, because the request was sent. */
  leaving?: boolean;
  /** Where on the screen the car drives in from, if it is not here yet. */
  drivingFrom: DOMRect | null;
  onArrived: () => void;
}) {
  const parkingSpot = useRef<SVGRectElement>(null);
  const handle = DOOR_HANDLE[use];
  const target = drivingFrom ? null : lookAt;
  const stand = standing(target);
  const wholeCar = stand ? CAR_AND_STAND : WHOLE_CAR;
  const onPhone = target === "tradeIn" ? OTHER_CAR : wholeCar;
  const scene = [styles.scene, !lookAt && styles.whole];

  /** What stands beside the car, for the question being asked. */
  function standing(stop: Stop | null) {
    const calendar = (visitDay?: string | null) => ({
      key: visitDay === undefined ? "calendar" : "visit",
      drawing: (
        <Calendar
          timing={visitDay === undefined ? details?.timing : undefined}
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
    if (!details) return null;
    switch (stop) {
      case "timing":
        return calendar();
      case "priceRange":
        return {
          key: "price",
          drawing: <PriceTag priceRange={details.priceRange} words={words} />,
        };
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

  function camera(stop: Stop | null) {
    if (!stop) return wholeCar;
    if (stop === "tradeIn") return OTHER_CAR;
    return stop === "downPayment" ? { at: [CASH[use], 78], zoom: 1.7 } as const : BESIDE_CAR;
  }

  return (
    <div className={scene.filter(Boolean).join(" ")} aria-hidden="true">
      <RoadTrip at={at} words={words.onTheCar} />
      <div className={styles.view}>
        <div className={styles.world} style={cameras(camera(target), onPhone)}>
          {/* On its own, so what moves on the car never redraws the street */}
          <svg className={`${styles.layer} ${styles.street}`} viewBox="0 0 300 132">
            <Street />
          </svg>
          <svg className={styles.layer} viewBox="0 0 300 132">
            <g className={drivingFrom ? styles.hidden : leaving ? styles.leaving : undefined}>
              <rect ref={parkingSpot} width="300" height="110" fill="none" />
              <CarShape use={use} />
              <path d={`M${handle + 10} 50v20M${handle - 34} 50v20`} className={styles.crease} />
            </g>
            {/* The cash is spent when the car leaves */}
            <CashStack
              x={CASH[use]}
              asked={target === "downPayment"}
              amount={leaving ? undefined : (details?.downPayment ?? undefined)}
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
          </svg>
        </div>
      </div>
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

/**
 * The point of the 300 by 132 picture to center, and how close. The picture moves as a
 * whole, which a phone does without drawing it again for every frame.
 */
function cameras(onComputer: Camera, onPhone: Camera) {
  return {
    "--x": onComputer.at[0],
    "--y": onComputer.at[1],
    "--zoom": onComputer.zoom,
    "--phone-x": onPhone.at[0],
    "--phone-zoom": onPhone.zoom,
  } as CSSProperties;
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
