type Motion = "--motion-answer" | "--motion-car-fly";

/** How long a movement in theme.css takes, in ms. Zero with reduced motion on. */
export function motionTime(motion: Motion) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(motion);
  // The build may rewrite 620ms as .62s
  return parseFloat(value) * (value.trim().endsWith("ms") ? 1 : 1000);
}
