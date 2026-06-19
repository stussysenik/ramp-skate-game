/**
 * store.svelte.ts — the single reactive brain of the game (Svelte 5 runes).
 *
 * THE LOOP (this is the addictive part):
 *   The skater auto-rides a pendulum across the half-pipe — you never steer it.
 *   As it rises toward each lip, a TRICK WINDOW opens: a target trick name
 *   rides the ghost-trail and you race to *type* it before the skater drops
 *   back down. The instant a window opens, time eases into SLOW-MO — one clean,
 *   legible beat that gives you room to read and commit, win or lose. Land it →
 *   score + combo climb, a brief freeze-frame "hit-stop" punches, the camera
 *   kicks. Miss it → you bail and lose a life. Three bails ends the run and your
 *   score goes on the board.
 *
 * Time is modelled with a `timeScale`: real frame time (`realClock`) always
 * advances, but the *simulation* advances by `realClock * timeScale`. Slowing
 * timeScale therefore stretches everything — the swing, the spinning trick, and
 * crucially the trick-window countdown — so slow-mo literally buys you reading
 * time. The slow-mo is kept clean: just time-dilation plus a whisper of camera
 * FOV breathing (see Scene.svelte). `slowmo`/`shake` are read by the scene for
 * that gentle lens breath and the landing camera kick — no lens glitch FX.
 *
 * Both the 3D scene and the HTML HUD read this same singleton, so they can
 * never drift out of sync.
 */

import * as THREE from 'three';
import { surfacePoint, WIDTH } from './halfpipe';
import { HERO_TRICKS, type Trick } from './tricks';
import { fetchBoard, submitScore } from './leaderboard';
import { sfx } from '../audio/sfx.svelte';

const POP_HEIGHT = 5.4; //    apex pop height on a landed trick
const BASE_SPEED = 1.0; //    pendulum angular speed (rad/s); ramps with combo + skill
const OPEN_AT = 0.46; //      base |phase| at which the trick window opens (jittered)
const TRAIL_LEN = 72; //      points retained in the ghost trail

// ── adaptive difficulty (the game learns you) ────────────────────────────
// A live `skill` estimate (0 green → 1 dialled-in) is grown from how *fast* you
// land (time-based: how much of the window was left) and how long your streak
// runs (succession: combo), and cut hard on a miss. It then drives the pace,
// how tight the window hangs, and how high the trick tier climbs — so the
// challenge tracks YOU, not a fixed script. Timing is also jittered each window
// so the exact beat is never predictable.
const SKILL_RISE = 0.26; //   how fast skill eases toward a good land sample
const SKILL_DROP = 0.2; //    how much a miss knocks skill back
const WINDOW_BASE = 2.4; //   sim-seconds of hang at zero skill
const WINDOW_FLOOR = 1.05; // never tighten below this (longest names stay landable)
const WINDOW_TIGHTEN = 1.0; // max sim-seconds shaved off by full skill

const START_LIVES = 3; //     bails you get before the run ends
const SLOWMO_WINDOW = 0.66; // timeScale while a window is open (a gentle hang)
const SLOWMO_TYPING = 0.52; // a touch deeper once you commit a keystroke — read room, not a trip
const HITSTOP = 0.09; //       seconds of near-freeze on a landed trick
const LB_KEY = 'rsk.leaderboard.v1';
const NAME_KEY = 'rsk.name.v1';
const LB_MAX = 10;

export interface SkaterPose {
  x: number; y: number; z: number;
  slope: number; facing: number;
  roll: number; yaw: number; shuv: number;
  squash: number; //  vertical squash/stretch for physics juice
  airing: boolean;
}

export interface Score {
  name: string;
  score: number;
}

export type Phase = 'ready' | 'playing' | 'over';

/** Non-reactive ring buffer of recent board positions for the neon trail. */
export const trailPoints: THREE.Vector3[] = Array.from(
  { length: TRAIL_LEN },
  () => new THREE.Vector3(0, 0, 0)
);
let trailHead = 0;

// ── leaderboard persistence (localStorage, top-10) ───────────────────────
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
    /* private mode / quota — non-fatal, board stays in-memory */
  }
}
function lastName(): string {
  if (typeof localStorage === 'undefined') return '';
  return localStorage.getItem(NAME_KEY) ?? '';
}

