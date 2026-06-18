/**
 * tricks.ts — the trick "dictionary" for Ramp Skate.
 *
 * The whole game is keyboard-driven: you type a trick's `name` and the skater
 * performs it. Each trick is pure data describing how many rotations to apply
 * on three independent axes during the air time:
 *
 *   - flip : rotation around the board's roll axis  (kickflip / heelflip)
 *   - spin : rotation around the world vertical axis (180 / 360 / 540)
 *   - shuv : rotation around the board's yaw axis    (shuvit / bigspin)
 *
 * Keeping tricks as data (not code) means the HUD, the matcher and the 3D
 * animation all read from one source of truth. Add a row here and it shows up
 * in the playable trick list automatically.
 */

export interface Trick {
  /** what you type (lowercase, may contain digits) */
  name: string;
  /** how it reads on the HUD */
  label: string;
  /** base score before the combo multiplier */
  points: number;
  /** full board flips (roll axis) over the air */
  flip: number;
  /** full body spins (vertical axis) over the air */
  spin: number;
  /** full shuvit rotations (board yaw) over the air */
  shuv: number;
  /** seconds of air time the animation lasts */
  air: number;
  /** accent color used for the flash + trail tint */
  color: string;
  /** difficulty tier, drives the chip styling */
  tier: 1 | 2 | 3;
  /** shown as a tappable chip in the curated dock set; non-hero "deep cuts" are
   *  still fully playable — they surface as typed targets during a run */
  hero: boolean;
}

// Knicks-coded heat ladder against near-black: the harder the trick, the hotter
// it burns. Tier 1 rides on team blue (calm, in control), tier 2 ignites into
// the orange, tier 3 peaks at a flame-orange. Ramp lime stays the brand mark;
// these are the move-accent "team colors" (the 10% pop in a 60/30/10 split).
const KNICKS_BLUE = '#1d8fe1'; //  tier 1 — glide / control (screen-lifted royal)
const KNICKS_ORANGE = '#f58426'; // tier 2 — pop / rising energy (official orange)
const KNICKS_FLAME = '#ff5a1f'; //  tier 3 — peak burn (hot red-orange)

