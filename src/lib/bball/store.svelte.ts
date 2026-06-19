/**
 * store.svelte.ts — the brain of Ramp Hoops (the basketball cartridge).
 *
 * THE LOOP (pocket-format, one-thumb, addictive):
 *   A ball sits at the bottom. You FLICK it — the swipe's direction + speed
 *   become the launch velocity, and the ball flies a real PARABOLA under
 *   gravity. Sink it through the rim before the shot-clock runs out. Every make
 *   adds points, time, and combo; a clean swish pays a bonus. Miss and the combo
 *   breaks. Simple constraint, instant retry, one number to beat — built to pass
 *   around the office.
 *
 * Like the skate game, difficulty is ADAPTIVE: a live `skill` estimate grows
 * from how FAST you shoot (time-based) and your make STREAK (succession), and it
 * moves the hoop — sliding it, pushing it back, tightening the rim — so a hot
 * hand always gets a harder shot and you can never settle into one groove.
 *
 * Physics lives in canvas pixels so the renderer can read ball/hoop straight
 * out; gravity + speeds scale with the court HEIGHT so the feel is identical on
 * a phone in portrait or a laptop in landscape.
 */

import { fetchBoard, submitScore } from '../game/leaderboard';

export type Phase = 'ready' | 'playing' | 'over';

export interface Score {
  name: string;
  score: number;
}

export interface Ball {
  x: number; y: number; //  centre, px
  vx: number; vy: number; // velocity, px/s
  r: number; //             radius, px
  live: boolean; //         true while in flight (a shot is resolving)
}

export interface Hoop {
  x: number; y: number; //  rim centre, px
  rimR: number; //          rim half-width (the visual ellipse), px
  vx: number; //            horizontal drift, px/s (adaptive)
  range: number; //         how far it may drift from centre, px
}

const START_TIME = 30; //     seconds on the shot clock
const MAKE_TIME = 1.6; //     seconds added per make
const SWISH_BONUS = 1.4; //   time bonus for a dead-centre swish
const LB_KEY = 'rhoops.leaderboard.v1';
const NAME_KEY = 'rsk.name.v1'; // shared with skate so your name follows you
const LB_MAX = 10;

// ── adaptive difficulty ──────────────────────────────────────────────────
const SKILL_RISE = 0.28;
const SKILL_DROP = 0.16;

