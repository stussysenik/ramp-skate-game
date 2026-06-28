/**
 * soccer.svelte.ts — Ramp Olympics event #4: bent free kicks (Ramp Travel).
 *
 * THE LOOP: the goal is bolted to the pitch and a keeper guards it. You kick
 * from a rotating set of recognizable dead-ball spots (penalty spot, free-kick
 * angles around the box) — the goal never moves, you do. A flick sets power
 * (how hard), aim (which way), and CURVE: drag sideways and the ball swings out
 * then bends back, so you can bend it past the keeper into the far corner. The
 * bent trajectory is drawn (a guide arc + a live preview) so the curve is
 * visible geometry. Beat the keeper for points × combo; the keeper sharpens as
 * the run escalates, and a money "bonus kick" pays more. "bend it past borders,
 * expensed on landing."
 *
 * Physics is a parabola (gravity) plus a constant lateral acceleration (a Magnus
 * curve) — solved forward so every spot can reach goal. One ArcadeRun subclass.
 */
import { ArcadeRun } from './run.svelte';
import { horizFrame, solveLaunchSpeed, type V3 } from './trajectory';
import { haptic } from './haptics';
import { sfx } from './audio.svelte';

const RUN_SECONDS = 50;
const GRAVITY = 18;
export const BALL_R = 0.3;
export const GOAL_Z = -15; //    goal line (fixed)
export const GOAL_HW = 3.6; //   goal half-width
export const GOAL_H = 2.3; //    crossbar height
const KICK_Y = 0.3; //           ball height on the ground at the kick
const TARGET_Y = 1.15; //        aim height where the ball crosses the line
const THETA = (30 * Math.PI) / 180; // free-kick launch angle
const TAN = Math.tan(THETA);
const RISE = TARGET_Y - KICK_Y;
const IDEAL_PX = 200;
const CURVE_V0 = 5.0; //         initial sideways speed at full curve (the swing)
const CURVE_A = 9.0; //          lateral accel into the curve (the bend that finds the corner)

export type BallState = 'held' | 'flying' | 'settling';

export interface SoccerSpot {
  id: string;
  label: string;
  x: number;
  z: number;
  value: number;
  money?: boolean;
}

/** Recognizable dead-ball spots around the box; goal mouth is at z = GOAL_Z. */
export const SOCCER_SPOTS: SoccerSpot[] = [
  { id: 'pen', label: 'penalty spot', x: 0, z: GOAL_Z + 9, value: 2 },
  { id: 'dl', label: 'left angle', x: -5, z: GOAL_Z + 12, value: 3 },
  { id: 'dc', label: 'top of box', x: 0, z: GOAL_Z + 14, value: 3, money: true },
  { id: 'dr', label: 'right angle', x: 5, z: GOAL_Z + 12, value: 3 },
  { id: 'wl', label: 'left wing', x: -8, z: GOAL_Z + 10, value: 4 },
  { id: 'wr', label: 'right wing', x: 8, z: GOAL_Z + 10, value: 4 },
];

export interface Kick {
  kind: 'goal' | 'save' | 'miss';
  gained: number;
  money?: boolean;
}

class Soccer extends ArcadeRun {
  ball = $state<V3>({ x: 0, y: KICK_Y, z: SOCCER_SPOTS[0].z });
  vel: V3 = { x: 0, y: 0, z: 0 };
  curveAccel = 0; //              live lateral accel on the flying ball
  perp = { x: 1, z: 0 }; //       lateral (curve) axis for the current spot
  ballState = $state<BallState>('held');

  spot = $state<V3>({ x: 0, y: KICK_Y, z: SOCCER_SPOTS[0].z });
  current = $state<SoccerSpot>(SOCCER_SPOTS[0]);

  keeperX = $state(0); //         keeper position along the goal mouth
  private keeperTarget = 0;
  makes = $state(0);
  kicks = $state(0);

  guide = $state<V3[]>([]);
  preview = $state<V3[]>([]);
  aiming = $state(false);

  feedback = $state<Kick | null>(null);
  shake = $state(0);
  private feedbackClearAt = 0;
  private rerackAt = 0;
  private resolved = false;

