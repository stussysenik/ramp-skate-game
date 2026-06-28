/**
 * run.svelte.ts — the shared spine for every Ramp Olympics event *except* skate.
 *
 * Skate shipped first and stays bespoke (its `store.svelte.ts` is untouched, so
 * the live experience can never regress). Every event after it, though, wants
 * the same skeleton: a ready → playing → over phase machine, a timed run, a
 * combo-multiplied score, and the global per-mode leaderboard with name entry.
 * Rather than copy that four times, it lives here once; each game subclasses
 * `ArcadeRun` and supplies only its own world — `reset()` to rack a fresh run
 * and `step(dt)` to advance the physics. The base drives the clock and economy.
 *
 * Each event keeps its OWN leaderboard via the `mode` namespace (the backend
 * already shards boards by mode), so a basketball run never touches a skate
 * board. Runes ($state) work in this class exactly as they do in the skate
 * store, so both the 3D scene and the HTML HUD read one reactive singleton.
 */
import { fetchBoard, submitScore } from './leaderboard';
import { haptic } from './haptics';
import { sfx } from './audio.svelte';

export interface Score {
  name: string;
  score: number;
}

export type Phase = 'ready' | 'playing' | 'over';

const LB_MAX = 10;

const nameKey = (mode: string) => `rsk.name.${mode}.v1`;
const boardKey = (mode: string) => `rsk.lb.${mode}.v1`;

function loadName(mode: string): string {
  if (typeof localStorage === 'undefined') return '';
  return localStorage.getItem(nameKey(mode)) ?? '';
}

function loadBoard(mode: string): Score[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = JSON.parse(localStorage.getItem(boardKey(mode)) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((e): e is Score => typeof e?.name === 'string' && typeof e?.score === 'number')
      .sort((a, b) => b.score - a.score)
      .slice(0, LB_MAX);
  } catch {
    return [];
  }
}

function saveBoard(mode: string, board: Score[]) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(boardKey(mode), JSON.stringify(board));
  } catch {
    /* private mode / quota — non-fatal, board stays in memory */
  }
}

export abstract class ArcadeRun {
  // ── phase + clock + economy ─────────────────────────────────────
  phase = $state<Phase>('ready');
  score = $state(0);
  combo = $state(0);
  best = $state(0);
  timeLeft = $state(0); //  seconds remaining in the current run
  realClock = 0; //         wall-clock seconds (never paused); drives feedback timers

  // ── leaderboard + name entry (the run-over screen) ──────────────
  board = $state<Score[]>([]);
  nameEntry = $state('');
  pendingScore = $state(0);

  constructor(
    readonly mode: string, //      leaderboard namespace ([a-z0-9-])
    readonly runSeconds: number, // length of one run
  ) {
    this.board = loadBoard(mode);
    void this.refresh();
  }

  /** Combo multiplier currently applied (never below 1). */
  get multiplier() {
    return Math.max(1, this.combo);
  }
  /** Does the current run earn a spot on the board? */
  get madeBoard() {
    return this.board.length < LB_MAX || this.pendingScore > (this.board[this.board.length - 1]?.score ?? 0);
  }

  /** Pull the mode's global top-N; silently keep the local cache on failure. */
  async refresh() {
    const remote = await fetchBoard(this.mode);
    if (remote) {
      this.board = remote.slice(0, LB_MAX);
      saveBoard(this.mode, this.board);
    }
  }

  /** Begin a fresh run; keeps the board + best, resets the economy + world. */
  start() {
    this.score = 0;
    this.combo = 0;
    this.timeLeft = this.runSeconds;
    this.phase = 'playing';
    this.reset();
    haptic('go');
    sfx('go');
  }

  /** Bank points at the live multiplier and extend the combo. Returns the gained
   *  total. The baseline success buzz fires here for every event; a game can
   *  escalate to `haptic('big')` right after for a swish/goal/ace (the later call
   *  supersedes this one, so there is no double-buzz). */
  protected bank(points: number): number {
    this.combo += 1;
    const gained = points * this.multiplier;
    this.score += gained;
    this.best = Math.max(this.best, this.score);
    haptic('score');
    sfx('score', this.combo - 1); //  climb the pentatonic ladder one rung per bank
    return gained;
  }

  /** Drop the combo back to zero (a miss). */
  protected breakCombo() {
    this.combo = 0;
    haptic('fail');
    sfx('fail');
  }

  // ── per-frame update, called from the scene's render loop ────────
  update(delta: number) {
    const rdt = Math.min(delta, 1 / 20); // clamp huge frames (tab refocus)
    this.realClock += rdt;
    if (this.phase === 'playing') {
      this.timeLeft = Math.max(0, this.timeLeft - rdt);
      this.step(rdt);
      if (this.timeLeft <= 0) this.endRun();
    } else {
      this.step(rdt); // idle attract/settle animation between runs
    }
  }

  /** Time's up: freeze the economy, open the name-entry / board screen. */
  protected endRun() {
    this.phase = 'over';
    this.pendingScore = this.score;
    this.nameEntry = loadName(this.mode);
    void this.refresh();
  }

  // ── input router: phase decides what a keystroke means ───────────
  key(k: string) {
    if (this.phase === 'ready') {
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') this.start();
      return;
    }
    if (this.phase === 'over') {
      if (k === 'Enter') this.commit();
      else if (k === 'Backspace') this.nameEntry = this.nameEntry.slice(0, -1);
      else if (k.length === 1 && /[a-z0-9 ]/i.test(k) && this.nameEntry.length < 12) this.nameEntry += k;
    }
  }

  /** Commit the run to the global board (optimistic locally), then return to ready. */
  commit() {
    const name = (this.nameEntry.trim() || 'anon').slice(0, 12);
    this.board = [...this.board, { name, score: this.pendingScore }]
      .sort((a, b) => b.score - a.score)
      .slice(0, LB_MAX);
    saveBoard(this.mode, this.board);
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(nameKey(this.mode), name);
      } catch {
        /* non-fatal */
      }
    }
    void submitScore(name, this.pendingScore, this.mode).then((remote) => {
      if (remote) {
        this.board = remote.slice(0, LB_MAX);
        saveBoard(this.mode, this.board);
      }
    });
    this.phase = 'ready';
  }

  /** Rack a fresh run's world (positions, targets). Called by start(). */
  protected abstract reset(): void;
  /** Advance the world by `dt` real seconds. Called every frame. */
  protected abstract step(dt: number): void;
}
