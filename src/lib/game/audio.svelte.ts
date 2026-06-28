/**
 * audio.svelte.ts — one tasteful tone for every game moment.
 *
 * The sibling of `haptics.ts`. The game was visually juicy (shake, flash, squash,
 * camera kick) and buzzed in the hand, but it was *silent* — and silence reads as
 * "unfinished toy", not "game". Sound is half of game feel. This module gives every
 * moment a voice, speaking the SAME intents the haptics already speak (`'score'`,
 * `'big'`, `'fail'`, `'go'`, `'tap'`, `'light'`) so a call site fires both with one
 * vocabulary — feel lives in data here, not scattered magic numbers.
 *
 * It is fully procedural Web Audio: short, soft synth tones (sine/triangle, low
 * gain), NO audio files — the bundle stays lean and nothing has to download. The
 * one real hook is the **combo ladder**: each banked score steps UP a major
 * pentatonic scale, so a running combo literally sounds like it is climbing. That
 * rising pitch is the "one more run" pull; a miss drops you back to the floor.
 *
 * It degrades silently and correctly:
 *   • no Web Audio (very old browsers, SSR) → no-op, never throws.
 *   • muted (persisted user choice) → no-op.
 *   • the AudioContext is created lazily inside the first sound — which always
 *     fires from an input/landing handler (a user-gesture frame), exactly where
 *     browsers permit audio to start.
 */

const MUTE_KEY = 'rsk.muted.v1';

type AudioCtor = typeof AudioContext;
const Ctor: AudioCtor | null =
  typeof window !== 'undefined'
    ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext ?? null)
    : null;

function loadMuted(): boolean {
  if (typeof localStorage === 'undefined') return false;
  return localStorage.getItem(MUTE_KEY) === '1';
}

/** Reactive mute state so the HUD toggle stays in sync; persisted across runs. */
class AudioSettings {
  muted = $state(loadMuted());

  toggle() {
    this.muted = !this.muted;
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
      } catch {
        /* private mode / quota — non-fatal, choice stays in memory */
      }
    }
  }
}

export const audio = new AudioSettings();

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

/** Lazily spin up the context inside a user gesture; resume if the OS suspended it. */
function ensure(): AudioContext | null {
  if (!Ctor) return null;
  if (!ctx) {
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.16; //  soft by default — a confirmation, never a blast
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Major pentatonic (C D E G A), in semitones — every step lands consonant. */
const PENTA = [0, 2, 4, 7, 9];
const A4 = 440;
const semis = (n: number) => A4 * 2 ** (n / 12);

/**
 * Play one soft voice: a tone at `freq` Hz for `dur` s, with a quick attack and an
 * exponential decay. `type` picks the timbre; `gain` scales against the master.
 */
function voice(freq: number, dur: number, type: OscillatorType, gain: number, when = 0) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(gain, t + 0.008); //  fast, soft attack
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur); // tail to (near) silence
  osc.connect(env);
  env.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export type Sfx = 'go' | 'tap' | 'light' | 'score' | 'big' | 'fail';

/**
 * Fire the sound for an intent. `step` (a combo index) climbs the pentatonic
 * ladder for `'score'` so each banked point rings a step higher than the last.
 * Safe to call anywhere — a no-op when muted or unsupported.
 */
export function sfx(kind: Sfx, step = 0): void {
  if (audio.muted || !ensure()) return;
  switch (kind) {
    case 'go': {
      // friendly two-note lift: root → fifth
      voice(semis(0), 0.16, 'triangle', 0.9);
      voice(semis(7), 0.22, 'triangle', 0.9, 0.09);
      break;
    }
    case 'tap':
      // the window opened — the lightest possible "now"
      voice(semis(12), 0.06, 'sine', 0.4);
      break;
    case 'light':
      // a shot left the hand — a quick airy confirm
      voice(semis(9), 0.1, 'triangle', 0.6);
      break;
    case 'score': {
      // the combo ladder: climb the pentatonic, lifting an octave as it wraps so
      // a long combo keeps rising instead of looping flat.
      const oct = Math.floor(step / PENTA.length);
      const note = PENTA[step % PENTA.length] + 12 * Math.min(oct, 3);
      voice(semis(note), 0.18, 'triangle', 0.85);
      break;
    }
    case 'big': {
      // swish / ace / put-away — a brighter root+fifth chord, a touch louder
      const oct = Math.floor(step / PENTA.length);
      const root = PENTA[step % PENTA.length] + 12 * Math.min(oct, 3);
      voice(semis(root), 0.26, 'triangle', 1);
      voice(semis(root + 7), 0.3, 'sine', 0.8, 0.02);
      voice(semis(root + 12), 0.34, 'sine', 0.55, 0.05);
      break;
    }
    case 'fail': {
      // a miss — a soft downward minor-third sigh, low and short (a "no", not a buzz)
      voice(semis(-2), 0.18, 'sine', 0.7);
      voice(semis(-5), 0.24, 'sine', 0.6, 0.07);
      break;
    }
  }
}
