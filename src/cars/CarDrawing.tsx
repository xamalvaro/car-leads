import type { BodyType } from "@/stock/car";
import type { CarUse } from "./carUse";

type Shape = {
  body: string;
  windows: string;
  rearWheel: number;
  frontWheel: number;
};

// Drawn in a 300 by 110 box. Every car faces right.
const SHAPES: Record<CarUse, Shape> = {
  family: {
    body: "M10 84V50q0-6 8-8l22-22q6-6 16-6h120q12 0 19 6l31 26 48 7q15 3 16 17v14z",
    windows:
      "M34 42l16-18h42v18zM98 24h48v18H98zM152 24h24q7 0 12 5l17 13h-53z",
    rearWheel: 64,
    frontWheel: 236,
  },
  work: {
    body: "M8 84V50h114V22q0-8 10-8h50q12 0 18 8l20 25 52 6q17 3 18 17v14z",
    windows: "M134 24h24v22h-24zM164 24h18q6 0 10 5l12 17h-40z",
    rearWheel: 60,
    frontWheel: 238,
  },
  school: {
    body: "M12 84V58l28-32q6-10 20-10h82q14 0 24 8l34 26 68 7q18 3 20 17v10z",
    windows: "M46 48l10-20q2-3 7-3h33v23zM102 25h40q8 0 15 5l23 18h-78z",
    rearWheel: 68,
    frontWheel: 222,
  },
  errands: {
    body: "M8 84Q6 62 22 56l48-6 34-24q6-4 16-4h56q12 0 20 6l30 22 46 7q18 3 19 17v10z",
    windows: "M82 49l28-19h34v19zM150 30h26q8 0 14 5l20 14h-60z",
    rearWheel: 66,
    frontWheel: 236,
  },
};

function Wheel({ x }: { x: number }) {
  return (
    <>
      <circle cx={x} cy="84" r="20" fill="var(--color-car-tire)" />
      <circle cx={x} cy="84" r="10" fill="var(--color-car-hubcap)" />
    </>
  );
}

/** The drawing that comes closest to each body type. */
export const DRAWING_OF: Record<BodyType, CarUse> = {
  suv: "family",
  minivan: "family",
  wagon: "family",
  truck: "work",
  van: "work",
  sedan: "school",
  coupe: "school",
  hatchback: "errands",
};

/** Decoration only: always give the car's use in text next to it. */
export function CarDrawing({
  use,
  className,
}: {
  use: CarUse;
  className?: string;
}) {
  return (
    <svg className={className} viewBox="0 0 300 110" aria-hidden="true">
      <CarShape use={use} />
    </svg>
  );
}

/** The car without its frame, to place in a larger drawing. */
export function CarShape({ use }: { use: CarUse }) {
  const { body, windows, rearWheel, frontWheel } = SHAPES[use];
  const paint = `var(--color-car-${use})`;
  const darkPaint = `var(--color-car-${use}-dark)`;

  return (
    <>
      <ellipse
        cx="150"
        cy="103"
        rx="140"
        ry="6"
        fill="var(--color-car-shadow)"
      />
      <path d={body} fill={paint} />
      <path d="M12 72h276v12H10z" fill={darkPaint} />
      <path d={windows} fill="var(--color-car-glass)" />
      <path d="M274 62h12q3 3 3 8h-15z" fill="var(--color-car-headlight)" />
      <path
        d="M122 56h14M178 56h14"
        stroke={darkPaint}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <Wheel x={rearWheel} />
      <Wheel x={frontWheel} />
    </>
  );
}