class GameState {
  // ── phase + clock + motion ──────────────────────────────────────
  phase = $state<Phase>('ready');
  clock = $state(0); //     simulation time (scaled by timeScale)
  realClock = 0; //         wall-clock time (never scaled); drives slow-mo easing
  pose: SkaterPose = $state({
    x: 0, y: 0, z: 0, slope: 0, facing: 1,
    roll: 0, yaw: 0, shuv: 0, squash: 1, airing: false,
  });

  // ── time dilation + camera shake (read by the scene + postprocessing) ──
  timeScale = $state(1); //  1 = real time, → 0.32 in bullet-time
  shake = $state(0); //      0..1 decaying screen-shake impulse
  private hitStopUntil = 0; // realClock instant the landing freeze-frame ends

  // ── active trick animation (the visible pop) ────────────────────
  activeTrick = $state<Trick | null>(null);
  private trickStart = 0;
  private squashPulse = 0; // decays after a landing for the impact squash

  // ── trick window (the timed challenge) ──────────────────────────
  windowOpen = $state(false);
  target = $state<Trick | null>(null);
  matchLen = $state(0); //  how many chars of the target you've typed correctly
  private armed = true; //  one window per approach to a lip
  private openThresh = OPEN_AT; // jittered per approach so the beat isn't predictable
  private landedThisWindow = false;
  private windowOpenedAt = 0;
  private windowDur = 1; // sim-seconds the current window stays open
  inputStatus = $state<'idle' | 'typing' | 'miss'>('idle');
  private missClearAt = 0;

  // ── adaptive difficulty (learns the player) ─────────────────────
  skill = $state(0); //     0 green → 1 dialled-in; eased from reaction + streak

  // ── score economy ───────────────────────────────────────────────
  score = $state(0);
  combo = $state(0);
  best = $state(0);
  landed = $state(0);
  missed = $state(0);
  lives = $state(START_LIVES);
  private prevLevel = 1; //     last seen difficulty rung (to chime on a rise)

  // ── leaderboard + name entry (the run-over screen) ──────────────
  board = $state<Score[]>(loadBoard());
  nameEntry = $state('');
  pendingScore = $state(0);

  // ── transient banners ───────────────────────────────────────────
  flash = $state<{ trick: Trick; gained: number; mult: number } | null>(null);
  bail = $state(false);
  private flashClearAt = 0;
  private bailClearAt = 0;

  constructor() {
    // Pull the global board on load (a no-op in dev / before Redis is provisioned).
    void this.refresh();
  }

  /** Pull the global top-N from the server; silently keeps the local cache on failure. */
  async refresh() {
    const remote = await fetchBoard();
    if (remote) {
      this.board = remote.slice(0, LB_MAX);
      saveBoard(this.board); //  cache the global snapshot so offline still shows it
    }
  }

  /** Combo multiplier currently applied (never below 1). */
  get multiplier() {
    return Math.max(1, this.combo);
  }
  /** Live pendulum speed — escalates with the combo AND the learned skill. */
  private get speed() {
    return BASE_SPEED + Math.min(this.combo, 12) * 0.018 + this.skill * 0.5;
  }
  /** Difficulty rung 1–5 derived from the learned skill — surfaced on the HUD. */
  get level() {
    return 1 + Math.min(4, Math.floor(this.skill * 5));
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
  /** 0 (real time) → 1 (deepest slow-mo). Drives the gentle camera FOV breath. */
  get slowmo() {
    return Math.max(0, Math.min(1, (1 - this.timeScale) / (1 - SLOWMO_TYPING)));
  }
  /** Does the current run's score earn a spot on the board? */
  get madeBoard() {
    return (
      this.board.length < LB_MAX || this.pendingScore > (this.board[this.board.length - 1]?.score ?? 0)
    );
  }

  // ── input router: one entry point, behaviour depends on the phase ──
  /** Every physical/soft keystroke flows through here (see App.svelte). */
  key(k: string) {
    if (this.phase === 'ready') {
      // Anything starts a run — six-year-old simple, no "click here first".
      if (k === 'Enter' || k === ' ' || k === 'Spacebar' || k.length === 1) this.start();
      return;
    }
    if (this.phase === 'playing') {
      this.type(k);
      return;
    }
    // phase === 'over' → typing edits your name for the board.
    if (k === 'Enter') {
      this.commit();
    } else if (k === 'Backspace') {
      this.nameEntry = this.nameEntry.slice(0, -1);
    } else if (k.length === 1 && /[a-z0-9 ]/i.test(k) && this.nameEntry.length < 12) {
      this.nameEntry += k;
    }
  }

  /** Begin a fresh run. Keeps the board + best; resets the run economy. */
  start() {
    this.phase = 'playing';
    this.score = 0;
    this.combo = 0;
    this.landed = 0;
    this.missed = 0;
    this.lives = START_LIVES;
    this.skill = 0; //         relearn each run: starts gentle, then ramps to you
    this.activeTrick = null;
    this.flash = null;
    this.bail = false;
    this.closeWindow();
    this.armed = true;
    this.openThresh = OPEN_AT;
    this.timeScale = 1;
    this.prevLevel = 1;
    sfx.play('start');
    sfx.startBeat();
  }

  // ── in-window typing ────────────────────────────────────────────
  private type(key: string) {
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
      this.missClearAt = this.realClock + 0.3;
    }
  }

