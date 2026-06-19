/**
 * store.svelte.ts — the brain of Ramp Hoops (the basketball cartridge), now in
 * REAL 3D world space so the ball, court and rim live in the same 2.5D arena as
 * skate (not a flat canvas).
 *
 * THE LOOP (messenger-instant-game feel, one thumb, addictive):
 *   A ball sits in your hands near the camera. You FLICK it up — a harder flick
 *   throws deeper, the angle steers left/right — and it flies a real PARABOLA
 *   under gravity into the hoop. The forward power is SOLVED from the hoop's
 *   distance, so every rack is reachable; a clean swish banks a bonus and the
 *   combo climbs. Sink as many as you can before the shot clock runs out.
 *
 * THE RAMP PITCH, made playable:
 *   · "the platform gets smarter the more data it has" → adaptive `skill`: the
 *     more (and faster) you make, the more the hoop racks back + slides, so the
 *     game keeps learning you and tightening. `level` surfaces that on the HUD.
 *   · "save time"  → the shot clock; every make buys seconds back.
 *   · "save money" → the combo multiplier; a hot streak compounds your score.
 *
 * Physics is honest projectile motion (units = arena metres) so a make feels
 * earned, not scripted. The flick is the SAME input language as skate, so the
 * suite controls consistently. The 3D scene + the HTML HUD both read this one
 * store; the HUD contract (score/combo/level/timeLeft/flash/board) is unchanged
 * from the 2D pass, so the view kept working through the swap.
 */

import { fetchBoard, submitScore } from '../game/leaderboard';
import { sfx } from '../audio/sfx.svelte';

export type Phase = 'ready' | 'playing' | 'over';
export type BallState = 'held' | 'flying' | 'settling';

export interface Score {
  name: string;
  score: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

// ── arena geometry (metres) ───────────────────────────────────────────────
export const GRAVITY = 24; //         world gravity (m/s²)
export const BALL_R = 0.42; //        ball radius
export const RIM_Y = 5.2; //          rim height
export const RIM_R = 1.3; //          rim inner radius (forgiving, skill still reads)
export const START: Vec3 = { x: 0, y: 1.5, z: 9 }; // where the ball is held, near the camera

const THETA = (58 * Math.PI) / 180; // launch angle — a clean, high-arc jumper
const TAN = Math.tan(THETA);
const RISE = RIM_Y - START.y; //      vertical climb from hands to rim
const IDEAL_PX = 200; //              upward flick (px) that lands a perfect-power shot

// ── run economy ───────────────────────────────────────────────────────────
const START_TIME = 30; //     seconds on the shot clock
const MAKE_TIME = 1.6; //     seconds bought back per make ("save time")
const SWISH_BONUS = 1.4; //   extra time for a dead-centre swish
const CLUTCH_TIME = 6; //     seconds to take your one buzzer-beater
const REVIVE_TIME = 12; //    seconds the board gives back if you sink it
const LB_KEY = 'rhoops.leaderboard.v1';
const NAME_KEY = 'rsk.name.v1'; // shared with skate so your name follows you
const LB_MAX = 10;

// ── adaptive difficulty ("Ramp gets smarter with more data") ──────────────
const SKILL_RISE = 0.28;
const SKILL_DROP = 0.16;

function loadBoard(): Score[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = JSON.parse(localStorage.getItem(LB_KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((e): e is Score => typeof e?.name === 'string' && typeof e?.score === 'number')
      .sort((a, b) => b.score - a.score)
      .slice(0, LB_MAX);
  } catch {
    return [];
  }
}
function saveBoard(board: Score[]) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(LB_KEY, JSON.stringify(board));
  } catch {
    /* non-fatal */
  }
}
function lastName(): string {
  if (typeof localStorage === 'undefined') return '';
  return localStorage.getItem(NAME_KEY) ?? '';
}

class HoopsState {
  phase = $state<Phase>('ready');

  // ── 3D bodies (read straight by the scene each frame) ───────────
  ball = $state<Vec3>({ ...START });
  vel: Vec3 = { x: 0, y: 0, z: 0 };
  ballState = $state<BallState>('held');