  constructor() {
    super('soccer', RUN_SECONDS);
  }

  /** Keeper reach + tracking speed — both sharpen as makes climb, so the corners
   *  start beatable and tighten over the run. Base values leave a real corner
   *  window past the keeper but inside the post. */
  private get saveR() {
    return 0.8 + Math.min(0.45, this.makes * 0.025);
  }
  private get keeperSpeed() {
    return 2.2 + Math.min(3.5, this.makes * 0.28);
  }

  protected reset() {
    this.makes = 0;
    this.kicks = 0;
    this.feedback = null;
    this.keeperX = 0;
    this.rack();
  }

  /** Solve the forward arc speed from the current spot to the goal line. */
  private idealSpeed() {
    const f = horizFrame(this.spot, { x: 0, y: 0, z: GOAL_Z });
    return { f, ideal: solveLaunchSpeed(f.dist, RISE, THETA, GRAVITY) };
  }

  /** Build a launch velocity + curve from a flick, or null if too soft. */
  private launch(dx: number, dy: number) {
    const up = Math.max(0, -dy);
    if (up < 16) return null;
    const { f, ideal } = this.idealSpeed();
    if (ideal === null) return null;
    const power = Math.min(1.18, Math.max(0.8, up / IDEAL_PX));
    const speed = ideal * power;
    const curve = Math.max(-1, Math.min(1, dx / 200));
    // a continuous bend toward the corner: an initial sideways swing plus a
    // lateral accel in the SAME direction. Curve ~0.5 finds the corner; overcook
    // it and the ball sails past the post (a real miss window).
    const vLat = curve * CURVE_V0;
    const vel: V3 = {
      x: f.fx * speed + f.px * vLat,
      y: speed * TAN,
      z: f.fz * speed + f.pz * vLat,
    };
    return { vel, curveAccel: curve * CURVE_A, perp: { x: f.px, z: f.pz } };
  }

  /** Sample the bent trajectory: parabola + lateral curve accel along `perp`. */
  private sampleBent(vel: V3, curveAccel: number, perp: { x: number; z: number }, n: number): V3[] {
    const pts: V3[] = [];
    let x = this.spot.x, y = this.spot.y, z = this.spot.z;
    let vx = vel.x, vy = vel.y, vz = vel.z;
    const dt = 0.05;
    for (let i = 0; i < n; i++) {
      pts.push({ x, y, z });
      x += vx * dt; y += vy * dt; z += vz * dt;
      vy -= GRAVITY * dt;
      vx += perp.x * curveAccel * dt;
      vz += perp.z * curveAccel * dt;
      if (y < 0.05 || z < GOAL_Z - 0.5) break;
    }
    return pts;
  }

  private computeGuide() {
    const { f, ideal } = this.idealSpeed();
    if (ideal === null) {
      this.guide = [];
      return;
    }
    // a reference scoring shot: perfect power with a corner-finding bend, so the
    // guide demonstrates the curve that beats the keeper (not a saved straight)
    const c = 0.5;
    const vel: V3 = { x: f.fx * ideal + f.px * c * CURVE_V0, y: ideal * TAN, z: f.fz * ideal + f.pz * c * CURVE_V0 };
    this.guide = this.sampleBent(vel, c * CURVE_A, { x: f.px, z: f.pz }, 26);
  }

  aimStart() {
    if (this.phase === 'playing' && this.ballState === 'held') this.aiming = true;
  }
  aimMove(dx: number, dy: number) {
    if (!this.aiming) return;
    const l = this.launch(dx, dy);
    this.preview = l ? this.sampleBent(l.vel, l.curveAccel, l.perp, 24) : [];
  }
  aimEnd(dx: number, dy: number) {
    this.aiming = false;
    this.preview = [];
    this.kick(dx, dy);
  }
  aimCancel() {
    this.aiming = false;
    this.preview = [];
  }

  kick(dx: number, dy: number) {
    if (this.phase === 'ready') {
      this.start();
      return;
    }
    if (this.phase !== 'playing' || this.ballState !== 'held') return;
    const l = this.launch(dx, dy);
    if (!l) return;
    this.vel = l.vel;
    this.curveAccel = l.curveAccel;
    this.perp = l.perp;
    this.ballState = 'flying';
    this.resolved = false;
    this.kicks += 1;
    this.guide = [];
    haptic('light'); //  ball struck off the boot
    sfx('light');
  }

