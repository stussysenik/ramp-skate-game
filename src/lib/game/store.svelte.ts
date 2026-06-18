/**
 * store.svelte.ts — the single reactive brain of the game (Svelte 5 runes).
 *
 * THE LOOP (this is the addictive part):
 *   The skater auto-rides a pendulum across the half-pipe — you never steer it.
 *   As it rises toward each lip, a TRICK WINDOW opens: a target trick name
 *   rides the ghost-trail and you race to *type* it before the skater drops
 *   back down. Finish in time → you land it, score + combo climb, the rhythm
 *   speeds up. Miss the window → the combo resets, but the ride never stops.
 *
 * Because the game hands you the word, there's no "what should I do?" friction
 * — it's pure read-and-type flow, like a rhythm/typing game. That's what makes
 * it loop "just one more".
 *
 * Both the 3D scene and the HTML HUD read this same singleton, so they can
 * never drift out of sync.
 */

import * as THREE from 'three';
import { surfacePoint, WIDTH } from './halfpipe';
import { TRICKS, type Trick } from './tricks';

const POP_HEIGHT = 5.4; //    apex pop height on a landed trick
const BASE_SPEED = 1.0; //    pendulum angular speed (rad/s); ramps with combo
const OPEN_AT = 0.46; //      |phase| at which the trick window opens
const TRAIL_LEN = 72; //      points retained in the ghost trail

export interface SkaterPose {
  x: number; y: number; z: number;
  slope: number; facing: number;
  roll: number; yaw: number; shuv: number;
  squash: number; //  vertical squash/stretch for physics juice
  airing: boolean;
}

/** Non-reactive ring buffer of recent board positions for the neon trail. */
export const trailPoints: THREE.Vector3[] = Array.from(
  { length: TRAIL_LEN },
  () => new THREE.Vector3(0, 0, 0)
);
let trailHead = 0;

class GameState {
  // ── clock + motion ──────────────────────────────────────────────
  clock = $state(0);
  started = $state(false);
  pose: SkaterPose = $state({
    x: 0, y: 0, z: 0, slope: 0, facing: 1,
    roll: 0, yaw: 0, shuv: 0, squash: 1, airing: false,
  });

  // ── active trick animation (the visible pop) ────────────────────
  activeTrick = $state<Trick | null>(null);
  private trickStart = 0;
  private squashPulse = 0; // decays after a landing for the impact squash

  // ── trick window (the timed challenge) ──────────────────────────
  windowOpen = $state(false);
  target = $state<Trick | null>(null);
  matchLen = $state(0); //  how many chars of the target you've typed correctly
  private armed = true; //  one window per approach to a lip
  private landedThisWindow = false;
  private windowOpenedAt = 0;
  private windowDur = 1; // seconds the current window stays open
  inputStatus = $state<'idle' | 'typing' | 'miss'>('idle');
  private missClearAt = 0;

  // ── score economy ───────────────────────────────────────────────
  score = $state(0);
  combo = $state(0);
  best = $state(0);
  landed = $state(0);
  missed = $state(0);

  // ── transient banners ───────────────────────────────────────────
  flash = $state<{ trick: Trick; gained: number; mult: number } | null>(null);
  bail = $state(false);
  private flashClearAt = 0;
  private bailClearAt = 0;

  /** Combo multiplier currently applied (never below 1). */
  get multiplier() {
    return Math.max(1, this.combo);
  }
  /** Live pendulum speed — escalates with the combo for rising intensity. */
  private get speed() {
    return BASE_SPEED + Math.min(this.combo, 12) * 0.018;
  }
  /** The portion of the target already typed (for the highlighted ghost text). */
  get typed() {
    return this.target ? this.target.name.slice(0, this.matchLen) : '';
  }
  get rest() {
    return this.target ? this.target.name.slice(this.matchLen) : '';
  }
  /** Fraction of the trick window still remaining (1 → just opened, 0 → gone). */
  get windowFrac() {
    if (!this.windowOpen) return 0;
    return Math.max(0, Math.min(1, 1 - (this.clock - this.windowOpenedAt) / this.windowDur));
  }

  // ── keyboard entry ──────────────────────────────────────────────
  type(key: string) {
    this.started = true;
    if (key === 'Backspace') {
      if (this.matchLen > 0) this.matchLen -= 1;
      return;
    }
    if (key.length !== 1 || !/[a-z0-9]/i.test(key)) return;
    if (!this.windowOpen || !this.target) return; // only meaningful in-window

    const ch = key.toLowerCase();
    const expected = this.target.name[this.matchLen];
    if (ch === expected) {
      this.matchLen += 1;
      this.inputStatus = 'typing';
      if (this.matchLen >= this.target.name.length) this.land(this.target);
    } else {
      // Forgiving: wrong key doesn't reset progress, just a quick shake.
      this.inputStatus = 'miss';
      this.missClearAt = this.clock + 0.3;
    }
  }

