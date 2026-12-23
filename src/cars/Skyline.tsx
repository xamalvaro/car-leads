const PALMS = [
  [-262, 1],
  [-236, 0.8],
  [-20, 0.85],
  [338, 1.05],
  [372, 0.8],
  [560, 0.95],
  [812, 1],
];

/**
 * Hills and palm trees behind the lot's wall, which starts at y = 0. Drawn far
 * wider than the lot, so a wide window never shows an end.
 */
export function Skyline() {
  return (
    <>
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
    </>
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
