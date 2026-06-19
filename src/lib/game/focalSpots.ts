/**
 * focalSpots.ts — recognizable, real-world shooting positions for spot events.
 *
 * The game-physics convention bans "weird-plane" positions: where an event moves
 * the player between attempts, the positions must be a small set of discrete,
 * recognizable spots with clean symmetric geometry. Basketball's are the
 * three-point-contest racks — the free-throw line plus five spots around the arc
 * (corners, wings, top of key) — so every attempt reads as a real shot a fan
 * would recognize, and the difficulty comes from *which spot* (angle + value),
 * never from sliding the hoop around.
 *
 * Spots are defined by a bearing off the top-of-key and a radius, so they sit
 * exactly on the drawn three-point arc — geometry and gameplay can never drift
 * apart. `value` is the base points (deep threes pay more than the free throw);
 * `money` flags the bonus "money ball" spot.
 */
// The rim sits at the court origin (mirrors basketball.svelte's HOOP_X/HOOP_Z).
// Inlined rather than imported to avoid a module load-order cycle, since this
// array is built at import time.
const HOOP_X = 0;
const HOOP_Z = -2;

export interface FocalSpot {
  id: string;
  label: string;
  x: number;
  z: number;
  value: number; //   base points for a make here
  money?: boolean; //  the money-ball spot (gold, bonus points)
}

/** The three-point arc radius (world units) — also drawn by the scene. */
export const ARC_R = 10.5;

/** A spot on the three-point arc at `bearingDeg` off the top of the key (+ = right of rim). */
function arcSpot(id: string, label: string, bearingDeg: number, money = false): FocalSpot {
  const b = (bearingDeg * Math.PI) / 180;
  return {
    id,
    label,
    x: HOOP_X + ARC_R * Math.sin(b),
    z: HOOP_Z + ARC_R * Math.cos(b),
    value: 3,
    money,
  };
}

/**
 * One lap of the three-point contest: open with the straight-on free throw (a
 * gimme to find the feel), then work the arc corner → wing → top → wing → corner.
 * The top of the key is the money ball. Attempts rotate through this list, so a
 * run is a real "around the world" drill against a fixed rim.
 */
export const BBALL_SPOTS: FocalSpot[] = [
  { id: 'ft', label: 'free throw', x: HOOP_X, z: HOOP_Z + 9, value: 2 },
  arcSpot('lc', 'left corner', -68),
  arcSpot('lw', 'left wing', -35),
  arcSpot('top', 'top of key', 0, /* money */ true),
  arcSpot('rw', 'right wing', 35),
  arcSpot('rc', 'right corner', 68),
];

/** The spot for attempt number `n` (0-based), cycling the contest lap. */
export function spotForAttempt(n: number): FocalSpot {
  return BBALL_SPOTS[n % BBALL_SPOTS.length];
}
