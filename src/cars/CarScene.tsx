import { useLayoutEffect, useRef, type ReactNode } from "react";
import { UNSURE, type Amount, type Answers } from "@/budgetPlan/budgetPlan";
import { formatDollars } from "@/money/dollars";
import { motionTime } from "@/theme/motion";
import { CarDrawing, CarShape } from "./CarDrawing";
import styles from "./CarScene.module.css";
import type { CarUse } from "./carUse";
import { Skyline } from "./Skyline";

type Point = readonly [x: number, y: number];
type Stop = Exclude<keyof Answers, "carUse">;

// Where things sit on each car, in the 300 by 110 box it is drawn in
const WINDOW: Record<CarUse, Point> = {
  family: [178, 33],
  work: [176, 35],
  school: [143, 37],
  errands: [176, 40],
};
const DOOR_HANDLE: Record<CarUse, number> = {
  family: 186,
  work: 186,
  school: 170,
  errands: 190,
};
const FENDER: Point = [258, 58];
const FUEL_CAP: Point = [31, 64];
const HEADLIGHT: Point = [279, 66];

/**
 * The shopper's car. The camera moves to the part each question is about, and
 * the answers appear on the car. Decoration only: everything is said elsewhere.
 */
export function CarScene({
  use,
  answers,
  lookAt,
  small = false,
  leaving = false,
  drivingFrom,
  onArrived,
}: {
  use: CarUse;
  answers: Partial<Answers>;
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
  const stops: Record<Stop, Point> = {
    total: WINDOW[use],
    insurance: FENDER,
    gas: FUEL_CAP,
    downPayment: [handle, 58],
    timing: HEADLIGHT,
  };
  const target = drivingFrom ? null : lookAt;
  const [windowX, windowY] = WINDOW[use];
  const scene = [styles.scene, !lookAt && styles.whole, small && styles.small];

  return (
    <div
      className={scene.filter(Boolean).join(" ")}
      aria-hidden="true"
    >
      <svg className={styles.drawing} viewBox="0 0 300 132">
        <g
          className={styles.world}
          style={{ transform: cameraOn(target && stops[target]) }}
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
            {target && <Spot key={target} at={stops[target]} />}
            <OnCar shown={answers.total !== undefined}>
              <Label x={windowX - 15} y={windowY - 7} width={30} height={14}>
                {amountText(answers.total)}
              </Label>
            </OnCar>
            <OnCar shown={answers.insurance !== undefined}>
              <path
                d="M243 48q8 1 15-4 7 5 15 4 1 19-15 26-16-7-15-26z"
                className={styles.shield}
              />
              <text x="258" y="61" className={styles.text}>
                {amountText(answers.insurance)}
              </text>
            </OnCar>
            <OnCar shown={answers.gas !== undefined}>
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
            </OnCar>
            <OnCar shown={answers.downPayment !== undefined}>
              <circle cx={handle} cy="63" r="5" className={styles.key} />
              <path d={`M${handle} 68v12h5m-5-4h4`} className={styles.key} />
              <Label x={handle - 40} y={60} width={32} height={13}>
                {amountText(answers.downPayment)}
              </Label>
            </OnCar>
            <OnCar shown={answers.timing !== undefined}>
              <path d="M284 62 400 34v74L284 70z" className={styles.beam} />
            </OnCar>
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

/** Centers a point of the car in the 300 by 132 picture. */
function cameraOn(point: Point | null) {
  const [x, y] = point ?? [150, 55];
  const zoom = point ? 2.4 : 0.93;
  return `translate(150px, 66px) scale(${zoom}) translate(${-x}px, ${-y}px)`;
}

function amountText(amount: Amount | undefined) {
  if (amount === undefined) return "";
  return amount === UNSURE ? "?" : formatDollars(amount);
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

/** Something that appears on the car once its question is answered. */
function OnCar({ shown, children }: { shown: boolean; children: ReactNode }) {
  return (
    <g className={shown ? `${styles.answer} ${styles.shown}` : styles.answer}>
      {children}
    </g>
  );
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
