/**
 * haptics.ts — one tasteful tap for every game moment.
 *
 * The Olympics events are touch-first (flick to shoot / break / kick / return),
 * so the missing native-feel beat was haptics: a short vibration the instant a
 * shot lands or breaks, so the phone answers the thumb. This is the single place
 * that talks to `navigator.vibrate`; every game speaks in INTENT (`'score'`,
 * `'fail'`, …) and the pattern table below decides the buzz. Intents map to
 * data, not scattered magic numbers — add a feel here, not at the call sites.
 *
 * It degrades silently and correctly:
 *   • no `navigator.vibrate` (iOS Safari, desktop) → no-op, never throws.
 *   • `prefers-reduced-motion: reduce` → muted (respect the OS accessibility
 *     choice; some vestibular users also want still devices).
 * Patterns are deliberately tiny (8–40ms): a confirmation, never a rumble. Calls
 * happen inside the input/landing handlers, so they sit in a user-gesture frame
 * where mobile browsers permit vibration.
 */

/** A vibration intent → a `navigator.vibrate` pattern (ms on, or on/off/on…). */
const PATTERNS = {
  /** a held window opened / a chip armed — the lightest possible "now". */
  tap: 8,
  /** a shot/kick left your hand — the launch confirm. */
  light: 12,
  /** a run starts — a friendly "go". */
  go: [10, 40, 10],
  /** a point banked — the bread-and-butter success beat. */
  score: 18,
  /** a swish / goal / bank / ace / put-away — a richer, three-pulse pop. */
  big: [22, 36, 30],
  /** a miss / bail / scratch — a heavier double-thud you feel as "no". */
  fail: [40, 28, 44],
} satisfies Record<string, number | number[]>;

export type Haptic = keyof typeof PATTERNS;

/** Cached MediaQueryList for reduced-motion; read `.matches` live (it updates). */
const reducedMotion =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

const canVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

/**
 * Fire the vibration for an intent. Safe to call anywhere, on any device — it is
 * a no-op where vibration is unsupported or the user asked for reduced motion.
 */
export function haptic(kind: Haptic): void {
  if (!canVibrate || reducedMotion?.matches) return;
  try {
    navigator.vibrate(PATTERNS[kind]);
  } catch {
    /* some embedders throw on vibrate — never let feedback break the game */
  }
}
