/**
 * store.svelte.ts — the single reactive brain of the game (Svelte 5 runes).
 *
 * One `GameState` instance owns everything that changes over time: the master
 * clock, the auto-skate motion, the active trick animation, the typed buffer,
 * and the score/combo economy. Both the 3D scene and the HTML HUD read from
 * this same instance, so they never drift out of sync.
 *
 * Why a class with `$state` fields? In Svelte 5 a `.svelte.ts` module can use
 * runes, and class fields marked `$state` become deeply reactive. Exporting a
 * singleton gives us a tiny, dependency-free global store.
 *
 * Performance note: the per-frame trail of past positions is intentionally
 * NOT reactive — it lives in a plain array (`trailPoints`) that the trail mesh
 * reads imperatively, so we don't pay Svelte's reactivity cost 60×/second on a
 * 64-element buffer.
 */

import * as THREE from 'three';
import { surfacePoint, WIDTH } from './halfpipe';
import { matchBuffer, type Trick } from './tricks';

const COMBO_WINDOW = 4.5; //  seconds you have to chain the next trick
const POP_HEIGHT = 5.2; //    how high the skater pops on a trick
const RIDE_SPEED = 1.35; //   pendulum angular speed (higher = faster loop)
const TRAIL_LEN = 64; //      number of points retained in the ghost trail

/** Live transform of the skater, written each frame, read by the 3D scene. */
export interface SkaterPose {
  x: number;
  y: number;
  z: number;
  slope: number; //  board nose tilt from the ramp surface
  facing: number; // +1 skating right, -1 skating left
  roll: number; //   kickflip rotation (board long axis)
  yaw: number; //    spin rotation (vertical)
  shuv: number; //   shuvit rotation (board short axis)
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
    roll: 0, yaw: 0, shuv: 0, airing: false,
  });

  // ── active trick animation ──────────────────────────────────────
  activeTrick = $state<Trick | null>(null);
  private trickStart = 0;

  // ── typing ──────────────────────────────────────────────────────
  buffer = $state('');
  /** 'idle' | 'typing' | 'miss' — drives the input box styling. */
  inputStatus = $state<'idle' | 'typing' | 'miss'>('idle');
  private missClearAt = 0;

  // ── score economy ───────────────────────────────────────────────
  score = $state(0);
  combo = $state(0);
  comboTimer = $state(0);
  best = $state(0);
  landedCount = $state(0);

  // ── transient "trick landed" banner ─────────────────────────────
  flash = $state<{ trick: Trick; gained: number; mult: number } | null>(null);
  private flashClearAt = 0;

  /** The combo multiplier currently applied (never below 1). */
  get multiplier() {
    return Math.max(1, this.combo);
  }

  // ── keyboard entry ──────────────────────────────────────────────
  /** Feed a single keydown into the trick parser. */
  type(key: string) {
    this.started = true;
    if (key === 'Backspace') {
      this.buffer = this.buffer.slice(0, -1);
      this.inputStatus = this.buffer ? 'typing' : 'idle';
      return;
    }
    if (key === 'Escape') {
      this.buffer = '';
      this.inputStatus = 'idle';
      return;
    }
    // Only single alphanumeric characters extend the buffer.
    if (key.length !== 1 || !/[a-z0-9]/i.test(key)) return;

    const next = (this.buffer + key.toLowerCase()).slice(0, 16);
    const res = matchBuffer(next);
    if (res.kind === 'none') {
      // Dead end: reject the keystroke and briefly flash the box red.
      this.inputStatus = 'miss';
      this.missClearAt = this.clock + 0.35;
      return;
    }
    this.buffer = next;
    this.inputStatus = 'typing';
    if (res.kind === 'complete') this.land(res.trick);
  }

  /** Perform a trick directly — used by tappable HUD chips (mobile). */
  tap(trick: Trick) {
    this.started = true;
    this.land(trick);
  }

  /** Resolve a completed trick: launch the animation and bank the points. */
  private land(trick: Trick) {
    this.activeTrick = trick;
    this.trickStart = this.clock;
    this.combo += 1;
    this.comboTimer = COMBO_WINDOW;
    const gained = trick.points * this.multiplier;
    this.score += gained;
    this.best = Math.max(this.best, this.score);
    this.landedCount += 1;
    this.flash = { trick, gained, mult: this.multiplier };
    this.flashClearAt = this.clock + 1.6;
    this.buffer = '';
    this.inputStatus = 'idle';
  }

  // ── per-frame update, called from the scene's render loop ────────
  update(delta: number) {
    // Clamp delta so a tab-switch doesn't teleport the skater.
    const dt = Math.min(delta, 1 / 20);
    this.clock += dt;
    const t = this.clock;

    // Auto-skate: a pendulum sweep across the half-pipe. sin() naturally
    // slows at the lips (velocity → 0), giving a satisfying hang at the top.
    const p = Math.sin(t * RIDE_SPEED);
    const vel = Math.cos(t * RIDE_SPEED); // sign = travel direction
    const s = surfacePoint(p);

    // Trick animation overlay.
    let popY = 0;
    let roll = 0, yaw = 0, shuv = 0;
    let airing = false;
    if (this.activeTrick) {
      const k = (t - this.trickStart) / this.activeTrick.air;
      if (k >= 1) {
        this.activeTrick = null; // landed
      } else {
        airing = true;
        // Smooth pop arc up and back down (half sine).
        popY = Math.sin(k * Math.PI) * POP_HEIGHT;
        const tau = Math.PI * 2;
        roll = this.activeTrick.flip * tau * k;
        yaw = this.activeTrick.spin * tau * k;
        shuv = this.activeTrick.shuv * tau * k;
      }
    }

    const facing = Math.abs(vel) < 0.02 ? this.pose.facing : Math.sign(vel) || 1;
    this.pose = {
      x: s.x,
      y: s.y + popY,
      z: 0,
      slope: s.slope,
      facing,
      roll,
      yaw,
      shuv,
      airing,
    };

    // Push the current board position into the ghost-trail ring buffer.
    trailHead = (trailHead + 1) % TRAIL_LEN;
    trailPoints[trailHead].set(this.pose.x, this.pose.y + 0.6, this.pose.z);

    // Combo countdown.
    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
      }
    }

    // Clear transient UI states on their timers.
    if (this.inputStatus === 'miss' && t >= this.missClearAt) {
      this.inputStatus = this.buffer ? 'typing' : 'idle';
    }
    if (this.flash && t >= this.flashClearAt) this.flash = null;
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

// Dev-only handle for debugging/automated visual checks in the browser console.
if (import.meta.env.DEV) (globalThis as Record<string, unknown>).game = game;