  /** Rim centre. z is negative = ahead, into the screen. y is fixed at RIM_Y. */
  hoopX = $state(0);
  hoopZ = $state(-3);
  private hoopBaseX = 0; //     centre the live drift oscillates around
  private driftPhase = 0; //    advances while playing → the messenger slide

  // ── score economy ───────────────────────────────────────────────
  score = $state(0);
  combo = $state(0);
  best = $state(0);
  makes = $state(0);
  attempts = $state(0);
  timeLeft = $state(START_TIME);

  // ── last-shot clutch (the addictive comeback) ───────────────────
  // When the clock hits zero you get ONE final flick; sink it and you're back
  // in the game with time on the board. Buzzer-beater tension, instant retry.
  clutch = $state(false);
  clutchLeft = $state(0);

  // ── adaptive difficulty ─────────────────────────────────────────
  skill = $state(0);

  // ── transient juice ─────────────────────────────────────────────
  flash = $state<{ text: string; pts: number; swish: boolean } | null>(null);
  private flashClearAt = 0;
  shake = $state(0); //   decaying impulse for the camera kick on a make/clank
  makeCam = 0; //         0..1 restrained make-cam punch, decays fast (read by the scene)

  // ── swing preview (your OWN flick's arc, while you drag) ────────
  aiming = $state(false);
  preview = $state<Vec3[]>([]); // live arc for your current drag — no aim computer

  // ── leaderboard + name entry ────────────────────────────────────
  board = $state<Score[]>(loadBoard());
  nameEntry = $state('');
  pendingScore = $state(0);

  realClock = 0; //             wall-clock seconds (drives juice + the drift)
  private rerackAt = 0; //      clock instant to re-rack a settled ball
  private touchedRim = false;
  private prevLevel = 1; //     last seen difficulty rung (to chime on a rise)

  constructor() {
    this.rack();
    void this.refresh();
  }

  async refresh() {
    const remote = await fetchBoard('hoops');
    if (remote) {
      this.board = remote.slice(0, LB_MAX);
      saveBoard(this.board);
    }
  }

  // ── HUD-facing derived state (contract unchanged from the 2D pass) ─
  get multiplier() {
    return Math.max(1, this.combo);
  }
  /** Difficulty rung 1–5 from the learned skill — the "platform is learning you" read. */
  get level() {
    return 1 + Math.min(4, Math.floor(this.skill * 5));
  }
  get madeBoard() {
    return (
      this.board.length < LB_MAX || this.pendingScore > (this.board[this.board.length - 1]?.score ?? 0)
    );
  }
  /** Fraction of the shot clock remaining (1 → full, 0 → empty). */
  get timeFrac() {
    return Math.max(0, Math.min(1, this.timeLeft / START_TIME));
  }

  start() {
    this.phase = 'playing';
    this.score = 0;
    this.combo = 0;
    this.makes = 0;
    this.attempts = 0;
    this.skill = 0;
    this.timeLeft = START_TIME;
    this.flash = null;
    this.shake = 0;
    this.makeCam = 0;
    this.driftPhase = 0;
    this.prevLevel = 1;
    this.clutch = false;
    this.clutchLeft = 0;
    this.rack();
    sfx.play('start');
    sfx.startBeat();
  }

  /** Physical keyboard fallback (laptops): Enter starts / commits, types a name. */
  key(k: string) {
    if (this.phase === 'ready') {
      if (k === 'Enter' || k === ' ' || k.length === 1) this.start();
      return;
    }
    if (this.phase === 'over') {
      if (k === 'Enter') this.commit();
      else if (k === 'Backspace') this.nameEntry = this.nameEntry.slice(0, -1);
      else if (k.length === 1 && /[a-z0-9 ]/i.test(k) && this.nameEntry.length < 12) this.nameEntry += k;
    }
  }

  // ── the shot, solved so every rack is reachable ─────────────────
  /** Horizontal speed that arcs from the hands to the rim at the current depth. */
  private idealVh() {
    const dz = START.z - this.hoopZ;
    return Math.sqrt((GRAVITY * dz * dz) / (2 * (dz * TAN - RISE)));
  }

