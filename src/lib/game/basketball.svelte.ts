/**
 * basketball.svelte.ts — Ramp Olympics event #2: flick-to-shoot hoops.
 *
 * THE LOOP: the hoop is bolted down where a hoop belongs — it never moves. YOU
 * move: each shot you're at a new spot on the court (a spot-shooting drill —
 * "around the world"), so the angle and distance to the rim keep changing. You
 * drag to aim the arc and release to shoot; sink it for two, and a clean swish
 * (nothing but net) banks a bonus while the combo multiplier climbs. A fixed
 * run clock keeps it urgent — score as many as you can, then your run goes on
 * the global board. The product wink: "nothing but net — every bill paid clean"
 * (Ramp Bill Pay).
 *
 * Physics is honest projectile motion. The forward speed is SOLVED from the
 * spot's distance to the fixed rim (so every spot is reachable), then scaled by
 * how hard you flicked — perfect power swishes, weak falls short, hard sails
 * long. The flick's angle aims left/right. Power × aim = the whole skill, and
 * the parabola is drawn on the court so the geometry is visible. State lives in
 * one `ArcadeRun` subclass read by both the 3D scene and the HUD.
 */
import { ArcadeRun } from './run.svelte';

const RUN_SECONDS = 45;
const GRAVITY = 24; //         world gravity (units/s²)
export const BALL_R = 0.42; //  ball radius
export const RIM_Y = 5.2; //    rim height
export const RIM_R = 1.3; //    rim inner radius (forgiving, but skill still reads)

/** The hoop is FIXED — physical, bolted to the floor. You shoot from spots. */
export const HOOP_X = 0;
export const HOOP_Z = -2;
const SPOT_Y = 1.5; //          ball-release height (the shooter's hands)

const THETA = (56 * Math.PI) / 180; // launch angle (a clean jump-shot arc)
const TAN = Math.tan(THETA);
const RISE = RIM_Y - SPOT_Y; //      vertical climb from hands to rim
const IDEAL_PX = 200; //             upward flick (px) for a perfect-power shot

export type BallState = 'held' | 'flying' | 'settling';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Shot {
  kind: 'make' | 'swish' | 'miss';
  gained: number;
}

class Basketball extends ArcadeRun {
  ball = $state<Vec3>({ x: 0, y: SPOT_Y, z: 7 });
  vel: Vec3 = { x: 0, y: 0, z: 0 };
  ballState = $state<BallState>('held');

  /** The shooting spot (where the held ball sits). Moves every shot, not the rim. */
  spot = $state<Vec3>({ x: 0, y: SPOT_Y, z: 7 });

  // The rim is fixed; exposed for the scene to read (never mutated).
  readonly hoopX = HOOP_X;
  readonly hoopZ = HOOP_Z;

  makes = $state(0); //          baskets this run (drives the difficulty ramp)
  shotsTaken = $state(0);

  // transient feedback (make / swish / miss banner)
  feedback = $state<Shot | null>(null);
  shake = $state(0); //          decaying impulse for the camera kick on a make

  // ── aim assist: the visible geometry of the shot ────────────────
  // `guide` is the perfect parabola from the spot into the rim (shown while you
  // hold the ball — it teaches power + aim). `preview` is the live arc for your
  // current drag, so you can see the shot before you release.
  guide = $state<Vec3[]>([]);
  preview = $state<Vec3[]>([]);
  aiming = $state(false);

  private feedbackClearAt = 0;
  private rerackAt = 0;
  private touchedRim = false;

  constructor() {
    super('basketball', RUN_SECONDS);
  }

  protected reset() {
    this.makes = 0;
    this.shotsTaken = 0;
    this.feedback = null;
    this.rack();
  }

  /** Horizontal speed that arcs from the current spot to the rim. */
  private idealVh() {
    const dz = this.spot.z - HOOP_Z; //  forward distance, spot → fixed rim
    return Math.sqrt((GRAVITY * dz * dz) / (2 * (dz * TAN - RISE)));
  }

  /** Solve the launch velocity for a flick, or null if it's too soft to be a shot. */
  private launchVel(dx: number, dy: number): Vec3 | null {
    const up = Math.max(0, -dy);
    if (up < 16) return null; //  a tap or downward swipe isn't a shot
    const power = Math.min(1.22, Math.max(0.74, up / IDEAL_PX)); // 1.0 = perfect
    const vh = this.idealVh() * power;
    return { x: (dx / 200) * 6, y: vh * TAN, z: -vh };
  }

  /** Sample a parabola from the current spot for `n` steps — the visible geometry. */
  private sampleArc(v: Vec3, n: number): Vec3[] {
    const pts: Vec3[] = [];
    let x = this.spot.x, y = this.spot.y, z = this.spot.z, vy = v.y;
    const dt = 0.06;
    for (let i = 0; i < n; i++) {
      pts.push({ x, y, z });
      x += v.x * dt;
      z += v.z * dt;
      y += vy * dt;
      vy -= GRAVITY * dt;
      if (y < 0.2 || z < HOOP_Z - 1.2) break;
    }
    return pts;
  }

