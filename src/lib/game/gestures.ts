/**
 * gestures.ts — the flick-input layer for Ramp Skate (mobile-native control).
 *
 * Typing a trick name is a desktop pleasure and a phone chore — the soft
 * keyboard is the one thing that still reads as "a website, not a game". So on
 * touch we let you *flick*: a quick directional swipe across the deck pops a
 * trick, OlliOlli-style. Eight compass directions map to the eight core moves;
 * a near-stationary tap is just an ollie pop.
 *
 * This module is deliberately a pure, dependency-light recogniser (no DOM, no
 * store) so the mapping is one obvious source of truth shared by the input
 * handler AND the on-chip legend — and so it's trivial to reason about. It
 * resolves a raw (dx, dy) screen vector to a `Trick`; the HUD owns the pointer
 * plumbing and routes the result through the same `game.tap()` the chips use,
 * so the core game loop never had to learn a new trick.
 */
import { TRICK_BY_NAME, type Trick } from './tricks';

/** The eight flick directions, screen-space (N = swipe up). */
export type Dir = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

/** Arrow shown on each hero chip so the flick map is legible, not hidden. */
export const DIR_GLYPH: Record<Dir, string> = {
  N: '↑', NE: '↗', E: '→', SE: '↘', S: '↓', SW: '↙', W: '←', NW: '↖',
};

/**
 * The flick wheel: each compass direction → a hero trick. Ordered clockwise
 * from straight-up so it reads as a climb — a plain up-flick is the ollie every
 * player already knows, and the harder spins/flips ring out from there.
 */
export const GESTURE_TRICKS: { dir: Dir; name: string }[] = [
  { dir: 'N', name: 'ollie' },
  { dir: 'NE', name: 'kickflip' },
  { dir: 'E', name: 'shuvit' },
  { dir: 'SE', name: 'heelflip' },
  { dir: 'S', name: '360' },
  { dir: 'SW', name: 'treflip' },
  { dir: 'W', name: 'hardflip' },
  { dir: 'NW', name: 'bigspin' },
];

/** Below this travel (px) a gesture is a tap, not a flick → a clean ollie pop. */
const MIN_FLICK = 26;

const TRICK_FOR_DIR = new Map<Dir, Trick>(
  GESTURE_TRICKS.map((g) => [g.dir, TRICK_BY_NAME.get(g.name)!]),
);
const OLLIE = TRICK_BY_NAME.get('ollie')!;

// Sectors are 45° wide, centred on each compass point. atan2 uses -dy so screen
// "up" (negative dy) becomes north; index 0 is east and we walk anticlockwise.
const SECTOR: Dir[] = ['E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE'];

/** Classify a screen-space swipe vector into one of the eight compass flicks. */
export function dirOf(dx: number, dy: number): Dir {
  const deg = (Math.atan2(-dy, dx) * 180) / Math.PI;
  return SECTOR[((Math.round(deg / 45) % 8) + 8) % 8];
}

export interface Flick {
  /** The trick to pop. */
  trick: Trick;
  /** The recognised direction, or null for a tap. */
  dir: Dir | null;
  /** True when the gesture was a tap (too short to be a flick). */
  tap: boolean;
}

/** Resolve a pointer gesture (down→up delta) to a trick. Short travel = ollie. */
export function resolveFlick(dx: number, dy: number): Flick {
  if (Math.hypot(dx, dy) < MIN_FLICK) return { trick: OLLIE, dir: null, tap: true };
  const dir = dirOf(dx, dy);
  return { trick: TRICK_FOR_DIR.get(dir) ?? OLLIE, dir, tap: false };
}

/** Map of trick name → flick glyph, for the chip legend (only the 8 wheel moves). */
export const GLYPH_FOR_TRICK = new Map<string, string>(
  GESTURE_TRICKS.map((g) => [g.name, DIR_GLYPH[g.dir]]),
);

/** The eight gesture-performable tricks, as `Trick` objects. In the touch timing
 *  game every target is drawn from this set, so each one is reachable by a flick. */
export const GESTURE_TRICK_LIST: Trick[] = GESTURE_TRICKS.map((g) => TRICK_BY_NAME.get(g.name)!);