  /**
   * Turn a flick into a launch velocity — the swipe IS the shot. The vertical
   * reach of your flick sets the POWER (how far the parabola throws toward the
   * ramp) and the sideways lean STEERS it; there's no aim computer, just your
   * swing. Power has real bite so a plausible-good flick scores and a weak or
   * wild one sails short/long — you lose 100% of the shots you don't make — but
   * it stays anchored near the makeable speed so the run never feels unfair.
   */
  private launchVel(dx: number, dy: number): Vec3 | null {
    const up = Math.max(0, -dy);
    if (up < 16) return null; //  a tap or downward swipe isn't a shot
    const ratio = up / IDEAL_PX; // 1.0 = the textbook flick toward the rack
    const power = Math.min(1.3, Math.max(0.74, 1 + (ratio - 1) * 0.7)); // bite, not precision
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

  // ── aim lifecycle (pointer down → move → up, from the cartridge) ─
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

  /** Launch the held ball. dx,dy are the swipe delta (px); up is negative dy. */
  shoot(dx: number, dy: number) {
    if (this.phase === 'ready') { this.start(); return; }
    if (this.phase !== 'playing' || this.ballState !== 'held') return;
    const v = this.launchVel(dx, dy);
    if (!v) return;
    this.vel = v;
    this.ballState = 'flying';
    this.touchedRim = false;
    this.attempts += 1;
    sfx.play('flick');
  }

  // ── per-frame physics + difficulty + clock ──────────────────────
  update(dt: number) {
    dt = Math.min(dt, 1 / 30);
    this.realClock += dt;
    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.makeCam = Math.max(0, this.makeCam - dt * 2); // ~0.5s punch, then settle
    if (this.flash && this.realClock >= this.flashClearAt) this.flash = null;

    if (this.phase === 'playing') {
      // Live hoop drift — the messenger "lead the moving rim". Amplitude + speed
      // scale with the learned skill, so a hot hand gets a sliding target.
      const amp = this.skill * (RIM_R * 2.6);
      const spd = 0.7 + this.skill * 1.7;
      this.driftPhase += dt * spd;
      this.hoopX = this.hoopBaseX + Math.sin(this.driftPhase) * amp;

      // The platform "learned you" and tightened a rung — chime it (the pitch,
      // made audible: Ramp gets smarter the more data your run gives it).
      if (this.level > this.prevLevel) sfx.play('levelup');
      this.prevLevel = this.level;

      if (this.clutch) {
        // Buzzer-beater: one last flick to survive. Resolving the shot decides
        // it (see resolveMake/resolveMiss); if you stall, the clutch expires.
        this.clutchLeft -= dt;
        if (this.clutchLeft <= 0 && this.ballState === 'held') {
          this.endRun();
          return;
        }
      } else {
        // Shot clock ("save time": makes buy it back).
        this.timeLeft -= dt;
        if (this.timeLeft <= 0) {
          this.timeLeft = 0;
          this.clutch = true; //  enter the last shot instead of ending
          this.clutchLeft = CLUTCH_TIME;
          this.flash = { text: 'last shot', pts: 0, swish: true };
          this.flashClearAt = this.realClock + 1.4;
          sfx.play('levelup'); // tension sting
        }
      }
    }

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
      // Elliptical catch: HONEST in x (lateral aim is the skill) but FORGIVING
      // in z (power is hard to gauge by feel, and the live preview already shows
      // over/undershoot) — so a well-aimed flick with roughly-right power drops.
      const ex = (this.ball.x - this.hoopX) / RIM_R;
      const ez = (this.ball.z - this.hoopZ) / (RIM_R * 2.4);
      const norm = Math.hypot(ex, ez); // 0 = dead centre, 1 = on the rim
      if (norm <= 1) {
        this.resolveMake(norm);
      } else if (norm <= 1.6) {
        this.touchedRim = true; //  clipped iron — still live, but no swish
        this.shake = Math.min(1, this.shake + 0.18);
        sfx.play('clank');
      }
    }
  }