  /**
   * Tap/click a chip — the touch + mouse path. It lands the trick ONLY if it's
   * the open window's target, on the same clock as typing: tap the lit chip
   * before the bar empties. A wrong tap is forgiving (just a shake), so touch
   * play is fair and satisfying instead of a free point. Every target is always
   * a chip (targets are drawn from the hero set), so this can always succeed.
   */
  tap(trick: Trick) {
    if (this.phase === 'ready') {
      this.start();
      return;
    }
    if (this.phase !== 'playing' || !this.windowOpen || !this.target) return;
    if (trick === this.target) {
      this.matchLen = this.target.name.length; // fill the ghost word for the land
      this.land(this.target);
    } else {
      this.inputStatus = 'miss'; // wrong chip — quick shake, no penalty
      this.missClearAt = this.realClock + 0.3;
    }
  }

  /**
   * Swipe-up gesture (touch): commit the open window's lit trick outright — the
   * no-keyboard, no-aiming path. Same window/clock as tapping or typing.
   */
  flick() {
    if (this.phase === 'ready') {
      this.start();
      return;
    }
    if (this.phase !== 'playing' || !this.windowOpen || !this.target) return;
    this.matchLen = this.target.name.length;
    this.land(this.target);
  }

  /** Resolve a landed trick: feed the skill model, hit-stop, camera kick, bank points. */
  private land(trick: Trick) {
    // Learn from this land: how much window was left (time-based) blended with
    // the running streak (succession). Fast, streaky lands raise skill, which
    // tightens the next windows and quickens the pace — so it adapts to you.
    const react = this.windowFrac; // 1 = instant read, 0 = last sliver
    const sample = Math.min(1, react * 0.78 + (Math.min(this.combo, 10) / 10) * 0.22);
    this.skill += (sample - this.skill) * SKILL_RISE;

    // A clean, fast land swishes; a last-sliver save still pops a bucket.
    sfx.play(react > 0.6 ? 'swish' : 'bucket');
    if (this.level > this.prevLevel) sfx.play('levelup');
    this.prevLevel = this.level;

    // On-beat reward: land right on the musical pulse and the trick pays double.
    const onBeat = sfx.onBeat();
    if (onBeat) sfx.play('onbeat');

    this.activeTrick = trick;
    this.trickStart = this.clock;
    this.combo += 1;
    const gained = trick.points * this.multiplier * (onBeat ? 2 : 1);
    this.score += gained;
    this.best = Math.max(this.best, this.score);
    this.landed += 1;
    this.flash = { trick, gained, mult: this.multiplier };
    this.flashClearAt = this.realClock + 1.5;
    this.landedThisWindow = true;
    this.squashPulse = 1;
    this.hitStopUntil = this.realClock + HITSTOP; // freeze-frame punch
    this.kick(0.5 + Math.min(this.combo, 10) * 0.03);
    this.closeWindow();
  }

  private openWindow(side: number) {
    this.windowOpen = true;
    this.matchLen = 0;
    this.landedThisWindow = false;
    this.target = this.pickTarget();
    this.windowOpenedAt = this.clock;
    // The hang is ADAPTIVE. Start from a fair base, then shave time off as the
    // learned skill rises (WINDOW_TIGHTEN) — but never below WINDOW_FLOOR, so
    // the longest names stay landable. Longer names earn a little back. Finally
    // a ±12% jitter means the exact beat is never predictable run-to-run.
    const nameLen = this.target?.name.length ?? 8;
    const lenBonus = Math.max(0, nameLen - 9) * 0.18;
    const hang = Math.max(WINDOW_FLOOR, WINDOW_BASE - this.skill * WINDOW_TIGHTEN + lenBonus);
    const jitter = 0.88 + Math.random() * 0.24; // 0.88 → 1.12
    this.windowDur = (hang * jitter) / this.speed;
    void side;
  }