  /** Tap a chip (mobile) — lands the trick directly, ignoring the window. */
  tap(trick: Trick) {
    this.started = true;
    this.land(trick);
  }

  /** Resolve a landed trick: pop animation + bank points. */
  private land(trick: Trick) {
    this.activeTrick = trick;
    this.trickStart = this.clock;
    this.combo += 1;
    const gained = trick.points * this.multiplier;
    this.score += gained;
    this.best = Math.max(this.best, this.score);
    this.landed += 1;
    this.flash = { trick, gained, mult: this.multiplier };
    this.flashClearAt = this.clock + 1.5;
    this.landedThisWindow = true;
    this.squashPulse = 1;
    this.closeWindow();
  }

  private openWindow(side: number) {
    this.windowOpen = true;
    this.matchLen = 0;
    this.landedThisWindow = false;
    this.target = this.pickTarget();
    this.windowOpenedAt = this.clock;
    // Window length tracks the swing time from the lip-climb through the air
    // back down — slower swings (low combo) give more time to read & type.
    this.windowDur = 2.15 / this.speed;
    void side;
  }

  private closeWindow() {
    this.windowOpen = false;
    this.matchLen = 0;
    this.inputStatus = 'idle';
  }

  /** Choose the next target trick, scaling difficulty with the combo. */
  private pickTarget(): Trick {
    const maxTier = Math.min(3, 1 + Math.floor(this.combo / 4));
    const pool = TRICKS.filter((t) => t.tier <= maxTier && t !== this.target);
    return pool[Math.floor(Math.random() * pool.length)] ?? TRICKS[0];
  }

  // ── per-frame update, called from the scene's render loop ────────
  update(delta: number) {
    const dt = Math.min(delta, 1 / 20);
    this.clock += dt;
    const t = this.clock;

    // Auto-skate pendulum. sin() naturally hangs at the lips (vel → 0).
    const phase = Math.sin(t * this.speed);
    const vel = Math.cos(t * this.speed);
    const absP = Math.abs(phase);
    const outward = Math.sign(phase) === Math.sign(vel); // climbing toward a lip
    const s = surfacePoint(phase);

    // Trick-window state machine: arm at the bottom, open on the climb,
    // close on the way back down (a miss if nothing landed).
    if (absP < 0.25) this.armed = true;
    if (this.started && this.armed && !this.windowOpen && outward && absP > OPEN_AT) {
      this.armed = false;
      this.openWindow(Math.sign(phase) || 1);
    }
    if (this.windowOpen && t - this.windowOpenedAt >= this.windowDur) {
      if (!this.landedThisWindow) this.miss();
      this.closeWindow();
    }

    // Trick pop animation overlay.
    let popY = 0, roll = 0, yaw = 0, shuv = 0, airing = false;
    if (this.activeTrick) {
      const k = (t - this.trickStart) / this.activeTrick.air;
      if (k >= 1) {
        this.activeTrick = null;
        this.squashPulse = 1; // landing impact
      } else {
        airing = true;
        popY = Math.sin(k * Math.PI) * POP_HEIGHT;
        const tau = Math.PI * 2;
        roll = this.activeTrick.flip * tau * k;
        yaw = this.activeTrick.spin * tau * k;
        shuv = this.activeTrick.shuv * tau * k;
      }
    }

    // Squash/stretch: stretch in the air, snappy squash pulse on landing.
    this.squashPulse = Math.max(0, this.squashPulse - dt * 4);
    const squash = airing ? 1.1 : 1 - this.squashPulse * 0.28;

    const facing = absP < 0.02 ? this.pose.facing : Math.sign(vel) || 1;
    this.pose = {
      x: s.x, y: s.y + popY, z: 0,
      slope: s.slope, facing,
      roll, yaw, shuv, squash, airing,
    };

    // Push board position into the ghost-trail ring buffer.
    trailHead = (trailHead + 1) % TRAIL_LEN;
    trailPoints[trailHead].set(this.pose.x, this.pose.y + 0.6, this.pose.z);

    // Clear transient states.
    if (this.inputStatus === 'miss' && t >= this.missClearAt) this.inputStatus = 'typing';
    if (this.flash && t >= this.flashClearAt) this.flash = null;
    if (this.bail && t >= this.bailClearAt) this.bail = false;
  }

  private miss() {
    if (this.combo > 0) {
      this.combo = 0;
      this.bail = true;
      this.bailClearAt = this.clock + 1.0;
    }
    this.missed += 1;
  }

  /** Ordered trail points (oldest → newest) for building the tube geometry. */
  orderedTrail(): THREE.Vector3[] {
    const out: THREE.Vector3[] = [];
    for (let i = 1; i <= TRAIL_LEN; i++) {
      out.push(trailPoints[(trailHead + i) % TRAIL_LEN]);
    }
    return out;
  }
}

export const game = new GameState();
export const RAMP_WIDTH = WIDTH;

// Dev-only handle for debugging / automated visual checks in the browser.
if (import.meta.env.DEV) (globalThis as Record<string, unknown>).game = game;
