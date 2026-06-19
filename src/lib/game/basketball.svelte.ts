/**
 * basketball.svelte.ts — Ramp Olympics event #2: flick-to-shoot hoops.
 *
 * THE LOOP: a ball sits in your hands; you *flick it* toward the hoop — swipe
 * harder for the deeper rack, steer left/right with the angle of the flick.
 * Sink it for two; a clean swish (nothing but net) banks a bonus and the combo
 * climbs, so a hot streak multiplies fast. Every few makes the hoop racks back
 * and slides to a new spot, so the run keeps tightening. You get a fixed run
 * clock — score as many as you can before time's up, then your run goes on the
 * global board. The product wink: "nothing but net — every bill paid clean"
 * (Ramp Bill Pay).
 *
 * Physics is honest projectile motion (gravity + a generous rim) so makes feel
 * earned, not scripted. The flick is the SAME input language as skate, so the
 * suite controls consistently. State lives in one `ArcadeRun` subclass read by
 * both the 3D scene and the HUD.
 */
import { ArcadeRun } from './run.svelte';

const RUN_SECONDS = 45;
const GRAVITY = 24; //        world gravity (units/s²)
export const BALL_R = 0.42; // ball radius
export const RIM_Y = 5.2; //  rim height
export const RIM_R = 1.3; //   rim inner radius (forgiving, but skill still reads)
const START = { x: 0, y: 1.5, z: 9 }; //   where the ball is held, near the camera

const THETA = (58 * Math.PI) / 180; // launch angle (a clean, high-arc jumper)
const TAN = Math.tan(THETA);
const RISE = RIM_Y - START.y; //     vertical climb from hands to rim
const IDEAL_PX = 200; //             upward flick (px) that lands a perfect-power shot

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
  ball = $state<Vec3>({ ...START });
  vel: Vec3 = { x: 0, y: 0, z: 0 };
  ballState = $state<BallState>('held');

  /** Hoop placement (rim centre). z is negative = ahead, into the screen. */
  hoopX = $state(0);
  hoopZ = $state(-3);
  makes = $state(0); //         total baskets this run (drives the rack sequence)
  shotsTaken = $state(0);

  // transient feedback (make / swish / miss banner)
  feedback = $state<Shot | null>(null);
  shake = $state(0); //         decaying impulse for the camera kick on a make

  // ── aim assist: the visible geometry of the shot ────────────────
  // `guide` is the perfect parabola into the current hoop (always shown while
  // you hold the ball — it teaches power + where to lead). `preview` is the
  // live arc for your current drag, so you can see the shot before you release.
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
   * A flick from the HUD: launch the held ball. dx,dy are the swipe delta (px).
   *
   * Forward speed is SOLVED from the hoop's distance (so every hoop, near or
   * deep, is reachable), then scaled by how hard you flicked — a perfect flick
   * (~IDEAL_PX) drops it dead-centre, a weak one falls short, a hard one sails
   * long. The horizontal angle of the flick aims left/right, so you have to
   * lead the hoop as it moves each shot. Power × aim = the whole skill.
   */
  /** Horizontal speed that arcs from the hands to the rim at the current depth. */
  private idealVh() {
    const dz = START.z - this.hoopZ;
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

  /** Sample a parabola from the start point for `n` steps — the visible geometry. */
  private sampleArc(v: Vec3, n: number): Vec3[] {
    const pts: Vec3[] = [];
    let x = START.x, y = START.y, z = START.z, vy = v.y;
    const dt = 0.06;
    for (let i = 0; i < n; i++) {
      pts.push({ x, y, z });
      x += v.x * dt;
      z += v.z * dt;
      y += vy * dt;
      vy -= GRAVITY * dt;
      if (y < 0.2 || z < this.hoopZ - 1.2) break;
    }
    return pts;
  }

  /** The perfect parabola into the current hoop (recomputed whenever it moves). */
  private computeGuide() {
    const vh = this.idealVh();
    const dz = START.z - this.hoopZ;
    const vx = (this.hoopX - START.x) / (dz / vh); //  lateral speed to land on centre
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
      if (this.ballState === 'flying' && (this.ball.y <= BALL_R || this.ball.z < this.hoopZ - 2)) {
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
      const d = Math.hypot(this.ball.x - this.hoopX, this.ball.z - this.hoopZ);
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
   * Place the hoop for the next shot. It moves every shot — lateral spread and
   * depth both widen as your make count climbs, so the run keeps tightening.
   */
  private placeHoop() {
    // The first shot of a run is a centred gimme so you find the feel; after
    // that the hoop ranges wider and deeper as your make count climbs.
    if (this.shotsTaken === 0) {
      this.hoopX = 0;
      this.hoopZ = -3.2;
    } else {
      const t = Math.min(1, this.makes / 14); //          difficulty ramp 0→1
      const spread = 0.8 + t * 2.4; //                    ±0.8 → ±3.2 lateral
      const back = 2.8 + Math.random() * (1.4 + t * 3.0); // 2.8 → up to ~7.2 deep
      this.hoopX = (Math.random() * 2 - 1) * spread;
      this.hoopZ = -back;
    }
    this.computeGuide();
  }

  /** Re-rack a held ball at the start spot and move the hoop. */
  private rack() {
    this.placeHoop();
    this.ball = { ...START };
    this.vel = { x: 0, y: 0, z: 0 };
    this.ballState = 'held';
  }
}

export const bball = new Basketball();

if (import.meta.env.DEV) (globalThis as Record<string, unknown>).bball = bball;
