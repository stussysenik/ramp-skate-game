/**
 * gesture.ts — a tiny, dependency-free swipe/flick recogniser shared by both
 * games. It turns raw pointer events (touch, pen, OR mouse — one code path) into
 * a single high-level gesture so the games never ask for a keyboard on touch.
 *
 * Why hand-rolled: the whole interaction is "press, drag, release" → a vector.
 * That's ~60 lines; a gesture library would be more bytes than the game logic.
 * Pointer Events unify touch + mouse, so a flick on a phone and a quick mouse
 * drag on a laptop produce the exact same Swipe — the "native feel" the brief
 * asks for, with no device branching.
 */

export interface Swipe {
  /** total travel, screen px (down → up sample) */
  dx: number;
  dy: number;
  /** straight-line distance, px */
  dist: number;
  /** seconds the press lasted (min-clamped so velocity never divides by ~0) */
  duration: number;
  /** flick velocity, px/sec, from the last few samples (snappier than dx/dt) */
  vx: number;
  vy: number;
  /** convenience: a mostly-upward flick of real intent */
  isUpFlick: boolean;
  /** where the press started / ended, in element-local px */
  start: { x: number; y: number };
  end: { x: number; y: number };
}

export interface GestureHandlers {
  /** fires on press; return false to ignore this press entirely */
  onStart?: (p: { x: number; y: number }) => boolean | void;
  /** fires every move while pressed — use for a live aim preview */
  onMove?: (p: { x: number; y: number; from: { x: number; y: number } }) => void;
  /** fires on release with the resolved swipe */
  onSwipe?: (s: Swipe) => void;
  /** a press+release that barely moved — treat as a tap */
  onTap?: (p: { x: number; y: number }) => void;
}

const TAP_SLOP = 10; //   px of travel under which a release is a tap, not a swipe
const FLICK_SAMPLES = 5; // recent points averaged for the flick velocity

/**
 * Attach pointer handlers to an element. Returns a teardown fn. Coordinates are
 * element-local (so they line up with a canvas you draw into).
 */
export function attachGestures(el: HTMLElement, h: GestureHandlers): () => void {
  let active = false;
  let startX = 0, startY = 0, startT = 0;
  let samples: { x: number; y: number; t: number }[] = [];

  const local = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const down = (e: PointerEvent) => {
    const p = local(e);
    if (h.onStart && h.onStart(p) === false) return;
    active = true;
    startX = p.x; startY = p.y; startT = e.timeStamp;
    samples = [{ x: p.x, y: p.y, t: e.timeStamp }];
    el.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  };

  const move = (e: PointerEvent) => {
    if (!active) return;
    const p = local(e);
    samples.push({ x: p.x, y: p.y, t: e.timeStamp });
    if (samples.length > 16) samples.shift();
    h.onMove?.({ x: p.x, y: p.y, from: { x: startX, y: startY } });
    e.preventDefault();
  };

  const up = (e: PointerEvent) => {
    if (!active) return;
    active = false;
    el.releasePointerCapture?.(e.pointerId);
    const p = local(e);
    const dx = p.x - startX;
    const dy = p.y - startY;
    const dist = Math.hypot(dx, dy);

    if (dist < TAP_SLOP) {
      h.onTap?.({ x: startX, y: startY });
      return;
    }

    // Flick velocity from the last few samples — feels far more responsive than
    // averaging the whole drag (a slow drag that snaps at the end still flicks).
    const recent = samples.slice(-FLICK_SAMPLES);
    const a = recent[0];
    const b = recent[recent.length - 1];
    const dt = Math.max(0.016, (b.t - a.t) / 1000);
    const vx = (b.x - a.x) / dt;
    const vy = (b.y - a.y) / dt;
    const duration = Math.max(0.016, (e.timeStamp - startT) / 1000);

    h.onSwipe?.({
      dx, dy, dist, duration, vx, vy,
      isUpFlick: dy < -TAP_SLOP && Math.abs(dy) > Math.abs(dx) * 0.5,
      start: { x: startX, y: startY },
      end: p,
    });
  };

  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);

  return () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', up);
  };
}