  /** The perfect parabola from the spot into the fixed rim (recomputed per spot). */
  private computeGuide() {
    const vh = this.idealVh();
    const dz = this.spot.z - HOOP_Z;
    const vx = (HOOP_X - this.spot.x) / (dz / vh); //  lateral speed to land on centre
    this.guide = this.sampleArc({ x: vx, y: vh * TAN, z: -vh }, 18);
  }

  // ── aim lifecycle (pointer down → move → up in the HUD) ──────────
  aimStart() {
    if (this.phase === 'playing' && this.ballState === 'held') this.aiming = true;
  }
  aimMove(dx: number, dy: number) {
    if (!this.aiming) return;
    const v = this.launchVel(dx, dy);
    this.preview = v ? this.sampleArc(v, 16) : [];
  }
  aimEnd(dx: number, dy: number) {
    this.aiming = false;
    this.preview = [];
    this.shoot(dx, dy);
  }
  aimCancel() {
    this.aiming = false;
    this.preview = [];
  }

  /** A flick from the HUD: launch the held ball. dx,dy are the swipe delta (px). */
  shoot(dx: number, dy: number) {
    if (this.phase === 'ready') {
      this.start();
      return;
    }
    if (this.phase !== 'playing' || this.ballState !== 'held') return;
    const v = this.launchVel(dx, dy);
    if (!v) return;
    this.vel = v;
    this.ballState = 'flying';
    this.touchedRim = false;
    this.shotsTaken += 1;
    this.guide = []; //  hide the guide while the ball is in the air
  }

  protected step(dt: number) {
    // clear the feedback banner + decay the camera kick in real time
    if (this.feedback && this.realClock >= this.feedbackClearAt) this.feedback = null;
    this.shake = Math.max(0, this.shake - dt * 2.4);

    if (this.ballState === 'flying') {
      this.integrate(dt, /* checkRim */ true);
      // missed the rim entirely: hit the floor, or sailed past the hoop
      if (this.ballState === 'flying' && (this.ball.y <= BALL_R || this.ball.z < HOOP_Z - 2)) {
        this.resolveMiss();
      }
    } else if (this.ballState === 'settling') {
      this.integrate(dt, /* checkRim */ false);
      if (this.ball.y <= BALL_R) {
        this.ball.y = BALL_R;
        this.vel.y *= -0.42; //  a little bounce so it feels physical
        this.vel.x *= 0.7;
        this.vel.z *= 0.7;
      }
      if (this.realClock >= this.rerackAt) this.rack();
    }
  }

  /** Step the projectile; optionally test for a make as it descends through the rim. */
  private integrate(dt: number, checkRim: boolean) {
    const prevY = this.ball.y;
    this.ball.x += this.vel.x * dt;
    this.ball.y += this.vel.y * dt;
    this.ball.z += this.vel.z * dt;
    this.vel.y -= GRAVITY * dt;

    if (!checkRim || this.vel.y >= 0) return; //  only score on the way down
    if (prevY > RIM_Y && this.ball.y <= RIM_Y) {
      const d = Math.hypot(this.ball.x - HOOP_X, this.ball.z - HOOP_Z);
      if (d <= RIM_R) {
        this.resolveMake(d);
      } else if (d <= RIM_R + BALL_R + 0.25) {
        this.touchedRim = true; //  clipped iron — still live, but no swish
      }
    }
  }

  private resolveMake(distFromCenter: number) {
    const swish = !this.touchedRim && distFromCenter < RIM_R * 0.55;
    const gained = this.bank(2 + (swish ? 1 : 0));
    this.feedback = { kind: swish ? 'swish' : 'make', gained };
    this.feedbackClearAt = this.realClock + 1.2;
    this.shake = Math.min(1, this.shake + (swish ? 0.9 : 0.6));
    this.makes += 1;
    // drop straight through the net for a clean visual
    this.vel = { x: 0, y: -3, z: 0 };
    this.ballState = 'settling';
    this.rerackAt = this.realClock + 0.55;
  }

  private resolveMiss() {
    this.breakCombo();
    this.feedback = { kind: 'miss', gained: 0 };
    this.feedbackClearAt = this.realClock + 0.9;
    this.ballState = 'settling';
    this.rerackAt = this.realClock + 0.5;
  }

  /**
   * Pick the next shooting spot. The first shot of a run is a straight-on gimme
   * so you find the feel; after that the spot ranges wider (angle) and deeper
   * (distance) as your make count climbs, so the run keeps tightening.
   */
  private placeSpot() {
    if (this.shotsTaken === 0) {
      this.spot = { x: 0, y: SPOT_Y, z: 7 };
    } else {
      const t = Math.min(1, this.makes / 14); //              difficulty ramp 0→1
      const xr = 1.0 + t * 2.6; //                            ±1.0 → ±3.6 angle
      const z = 6.5 + Math.random() * (1.5 + t * 3.0); //     6.5 → up to ~11 deep
      this.spot = { x: (Math.random() * 2 - 1) * xr, y: SPOT_Y, z };
    }
    this.computeGuide();
  }

  /** Re-rack a held ball at a fresh shooting spot (the rim stays put). */
  private rack() {
    this.placeSpot();
    this.ball = { ...this.spot };
    this.vel = { x: 0, y: 0, z: 0 };
    this.ballState = 'held';
  }
}

export const bball = new Basketball();

if (import.meta.env.DEV) (globalThis as Record<string, unknown>).bball = bball;