  protected step(dt: number) {
    if (this.feedback && this.realClock >= this.feedbackClearAt) this.feedback = null;
    this.shake = Math.max(0, this.shake - dt * 2.4);

    // keeper REACTS to the ball's current x (no anticipation), so a late bend
    // beats it into the corner — the whole point of curving the kick
    if (this.ballState === 'flying') {
      this.keeperTarget = Math.max(-GOAL_HW + 0.4, Math.min(GOAL_HW - 0.4, this.ball.x));
    } else {
      this.keeperTarget = 0; // recentre between kicks
    }
    const step = this.keeperSpeed * dt;
    this.keeperX += Math.max(-step, Math.min(step, this.keeperTarget - this.keeperX));

    if (this.ballState === 'flying') {
      this.integrate(dt);
    } else if (this.ballState === 'settling') {
      this.integrate(dt, /* noGoal */ true);
      if (this.ball.y <= BALL_R) {
        this.ball.y = BALL_R;
        this.vel.y *= -0.4;
        this.vel.x *= 0.7;
        this.vel.z *= 0.7;
      }
      if (this.realClock >= this.rerackAt) this.rack();
    }
  }

  private integrate(dt: number, noGoal = false) {
    const prevZ = this.ball.z;
    this.ball.x += this.vel.x * dt;
    this.ball.y += this.vel.y * dt;
    this.ball.z += this.vel.z * dt;
    this.vel.y -= GRAVITY * dt;
    this.vel.x += this.perp.x * this.curveAccel * dt;
    this.vel.z += this.perp.z * this.curveAccel * dt;

    if (noGoal || this.resolved) return;

    // crossed the goal line?
    if (prevZ > GOAL_Z && this.ball.z <= GOAL_Z) {
      const onTarget = Math.abs(this.ball.x) < GOAL_HW && this.ball.y > 0 && this.ball.y < GOAL_H;
      if (onTarget) {
        if (Math.abs(this.ball.x - this.keeperX) < this.saveR) this.resolveSave();
        else this.resolveGoal();
      } else {
        this.resolveMiss();
      }
      return;
    }
    // hit the ground short, or sailed wide/long without a goal
    if (this.ball.y <= BALL_R && this.vel.y < 0) this.resolveMiss();
  }

  private resolveGoal() {
    this.resolved = true;
    const spot = this.current;
    const points = spot.value + (spot.money ? 2 : 0);
    const gained = this.bank(points);
    haptic('big'); //  beating the keeper always earns the richer pop
    sfx('big', this.combo - 1);
    this.feedback = { kind: 'goal', gained, money: spot.money };
    this.feedbackClearAt = this.realClock + 1.3;
    this.shake = Math.min(1, this.shake + 0.6 + (spot.money ? 0.2 : 0));
    this.makes += 1;
    this.ballState = 'settling';
    this.rerackAt = this.realClock + 0.7;
  }

  private resolveSave() {
    this.resolved = true;
    this.breakCombo();
    this.feedback = { kind: 'save', gained: 0 };
    this.feedbackClearAt = this.realClock + 1.0;
    this.ballState = 'settling';
    this.rerackAt = this.realClock + 0.6;
  }

  private resolveMiss() {
    this.resolved = true;
    this.breakCombo();
    this.feedback = { kind: 'miss', gained: 0 };
    this.feedbackClearAt = this.realClock + 0.9;
    this.ballState = 'settling';
    this.rerackAt = this.realClock + 0.5;
  }

  private rack() {
    this.current = SOCCER_SPOTS[this.kicks % SOCCER_SPOTS.length];
    this.spot = { x: this.current.x, y: KICK_Y, z: this.current.z };
    this.ball = { ...this.spot };
    this.vel = { x: 0, y: 0, z: 0 };
    this.curveAccel = 0;
    this.ballState = 'held';
    this.computeGuide();
  }
}

export const soccer = new Soccer();

if (import.meta.env.DEV) (globalThis as Record<string, unknown>).soccer = soccer;
