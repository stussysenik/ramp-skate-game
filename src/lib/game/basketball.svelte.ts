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
import { horizFrame, solveLaunchSpeed, sampleParabola, type V3 } from './trajectory';
import { BBALL_SPOTS, spotForAttempt, type FocalSpot } from './focalSpots';
import { haptic } from './haptics';
import { sfx } from './audio.svelte';

const RUN_SECONDS = 45;
const GRAVITY = 24; //         world gravity (units/s²)
export const BALL_R = 0.42; //  ball radius
export const RIM_Y = 5.2; //    rim height
export const RIM_R = 1.3; //    rim inner radius (forgiving, but skill still reads)

/** The hoop is FIXED — physical, bolted to the floor. You shoot from spots. */
export const HOOP_X = 0;
export const HOOP_Z = -2;
const HOOP_GROUND: V3 = { x: HOOP_X, y: 0, z: HOOP_Z }; // rim footprint (for the horizontal solve)
const SPOT_Y = 1.5; //          ball-release height (the shooter's hands)

const THETA = (56 * Math.PI) / 180; // launch angle (a clean jump-shot arc)
const TAN = Math.tan(THETA);
const RISE = RIM_Y - SPOT_Y; //      vertical climb from hands to rim
const IDEAL_PX = 200; //             upward flick (px) for a perfect-power shot
const AIM_SPAN = 2.5; //             max lateral aim speed (units/s) at a full sideways drag

export type BallState = 'held' | 'flying' | 'settling';

export type Vec3 = V3;

export interface Shot {
  kind: 'make' | 'swish' | 'miss';
  gained: number;
  money?: boolean; //  the make was a money ball (gold feedback)
}

class Basketball extends ArcadeRun {
  ball = $state<Vec3>({ x: 0, y: SPOT_Y, z: 7 });
  vel: Vec3 = { x: 0, y: 0, z: 0 };
  ballState = $state<BallState>('held');

  /** The shooting spot (where the held ball sits). Moves every shot, not the rim. */
  spot = $state<Vec3>({ x: 0, y: SPOT_Y, z: 7 });
  /** The named focal position this attempt is taken from (free throw / wing / …). */
  current = $state<FocalSpot>(BBALL_SPOTS[0]);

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

  /**
   * Solve the launch velocity for a flick, or null if it's too soft to be a shot.
   * The shot is solved along the TRUE spot→rim line (not just the z-axis), so a
   * corner or wing arcs straight at the rim instead of skewing off-center. Power
   * scales the solved ideal (under = short, over = long); the sideways drag adds
   * a lateral aim perpendicular to the firing line.
   */
  private launchVel(dx: number, dy: number): Vec3 | null {
    const up = Math.max(0, -dy);
    if (up < 16) return null; //  a tap or downward swipe isn't a shot
    const f = horizFrame(this.spot, HOOP_GROUND);
    const ideal = solveLaunchSpeed(f.dist, RISE, THETA, GRAVITY);
    if (ideal === null) return null;
    const power = Math.min(1.22, Math.max(0.74, up / IDEAL_PX)); // 1.0 = perfect
    const vh = ideal * power;
    const aim = Math.max(-1, Math.min(1, dx / 200)) * AIM_SPAN;
    return {
      x: f.fx * vh + f.px * aim,
      y: vh * TAN,
      z: f.fz * vh + f.pz * aim,
    };
  }

  /** The perfect parabola from the spot into the fixed rim (recomputed per spot). */
  private computeGuide() {
    const f = horizFrame(this.spot, HOOP_GROUND);
    const ideal = solveLaunchSpeed(f.dist, RISE, THETA, GRAVITY);
    if (ideal === null) {
      this.guide = [];
      return;
    }
    const vel: Vec3 = { x: f.fx * ideal, y: ideal * TAN, z: f.fz * ideal };
    this.guide = sampleParabola(this.spot, vel, GRAVITY, 20, { floor: 0.2, stopZ: HOOP_Z - 1.2 });
  }

  // ── aim lifecycle (pointer down → move → up in the HUD) ──────────
  aimStart() {
    if (this.phase === 'playing' && this.ballState === 'held') this.aiming = true;
  }
  aimMove(dx: number, dy: number) {
    if (!this.aiming) return;
    const v = this.launchVel(dx, dy);
    this.preview = v ? sampleParabola(this.spot, v, GRAVITY, 18, { floor: 0.2, stopZ: HOOP_Z - 1.2 }) : [];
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
    haptic('light'); //  the ball left your hand
    sfx('light');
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
    const spot = this.current;
    // Spot value (deep threes > free throw) + swish bonus + money-ball bonus.
    const points = spot.value + (swish ? 1 : 0) + (spot.money ? 2 : 0);
    const gained = this.bank(points);
    if (swish || spot.money) {
      haptic('big'); //  a clean swish / money ball earns the richer pop
      sfx('big', this.combo - 1);
    }
    this.feedback = { kind: swish ? 'swish' : 'make', gained, money: spot.money };
    this.feedbackClearAt = this.realClock + 1.2;
    this.shake = Math.min(1, this.shake + (swish ? 0.9 : 0.6) + (spot.money ? 0.2 : 0));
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
   * Pick the next shooting spot. Attempts rotate through the three-point-contest
   * lap (free throw → corner → wing → top/money → wing → corner) against the
   * fixed rim, so each shot is a recognizable position — the difficulty is the
   * angle and value of the spot, never a moved hoop.
   */
  private placeSpot() {
    this.current = spotForAttempt(this.shotsTaken);
    this.spot = { x: this.current.x, y: SPOT_Y, z: this.current.z };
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
