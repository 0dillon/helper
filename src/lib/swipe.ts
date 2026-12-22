export type SwipeAction = "skip" | "part" | "full";
export type Drag = { x: number; y: number; vx: number; vy: number };

const DISTANCE = 110;
const FLICK_SPEED = 600;
const FLICK_DISTANCE = 50;

/** Decides what a released drag means, or null when the card should spring back. */
export function decideSwipe({ x, y, vx, vy }: Drag): SwipeAction | null {
  const sideways = Math.abs(x) > Math.abs(y);
  const travel = sideways ? Math.abs(x) : -y;
  // A flick only counts when it is still moving the way the card was dragged.
  const speed = sideways ? Math.sign(x) * vx : -vy;
  if (travel < DISTANCE && !(travel > FLICK_DISTANCE && speed > FLICK_SPEED)) return null;
  if (speed < -FLICK_SPEED) return null;
  if (!sideways) return "part";
  return x < 0 ? "skip" : "full";
}