// The canon, tiered low→high. flip = board roll, spin = body vertical, shuv =
// board yaw (kept legible, not physically exact — multi-rotations stay readable
// so nothing glitches). Color is assigned by tier (blue→orange→flame). `hero`
// marks the curated chips on the dock; everything else is a typed-only deep cut.
export const TRICKS: Trick[] = [
  // ── tier 1 · blue · flow & foundation ───────────────────────────────────
  { name: 'ollie',       label: 'Ollie',         points: 100,  flip: 0,  spin: 0,    shuv: 0,   air: 0.6,  color: KNICKS_BLUE,   tier: 1, hero: true },
  { name: 'nollie',      label: 'Nollie',        points: 150,  flip: 0,  spin: 0,    shuv: 0,   air: 0.6,  color: KNICKS_BLUE,   tier: 1, hero: false },
  { name: 'shuvit',      label: 'Shuv-it',       points: 220,  flip: 0,  spin: 0,    shuv: 1,   air: 0.7,  color: KNICKS_BLUE,   tier: 1, hero: true },
  { name: 'fsshuv',      label: 'FS Shuv',       points: 240,  flip: 0,  spin: 0,    shuv: -1,  air: 0.7,  color: KNICKS_BLUE,   tier: 1, hero: false },
  { name: 'manual',      label: 'Manual',        points: 180,  flip: 0,  spin: 0,    shuv: 0,   air: 0.5,  color: KNICKS_BLUE,   tier: 1, hero: false },
  { name: 'fs180',       label: 'FS 180',        points: 280,  flip: 0,  spin: 0.5,  shuv: 0,   air: 0.7,  color: KNICKS_BLUE,   tier: 1, hero: false },
  { name: 'bs180',       label: 'BS 180',        points: 280,  flip: 0,  spin: -0.5, shuv: 0,   air: 0.7,  color: KNICKS_BLUE,   tier: 1, hero: false },
  { name: 'boneless',    label: 'Boneless',      points: 300,  flip: 0,  spin: 0.5,  shuv: 0,   air: 0.7,  color: KNICKS_BLUE,   tier: 1, hero: false },
  // ── tier 2 · orange · flips & spins ──────────────────────────────────────
  { name: 'kickflip',    label: 'Kickflip',      points: 400,  flip: 1,  spin: 0,    shuv: 0,   air: 0.8,  color: KNICKS_ORANGE, tier: 2, hero: true },
  { name: 'heelflip',    label: 'Heelflip',      points: 420,  flip: -1, spin: 0,    shuv: 0,   air: 0.8,  color: KNICKS_ORANGE, tier: 2, hero: true },
  { name: '360',         label: '360 Spin',      points: 500,  flip: 0,  spin: 1,    shuv: 0,   air: 0.9,  color: KNICKS_ORANGE, tier: 2, hero: true },
  { name: 'varial',      label: 'Varial Flip',   points: 650,  flip: 1,  spin: 0,    shuv: 1,   air: 0.9,  color: KNICKS_ORANGE, tier: 2, hero: false },
  { name: 'fsflip',      label: 'FS Flip',       points: 600,  flip: 1,  spin: 0.5,  shuv: 0,   air: 0.9,  color: KNICKS_ORANGE, tier: 2, hero: false },
  { name: 'bsflip',      label: 'BS Flip',       points: 600,  flip: 1,  spin: -0.5, shuv: 0,   air: 0.9,  color: KNICKS_ORANGE, tier: 2, hero: false },
  { name: 'treflip',     label: 'Tre Flip',      points: 720,  flip: 1,  spin: 0,    shuv: 1,   air: 0.95, color: KNICKS_ORANGE, tier: 2, hero: true },
  { name: 'varialheel',  label: 'Varial Heel',   points: 680,  flip: -1, spin: 0,    shuv: 1,   air: 0.9,  color: KNICKS_ORANGE, tier: 2, hero: false },
  { name: '360shuv',     label: '360 Shuv',      points: 560,  flip: 0,  spin: 0,    shuv: 2,   air: 0.9,  color: KNICKS_ORANGE, tier: 2, hero: false },
  { name: 'inwardheel',  label: 'Inward Heel',   points: 700,  flip: -1, spin: 0,    shuv: -1,  air: 0.95, color: KNICKS_ORANGE, tier: 2, hero: false },
  // ── tier 3 · flame · peak burn ───────────────────────────────────────────
  { name: 'hardflip',    label: 'Hardflip',      points: 750,  flip: 1,  spin: 0.5,  shuv: 0,   air: 0.95, color: KNICKS_FLAME,  tier: 3, hero: true },
  { name: 'bigspin',     label: 'Bigspin',       points: 900,  flip: 0,  spin: 1,    shuv: 1,   air: 1.0,  color: KNICKS_FLAME,  tier: 3, hero: true },
  { name: '540',         label: '540 McTwist',   points: 1100, flip: 0,  spin: 1.5,  shuv: 0,   air: 1.1,  color: KNICKS_FLAME,  tier: 3, hero: true },
  { name: 'impossible',  label: 'Impossible',    points: 1300, flip: 2,  spin: 0,    shuv: 0,   air: 1.1,  color: KNICKS_FLAME,  tier: 3, hero: true },
  { name: 'laserflip',   label: 'Laser Flip',    points: 1000, flip: -1, spin: 0,    shuv: 1,   air: 1.0,  color: KNICKS_FLAME,  tier: 3, hero: false },
  { name: 'hospitalflip',label: 'Hospital Flip', points: 950,  flip: 1,  spin: 0,    shuv: 0.5, air: 1.0,  color: KNICKS_FLAME,  tier: 3, hero: false },
  { name: 'dolphinflip', label: 'Dolphin Flip',  points: 1050, flip: 1,  spin: 1,    shuv: 0,   air: 1.05, color: KNICKS_FLAME,  tier: 3, hero: false },
  { name: 'ghettobird',  label: 'Ghetto Bird',   points: 1250, flip: 1,  spin: 0.5,  shuv: 1,   air: 1.15, color: KNICKS_FLAME,  tier: 3, hero: false },
  { name: 'gazelle',     label: 'Gazelle Spin',  points: 1400, flip: 1,  spin: 1,    shuv: 1,   air: 1.2,  color: KNICKS_FLAME,  tier: 3, hero: false },
  { name: 'nightmare',   label: 'Nightmare Flip',points: 1500, flip: -2, spin: 0,    shuv: 1,   air: 1.2,  color: KNICKS_FLAME,  tier: 3, hero: false },
  { name: '720',         label: '720',           points: 1450, flip: 0,  spin: 2,    shuv: 0,   air: 1.2,  color: KNICKS_FLAME,  tier: 3, hero: false },
  { name: 'christair',   label: 'Christ Air',    points: 1600, flip: 0,  spin: 2,    shuv: 0,   air: 1.25, color: KNICKS_FLAME,  tier: 3, hero: false },
  { name: '900',         label: '900',           points: 2000, flip: 0,  spin: 2.5,  shuv: 0,   air: 1.3,  color: KNICKS_FLAME,  tier: 3, hero: false },
];

/** The curated subset rendered as tappable chips on the dock — keeps the HUD clean. */
export const HERO_TRICKS = TRICKS.filter((t) => t.hero);

/** Fast lookup by typed name. */
export const TRICK_BY_NAME = new Map(TRICKS.map((t) => [t.name, t]));

/** All trick names, longest-first — lets the matcher prefer fuller matches. */
const NAMES = TRICKS.map((t) => t.name).sort((a, b) => b.length - a.length);

export type MatchResult =
  | { kind: 'complete'; trick: Trick }
  | { kind: 'partial' } // buffer is a prefix of some trick, keep typing
  | { kind: 'none' }; //   buffer can't lead anywhere

/**
 * Classify the current typed buffer against the trick dictionary.
 * Exact name → complete. Prefix of a name → partial. Otherwise → none.
 */
export function matchBuffer(buffer: string): MatchResult {
  if (!buffer) return { kind: 'partial' };
  const exact = TRICK_BY_NAME.get(buffer);
  if (exact) return { kind: 'complete', trick: exact };
  if (NAMES.some((n) => n.startsWith(buffer))) return { kind: 'partial' };
  return { kind: 'none' };
}