  private closeWindow() {
    this.windowOpen = false;
    this.matchLen = 0;
    this.inputStatus = 'idle';
  }

  /**
   * Choose the next target — always from the HERO set, so every prompt is a
   * chip you can tap/click as well as type. The tier ceiling climbs with both
   * the combo and the learned skill, so dialled-in players get fed the spicy
   * tricks sooner. Never repeats the last target (keeps it unpredictable).
   */
  private pickTarget(): Trick {
    const maxTier = Math.min(3, 1 + Math.floor(this.combo / 4) + Math.round(this.skill * 1.4));
    let pool = HERO_TRICKS.filter((t) => t.tier <= maxTier && t !== this.target);
    // Once you're dialled in, drop the freebie tier-1 tricks from the mix.
    if (this.skill > 0.55) {
      const spicy = pool.filter((t) => t.tier >= 2);
      if (spicy.length) pool = spicy;
    }
    return pool[Math.floor(Math.random() * pool.length)] ?? HERO_TRICKS[0];
  }

  /** Nudge the decaying screen-shake impulse (clamped to 1). */
  private kick(amount: number) {
    this.shake = Math.min(1, this.shake + amount);
  }

  // ── per-frame update, called from the scene's render loop ────────
  update(delta: number) {
    const rdt = Math.min(delta, 1 / 20); // clamp huge frames (tab refocus)
    this.realClock += rdt;

    // Ease the global time-scale toward its target. Snap *into* slow-mo /
    // freeze fast (punchy), drift *out* of it slower (cinematic release).
    let target = 1;
    if (this.phase === 'playing' && this.windowOpen) {
      target = this.matchLen > 0 ? SLOWMO_TYPING : SLOWMO_WINDOW;
    }
    if (this.realClock < this.hitStopUntil) target = 0.02; // landing freeze-frame
    const lambda = target < this.timeScale ? 24 : 7;
    this.timeScale += (target - this.timeScale) * (1 - Math.exp(-lambda * rdt));

    // Screen-shake impulse decays in real time so it reads through slow-mo.
    this.shake = Math.max(0, this.shake - rdt * 3.0);

    const dt = rdt * this.timeScale; // simulation time step (dilated)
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
    // Re-arm at the bottom of the swing, and roll a fresh jittered open-point
    // so the window never pops at exactly the same spot twice.
    if (absP < 0.25 && !this.armed) {
      this.armed = true;
      this.openThresh = OPEN_AT + (Math.random() - 0.5) * 0.12;
    }
    if (this.phase === 'playing' && this.armed && !this.windowOpen && outward && absP > this.openThresh) {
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

    // Clear transient states (timed in real seconds).
    if (this.inputStatus === 'miss' && this.realClock >= this.missClearAt) this.inputStatus = 'typing';
    if (this.flash && this.realClock >= this.flashClearAt) this.flash = null;
    if (this.bail && this.realClock >= this.bailClearAt) this.bail = false;
  }

  /** A blown window: break the combo, bail, lose a life, maybe end the run. */
  private miss() {
    this.skill = Math.max(0, this.skill - SKILL_DROP); // ease the difficulty back down
    this.combo = 0;
    this.bail = true;
    this.bailClearAt = this.realClock + 1.0;
    this.missed += 1;
    this.kick(0.85);
    sfx.play('miss');
    this.lives -= 1;
    if (this.lives <= 0) this.endRun();
  }

  /** Out of lives: freeze the economy and open the name-entry / board screen. */
  private endRun() {
    this.phase = 'over';
    this.pendingScore = this.score;
    this.nameEntry = lastName();
    this.activeTrick = null;
    this.closeWindow();
    sfx.stopBeat();
    sfx.play('over');
    void this.refresh(); //  show the live global board on the run-over screen
  }

  /** Commit the run's score to the global board (optimistic locally), then return to start. */
  commit() {
    const name = (this.nameEntry.trim() || 'anon').slice(0, 12);
    // Optimistic local insert so the board reflects the run instantly — online or off.
    this.board = [...this.board, { name, score: this.pendingScore }]
      .sort((a, b) => b.score - a.score)
      .slice(0, LB_MAX);
    saveBoard(this.board);
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(NAME_KEY, name);
      } catch {
        /* non-fatal */
      }
    }
    // Push to the shared board; when the server answers, adopt the authoritative top-N.
    void submitScore(name, this.pendingScore).then((remote) => {
      if (remote) {
        this.board = remote.slice(0, LB_MAX);
        saveBoard(this.board);
      }
    });
    this.phase = 'ready';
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