  private resolveMake(norm: number) {
    const swish = !this.touchedRim && norm < 0.5;
    this.makes += 1;
    this.combo += 1;

    // Learn the player: a fast shot + a long streak push skill up — the game
    // gets smarter the more data your run gives it.
    const sample = Math.min(1, 0.45 + (Math.min(this.combo, 10) / 10) * 0.55);
    this.skill += (sample - this.skill) * SKILL_RISE;

    // On-beat reward: sink it right on the musical pulse and the bucket pays
    // double — the rhythm turns the loop hypnotic (the beat-bonus excitement).
    const onBeat = sfx.onBeat();
    const base = swish ? 3 : 2;
    const gained = base * this.multiplier * (onBeat ? 2 : 1);
    this.score += gained;
    this.best = Math.max(this.best, this.score);

    if (this.clutch) {
      // CLUTCH: you sank the buzzer-beater — back in the game with time on the
      // board. The comeback that makes "one more run" irresistible.
      this.clutch = false;
      this.timeLeft = REVIVE_TIME;
      this.flash = { text: 'clutch! back in', pts: gained, swish: true };
      sfx.play('levelup');
    } else {
      this.timeLeft = Math.min(START_TIME, this.timeLeft + (swish ? MAKE_TIME + SWISH_BONUS : MAKE_TIME));
      this.flash = { text: onBeat ? 'on beat!' : swish ? 'swish!' : 'bucket', pts: gained, swish: swish || onBeat };
    }
    this.flashClearAt = this.realClock + 1.1;
    this.shake = Math.min(1, this.shake + (swish ? 0.5 : 0.32));
    this.makeCam = 1;
    sfx.play(swish ? 'swish' : 'bucket');
    if (onBeat) sfx.play('onbeat');

    // drop straight through the net for a clean visual, then re-rack FAST — the
    // next ball keeps coming so the run stays a mindless, get-lost-in-it rhythm.
    this.vel = { x: 0, y: -3, z: 0 };
    this.ballState = 'settling';
    this.rerackAt = this.realClock + 0.32;
  }

  private resolveMiss() {
    this.combo = 0;
    this.skill = Math.max(0, this.skill - SKILL_DROP);
    sfx.play('miss');
    if (this.clutch) {
      // missed the buzzer-beater — run's over.
      this.ballState = 'settling';
      this.endRun();
      return;
    }
    this.flash = { text: 'miss', pts: 0, swish: false };
    this.flashClearAt = this.realClock + 0.7;
    // Keep it coming: a quick reload so a miss never stalls the flow.
    this.ballState = 'settling';
    this.rerackAt = this.realClock + 0.28;
  }

  /**
   * Place the hoop for the next shot. Depth grows with the learned skill (so the
   * rack keeps backing up as you heat up); the live drift then slides it
   * laterally. The first rack of a run is a centred gimme so you find the feel.
   */
  private rack() {
    const t = Math.min(1, this.skill); //          difficulty ramp 0→1
    const firstShot = this.phase === 'playing' && this.attempts === 0;
    this.hoopZ = firstShot ? -3.0 : -(3.0 + t * 4.0); // -3 → ~-7 deep
    this.hoopBaseX = 0; //  drift oscillates around centre; depth is the rack
    this.hoopX = 0;
    this.ball = { ...START };
    this.vel = { x: 0, y: 0, z: 0 };
    this.ballState = 'held';
    this.touchedRim = false;
  }

  private endRun() {
    this.phase = 'over';
    this.clutch = false;
    this.pendingScore = this.score;
    this.nameEntry = lastName();
    this.ballState = 'settling';
    sfx.stopBeat();
    sfx.play('over');
    void this.refresh();
  }

  commit() {
    const name = (this.nameEntry.trim() || 'anon').slice(0, 12);
    this.board = [...this.board, { name, score: this.pendingScore }]
      .sort((a, b) => b.score - a.score)
      .slice(0, LB_MAX);
    saveBoard(this.board);
    if (typeof localStorage !== 'undefined') {
      try { localStorage.setItem(NAME_KEY, name); } catch { /* non-fatal */ }
    }
    void submitScore(name, this.pendingScore, 'hoops').then((remote) => {
      if (remote) {
        this.board = remote.slice(0, LB_MAX);
        saveBoard(this.board);
      }
    });
    this.phase = 'ready';
    this.rack();
  }
}

export const hoops = new HoopsState();

if (import.meta.env.DEV) (globalThis as Record<string, unknown>).hoops = hoops;
