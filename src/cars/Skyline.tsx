import { useId } from "react";

const PALMS = [
  [-262, 1],
  [-236, 0.8],
  [-20, 0.85],
  [338, 1.05],
  [372, 0.8],
  [560, 0.95],
  [812, 1],
];

// The left ones stay low, clear of the headline
const STARS = [
  [-280, -66, 0.9],
  [-150, -72, 0.7],
  [-90, -50, 0.6],
  [-45, -64, 1],
  [70, -74, 0.7],
  [170, -58, 0.9],
  [215, -74, 0.6],
  [330, -78, 0.8],
  [395, -58, 0.6],
  [420, -120, 1.1],
  [462, -160, 0.7],
  [495, -98, 0.8],
  [520, -142, 1],
  [548, -72, 0.7],
  [575, -118, 0.6],
  [590, -168, 0.9],
  [640, -90, 1],
  [700, -130, 0.8],
];

/**
 * Hills and palm trees behind the lot's wall, which starts at y = 0. Drawn far
 * wider than the lot, so a wide window never shows an end.
 */
export function Skyline({ sunX }: { sunX: number }) {
  return (
    <>
      <g style={{ opacity: "var(--day-only)" }} fill="var(--color-scene-sun)">
        <circle cx={sunX} cy="-44" r="23" opacity="0.35" />
        <circle cx={sunX} cy="-44" r="16" />
      </g>
      <g
        style={{ opacity: "var(--night-only)" }}
        fill="var(--color-scene-moon)"
      >
        {STARS.map(([x, y, size]) => (
          <circle key={x} cx={x} cy={y} r={size} />
        ))}
        <circle cx={sunX} cy="-52" r="9" />
      </g>
      <Hills />
      {/* Mirrored where the first hills end, so they join up */}
      <g transform="translate(1600) scale(-1 1)">
        <Hills />
      </g>
      {PALMS.map(([x, size]) => (
        <g
          key={x}
          transform={`translate(${x}) scale(${size})`}
          stroke="var(--color-scene-palms)"
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        >
          <path d="M0 0Q3-28 1-56" />
          <path d="M1-56q-9-9-18 1M1-56q-11-2-15 9M1-56q9-9 18 1M1-56q11-2 15 9M1-56q-4-9-12-10M1-56q4-9 12-10" />
        </g>
      ))}
      <StringLights />
    </>
  );
}

const LIGHTS_FROM = -1200;
const WIRE = 75;
const BULBS = [0.08, 0.25, 0.42, 0.58, 0.75, 0.92];

/** Bulbs along the top of the wall, at night. One piece of wire, repeated. */
function StringLights() {
  const wire = useId();
  return (
    <g style={{ opacity: "var(--night-only)" }}>
      <pattern
        id={wire}
        x={LIGHTS_FROM}
        y="-2"
        width={WIRE}
        height="18"
        patternUnits="userSpaceOnUse"
      >
        <g transform="translate(0 4)">
          <path
            d={`M0 0q${WIRE / 2} 12 ${WIRE} 0`}
            fill="none"
            stroke="var(--color-scene-wire)"
            strokeWidth="0.5"
          />
          {BULBS.map((along) => {
            const y = 24 * along * (1 - along) + 1.6;
            return (
              <g key={along} transform={`translate(${along * WIRE} ${y})`}>
                <circle r="4" fill="var(--color-scene-bulb-glow)" opacity="0.25" />
                <circle r="1.5" fill="var(--color-scene-bulb)" />
              </g>
            );
          })}
        </g>
      </pattern>
      <rect x={LIGHTS_FROM} y="-2" width={54 * WIRE} height="18" fill={`url(#${wire})`} />
    </g>
  );
}

function Hills() {
  return (
    <>
      <path
        d="M-1200 0v-30l120-22 90 16 130-34 110 30 90-14 140 28 120-38 100 26 110-22 130 32 120-36 90 24 140-26 110 30 120-20 130 26 150-18V0z"
        fill="var(--color-scene-far-hills)"
      />
      <path
        d="M-1200 0v-12l150-14 160 16 140-20 170 22 150-16 160 12 140-20 180 20 160-18 150 16 170-14 270 18V0z"
        fill="var(--color-scene-near-hills)"
      />
    </>
  );
}
