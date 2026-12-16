/** Keep the position relative to the artist's initial view, not a compass heading. */
export function turnMiniature(current: number, steps: number, count: number) {
  if (count < 2) return 0;
  return (((current + steps) % count) + count) % count;
}

/** Leave taps, vertical travel and diagonal scrolls to the monument sheet. */
export function isMiniatureDrag(dx: number, dy: number, touches: number) {
  return (
    touches === 1 && Math.abs(dx) >= 12 && Math.abs(dx) > 1.5 * Math.abs(dy)
  );
}

/** Only update React when a new frame boundary is crossed. */
export function miniatureDragSteps(dx: number) {
  return Math.trunc(-dx / 32) || 0;
}
