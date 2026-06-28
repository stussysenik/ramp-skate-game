/**
 * billiards.svelte.ts — Ramp Olympics event #3: bank-shot pool (Ramp Treasury).
 *
 * THE LOOP: the table is bolted down — fixed felt, fixed pockets. You aim the
 * cue ball by dragging (the cue line AND its first bank/reflection path draw on
 * the felt so the angle is visible math), and release with power to strike. Pot
 * object balls for points at the combo multiplier; a ball sunk off a rail (a
 * bank shot) pays a Treasury yield bonus. Clear the rack and a fresh, bigger
 * rack appears — a timed run-the-table contest, then your run hits the board.
 * "read the angle, bank the shot, stack the yield."
 *
 * Physics is an honest 2D sim on the felt plane: balls roll with friction,
 * collide elastically (equal-mass momentum transfer), bounce off rails, and drop
 * when they reach a pocket. State lives in one `ArcadeRun` subclass read by both
 * the 3D scene and the HUD, exactly like basketball.
 */
import { ArcadeRun } from './run.svelte';
import { haptic } from './haptics';
import { sfx } from './audio.svelte';

const RUN_SECONDS = 60;
export const BALL_R = 0.34; //   ball radius
export const PW = 4.6; //        playfield half-width (x)
export const PH = 8.0; //        playfield half-length (z)
export const POCKET_R = 0.66; // pocket capture radius (forgiving)
const RAIL_X = PW - BALL_R; //   ball-centre bound off the side rails
const RAIL_Z = PH - BALL_R; //   ball-centre bound off the end rails
const FRICTION = 1.4; //         felt roll decay (per second, exponential) — settles in ~3–4s
const STRIKE_SPEED = 26; //      cue-ball speed at full power
const STOP_SPEED = 0.35; //      below this a ball is considered at rest

/** The six fixed pockets: four corners + two side. */
export const POCKETS = [
  { x: -PW, z: -PH }, { x: PW, z: -PH },
  { x: -PW, z: PH }, { x: PW, z: PH },
  { x: -PW, z: 0 }, { x: PW, z: 0 },
];

export interface Ball {
  id: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  potted: boolean;
  color: string;
  cue: boolean;
  money: boolean; //  the gold "yield" ball — worth more
  value: number;
}

export interface Pot {
  banked: boolean;
  money: boolean;
  gained: number;
}

const CUE = '#f4f4ee';
const RACK_COLORS = ['#f58426', '#1d6fb8', '#d6fb51', '#ff2d87', '#1f7a4d'];

class Billiards extends ArcadeRun {
  balls = $state<Ball[]>([]);
  rackSize = 3; //                grows as you clear the table

  // aim geometry (the visible angle + bank path)
  aiming = $state(false);
  aimDir = $state<{ x: number; z: number }>({ x: 0, z: -1 });
  power = $state(0);
  cueLine = $state<{ x: number; z: number }[]>([]); //  straight aim to first rail
  bankLine = $state<{ x: number; z: number }[]>([]); //  the reflected continuation

  feedback = $state<Pot | null>(null);
  shake = $state(0);
  rolling = $state(false); //     true while balls are in motion (aim locked)

  private feedbackClearAt = 0;
  private bankedThisShot = false;

  constructor() {
    super('billiards', RUN_SECONDS);
  }

  /** The cue ball (always balls[0]); held at rest between shots. */
  get cue(): Ball {
    return this.balls[0];
  }
  get live(): Ball[] {
    return this.balls.filter((b) => !b.potted);
  }

  protected reset() {
    this.rackSize = 3;
    this.feedback = null;
    this.rack();
  }

  /** Rack the cue ball + a triangle of object balls (one is the gold money ball). */
  private rack() {
    const balls: Ball[] = [
      { id: 0, x: 0, z: PH * 0.55, vx: 0, vz: 0, potted: false, color: CUE, cue: true, money: false, value: 0 },
    ];
    // a tidy triangle near the far end; the apex ball is the gold money ball
    const n = Math.min(6, this.rackSize);
    let id = 1;
    let placed = 0;
    let row = 0;
    outer: while (placed < n) {
      for (let i = 0; i <= row; i++) {
        if (placed >= n) break outer;
        const x = (i - row / 2) * (BALL_R * 2.1);
        const z = -PH * 0.45 - row * (BALL_R * 1.9);
        const money = placed === 0; //  apex
        balls.push({
          id: id++,
          x,
          z,
          vx: 0,
          vz: 0,
          potted: false,
          color: money ? '#ffcf3a' : RACK_COLORS[(placed - 1 + RACK_COLORS.length) % RACK_COLORS.length],
          cue: false,
          money,
          value: money ? 5 : 2,
        });
        placed++;
      }
      row++;
    }
    this.balls = balls;
    this.computeAim();
  }

  // ── aim lifecycle ───────────────────────────────────────────────
  aimStart() {
    if (this.phase === 'playing' && !this.rolling) this.aiming = true;
  }
  aimMove(dx: number, dy: number) {
    if (!this.aiming) return;
    const len = Math.hypot(dx, dy);
    if (len < 6) return;
    // screen → felt: right = +x, up (dy<0) = away (−z toward the rack)
    this.aimDir = { x: dx / len, z: dy / len };
    this.power = Math.min(1, Math.max(0.18, len / 240));
    this.computeAim();
  }
  aimEnd() {
    if (!this.aiming) return;
    this.aiming = false;
    if (this.power > 0.18) this.strike();
  }
  aimCancel() {
    this.aiming = false;
  }