/** Recent ball positions for the motion trail (non-reactive ring buffer). */
const TRAIL_LEN = 14;
export const ballTrail: { x: number; y: number }[] = Array.from(
  { length: TRAIL_LEN },
  () => ({ x: 0, y: 0 })
);
let trailHead = 0;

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

  // court size (set by the renderer on mount + resize)
  W = 800;
  H = 1000;

  // physics bodies — mutated in place each frame; the canvas reads them direct
  ball: Ball = { x: 400, y: 900, vx: 0, vy: 0, r: 40, live: false };
  hoop: Hoop = { x: 400, y: 300, rimR: 60, vx: 0, range: 0 };

  // ── score economy ───────────────────────────────────────────────
  score = $state(0);
  combo = $state(0);
  best = $state(0);
  makes = $state(0);
  attempts = $state(0);
  timeLeft = $state(START_TIME);

  // ── adaptive difficulty ─────────────────────────────────────────
  skill = $state(0);

  // ── transient juice ─────────────────────────────────────────────
  flash = $state<{ text: string; pts: number; swish: boolean } | null>(null);
  private flashClearAt = 0;
  shake = $state(0);
  makeCam = 0; //  0..1 restrained "make-cam" punch impulse, decays fast (read by the renderer)

  // ── aim preview (while dragging) ────────────────────────────────
  aiming = $state(false);
  aim: { vx: number; vy: number } = { vx: 0, vy: 0 };

  // ── leaderboard + name entry ────────────────────────────────────
  board = $state<Score[]>(loadBoard());
  nameEntry = $state('');
  pendingScore = $state(0);

  private clock = 0; //         wall-clock seconds (drives juice + reset timing)
  private shotReadyAt = 0; //   clock instant the current ball became shootable
  private resetAt = 0; //       clock instant to respawn the ball after a shot
  private scoredThisShot = false;
  private prevY = 0;

  constructor() {
    void this.refresh();
  }

  async refresh() {
    const remote = await fetchBoard('hoops');
    if (remote) {
      this.board = remote.slice(0, LB_MAX);
      saveBoard(this.board);
    }
  }

  get multiplier() {
    return Math.max(1, this.combo);
  }
  /** Difficulty rung 1–5 from the learned skill — shown on the HUD. */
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

  /** Lay out the court for the current canvas size, then place the ball + hoop. */
  resize(w: number, h: number) {
    this.W = w;
    this.H = h;
    this.ball.r = Math.max(16, Math.min(w * 0.07, h * 0.05));
    this.hoop.rimR = this.ball.r * 1.7;
    this.hoop.range = w * 0.34;
    if (!this.ball.live) this.placeBall();
    if (this.phase !== 'playing') this.centreHoop();
  }

  private placeBall() {
    this.ball.x = this.W * 0.5;
    this.ball.y = this.H - this.ball.r - this.H * 0.06;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.live = false;
    this.scoredThisShot = false;
    this.shotReadyAt = this.clock;
    for (const p of ballTrail) { p.x = this.ball.x; p.y = this.ball.y; }
  }

  private centreHoop() {
    this.hoop.x = this.W * 0.5;
    this.hoop.y = this.H * 0.28;
    this.hoop.vx = 0;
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
    this.centreHoop();
    this.placeBall();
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

  /**
   * Clamp a raw launch vector to a physically-fair speed band so a make is
   * always reachable and a wild fling can't break the arc. Shared by the aim
   * preview and the actual shot, so what you see is exactly what you get.
   */
  clampLaunch(vx: number, vy: number): { vx: number; vy: number } {
    const speed0 = Math.hypot(vx, vy);
    if (speed0 < 1e-3) return { vx: 0, vy: 0 };
    const minS = this.H * 0.95;
    const maxS = this.H * 2.3;
    const speed = Math.max(minS, Math.min(maxS, speed0));
    const ang = Math.atan2(vy, vx);
    return { vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed };
  }

  /** Live aim preview as you drag (provisional launch velocity, raw px/s). */
  setAim(vx: number, vy: number) {
    this.aiming = true;
    const c = this.clampLaunch(vx, vy);
    this.aim.vx = c.vx;
    this.aim.vy = c.vy;
  }
  clearAim() {
    this.aiming = false;
  }

  /**
   * Launch a shot. `vx,vy` are the raw slingshot vector in px/s (drag from the
   * ball; up is negative y). Only a real upward pull fires.
   */
  shoot(vx: number, vy: number) {
    if (this.phase === 'ready') { this.start(); return; }
    if (this.phase !== 'playing' || this.ball.live) return;
    if (vy > -this.H * 0.25) return; //          must be a real upward pull

    const c = this.clampLaunch(vx, vy);
    this.ball.vx = c.vx;
    this.ball.vy = c.vy;
    this.ball.live = true;
    this.scoredThisShot = false;
    this.prevY = this.ball.y;
    this.attempts += 1;
    this.clearAim();
  }

  /** Gravity in px/s² (height-scaled so the arc feels the same on any screen). */
  get g() {
    return this.gravity;
  }

  private get gravity() {
    return this.H * 2.4;
  }

  /** Per-frame physics + difficulty + clock. dt is real seconds. */
  update(dt: number) {
    dt = Math.min(dt, 1 / 30);
    this.clock += dt;
    this.shake = Math.max(0, this.shake - dt * 3);
    this.makeCam = Math.max(0, this.makeCam - dt * 2); // ~0.5s punch, then settle

    if (this.flash && this.clock >= this.flashClearAt) this.flash = null;

    // Drift the hoop (adaptive): the better you shoot, the more it moves.
    if (this.phase === 'playing') {
      const drift = this.skill * this.H * 0.9; // px/s at full skill
      if (drift > 1) {
        if (this.hoop.vx === 0) this.hoop.vx = drift;
        this.hoop.x += this.hoop.vx * dt;
        const minX = this.W * 0.5 - this.hoop.range;
        const maxX = this.W * 0.5 + this.hoop.range;
        if (this.hoop.x < minX) { this.hoop.x = minX; this.hoop.vx = Math.abs(drift); }
        if (this.hoop.x > maxX) { this.hoop.x = maxX; this.hoop.vx = -Math.abs(drift); }
        // keep speed in sync with skill as it climbs
        this.hoop.vx = Math.sign(this.hoop.vx) * drift;
      } else {
        this.hoop.vx = 0;
      }

      // Shot clock.
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.endRun();
        return;
      }
    }

    // Pending respawn after a resolved shot.
    if (!this.ball.live && this.resetAt && this.clock >= this.resetAt) {
      this.resetAt = 0;
      this.placeBall();
    }

    if (!this.ball.live) return;

    // Integrate the parabola.
    this.prevY = this.ball.y;
    this.ball.vy += this.gravity * dt;
    this.ball.x += this.ball.vx * dt;
    this.ball.y += this.ball.vy * dt;

    // Trail.
    trailHead = (trailHead + 1) % TRAIL_LEN;
    ballTrail[trailHead].x = this.ball.x;
    ballTrail[trailHead].y = this.ball.y;

    // Rim test: only on the descending crossing of the rim line.
    const rimY = this.hoop.y;
    if (!this.scoredThisShot && this.ball.vy > 0 && this.prevY <= rimY && this.ball.y >= rimY) {
      const dx = Math.abs(this.ball.x - this.hoop.x);
      const makeR = this.hoop.rimR * 0.78;
      const clankR = this.hoop.rimR * 1.15;
      if (dx <= makeR) {
        const swish = dx <= this.hoop.rimR * 0.32;
        this.make(swish);
      } else if (dx <= clankR) {
        // Clank off the rim — bounce out, no score.
        this.ball.vy *= -0.42;
        this.ball.vx = (this.ball.x < this.hoop.x ? -1 : 1) * Math.abs(this.ball.vx) * 0.5 + (this.ball.x < this.hoop.x ? -120 : 120);
        this.shake = Math.min(1, this.shake + 0.3);
      }
    }

    // Walls — let the ball bank off the side edges (keeps it lively, on-screen).
    if (this.ball.x < this.ball.r) { this.ball.x = this.ball.r; this.ball.vx = Math.abs(this.ball.vx) * 0.6; }
    if (this.ball.x > this.W - this.ball.r) { this.ball.x = this.W - this.ball.r; this.ball.vx = -Math.abs(this.ball.vx) * 0.6; }

    // Out of play (fell past the floor) → resolve the shot.
    if (this.ball.y > this.H + this.ball.r * 2) {
      if (!this.scoredThisShot) this.miss();
      this.ball.live = false;
      this.resetAt = this.clock + 0.18;
    }
  }

  private make(swish: boolean) {
    this.scoredThisShot = true;
    this.makes += 1;
    this.combo += 1;

    // Learn: fast shots + a long streak push skill up.
    const reactBonus = Math.max(0, 1 - (this.clock - this.shotReadyAt) / 2.2); // <2.2s = snappy
    const sample = Math.min(1, reactBonus * 0.6 + (Math.min(this.combo, 10) / 10) * 0.4);
    this.skill += (sample - this.skill) * SKILL_RISE;

    const base = swish ? 3 : 2;
    const gained = base * this.multiplier;
    this.score += gained;
    this.best = Math.max(this.best, this.score);
    this.timeLeft = Math.min(START_TIME, this.timeLeft + (swish ? MAKE_TIME + SWISH_BONUS : MAKE_TIME));
    this.flash = { text: swish ? 'swish!' : 'bucket', pts: gained, swish };
    this.flashClearAt = this.clock + 1.1;
    this.shake = Math.min(1, this.shake + (swish ? 0.5 : 0.32));
    this.makeCam = 1; // fire the restrained make-cam punch

  }

  private miss() {
    this.combo = 0;
    this.skill = Math.max(0, this.skill - SKILL_DROP);
  }

  private endRun() {
    this.phase = 'over';
    this.pendingScore = this.score;
    this.nameEntry = lastName();
    this.ball.live = false;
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
  }

  orderedTrail(): { x: number; y: number }[] {
    const out: { x: number; y: number }[] = [];
    for (let i = 1; i <= TRAIL_LEN; i++) out.push(ballTrail[(trailHead + i) % TRAIL_LEN]);
    return out;
  }
}

export const hoops = new HoopsState();

if (import.meta.env.DEV) (globalThis as Record<string, unknown>).hoops = hoops;