  /** Trace the cue line to the first rail, then the single reflected bank path. */
  private computeAim() {
    if (this.rolling || !this.cue) {
      this.cueLine = [];
      this.bankLine = [];
      return;
    }
    const hit = this.rayToRail(this.cue.x, this.cue.z, this.aimDir.x, this.aimDir.z);
    this.cueLine = sample(this.cue.x, this.cue.z, hit.x, hit.z);
    // reflect off the rail it met and continue a shorter preview
    const rd = { x: hit.nx ? -this.aimDir.x : this.aimDir.x, z: hit.nz ? -this.aimDir.z : this.aimDir.z };
    const hit2 = this.rayToRail(hit.x, hit.z, rd.x, rd.z, 6);
    this.bankLine = sample(hit.x, hit.z, hit2.x, hit2.z);
  }

  /** March a ray from (x,z) along (dx,dz) to the first rail; report which axis it hit. */
  private rayToRail(x: number, z: number, dx: number, dz: number, maxLen = 24) {
    let tx = Infinity, tz = Infinity;
    if (dx > 1e-4) tx = (RAIL_X - x) / dx;
    else if (dx < -1e-4) tx = (-RAIL_X - x) / dx;
    if (dz > 1e-4) tz = (RAIL_Z - z) / dz;
    else if (dz < -1e-4) tz = (-RAIL_Z - z) / dz;
    const t = Math.min(tx, tz, maxLen);
    return { x: x + dx * t, z: z + dz * t, nx: tx <= tz, nz: tz < tx };
  }

  private strike() {
    if (!this.cue || this.rolling) return;
    this.cue.vx = this.aimDir.x * STRIKE_SPEED * this.power;
    this.cue.vz = this.aimDir.z * STRIKE_SPEED * this.power;
    this.rolling = true;
    this.bankedThisShot = false;
    this.cueLine = [];
    this.bankLine = [];
    haptic('light'); //  the cue struck
    sfx('light');
  }

  protected step(dt: number) {
    if (this.feedback && this.realClock >= this.feedbackClearAt) this.feedback = null;
    this.shake = Math.max(0, this.shake - dt * 2.4);
    if (!this.rolling) return;

    // substep for stable collisions at speed
    const steps = 4;
    const h = dt / steps;
    for (let s = 0; s < steps; s++) this.substep(h);

    // settle check: all balls at rest → resolve the shot
    if (this.live.every((b) => Math.hypot(b.vx, b.vz) < STOP_SPEED)) {
      for (const b of this.balls) {
        b.vx = 0;
        b.vz = 0;
      }
      this.rolling = false;
      this.afterShot();
    }
  }

  private substep(h: number) {
    const decay = Math.exp(-FRICTION * h);
    for (const b of this.live) {
      b.x += b.vx * h;
      b.z += b.vz * h;
      b.vx *= decay;
      b.vz *= decay;
      // rails
      if (b.x > RAIL_X) { b.x = RAIL_X; b.vx = -b.vx; this.bankedThisShot = true; }
      else if (b.x < -RAIL_X) { b.x = -RAIL_X; b.vx = -b.vx; this.bankedThisShot = true; }
      if (b.z > RAIL_Z) { b.z = RAIL_Z; b.vz = -b.vz; this.bankedThisShot = true; }
      else if (b.z < -RAIL_Z) { b.z = -RAIL_Z; b.vz = -b.vz; this.bankedThisShot = true; }
    }
    // elastic ball-ball
    const live = this.live;
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const a = live[i], b = live[j];
        const nx = b.x - a.x, nz = b.z - a.z;
        const d = Math.hypot(nx, nz);
        if (d > 0 && d < BALL_R * 2) {
          const ux = nx / d, uz = nz / d;
          const rel = (a.vx - b.vx) * ux + (a.vz - b.vz) * uz;
          if (rel > 0) {
            a.vx -= rel * ux; a.vz -= rel * uz;
            b.vx += rel * ux; b.vz += rel * uz;
          }
          const overlap = (BALL_R * 2 - d) / 2;
          a.x -= ux * overlap; a.z -= uz * overlap;
          b.x += ux * overlap; b.z += uz * overlap;
        }
      }
    }
    // pocket capture
    for (const b of this.live) {
      for (const p of POCKETS) {
        if (Math.hypot(b.x - p.x, b.z - p.z) < POCKET_R) {
          b.potted = true;
          this.onPot(b);
          break;
        }
      }
    }
  }

  private onPot(b: Ball) {
    if (b.cue) {
      // scratch — break the combo, the cue ball re-spots after the shot
      this.breakCombo();
      this.feedback = { banked: false, money: false, gained: 0 };
      this.feedbackClearAt = this.realClock + 1.0;
      return;
    }
    const banked = this.bankedThisShot;
    const gained = this.bank(b.value + (banked ? 2 : 0));
    if (banked || b.money) {
      haptic('big'); //  a bank shot / gold yield ball pops harder
      sfx('big', this.combo - 1);
    }
    this.feedback = { banked, money: b.money, gained };
    this.feedbackClearAt = this.realClock + 1.2;
    this.shake = Math.min(1, this.shake + (b.money ? 0.7 : 0.45) + (banked ? 0.2 : 0));
  }

  private afterShot() {
    // re-spot a scratched cue ball
    if (this.cue.potted) {
      this.cue.potted = false;
      this.cue.x = 0;
      this.cue.z = PH * 0.55;
    }
    // table cleared → bigger rack
    if (this.live.length <= 1) {
      this.rackSize = Math.min(6, this.rackSize + 1);
      this.rack();
    } else {
      this.computeAim();
    }
  }
}

/** Sample a straight segment into a handful of points for the drawn aim line. */
function sample(x0: number, z0: number, x1: number, z1: number, n = 14): { x: number; z: number }[] {
  const pts: { x: number; z: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push({ x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t });
  }
  return pts;
}

export const billiards = new Billiards();

if (import.meta.env.DEV) (globalThis as Record<string, unknown>).billiards = billiards;
