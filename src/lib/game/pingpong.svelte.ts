/**
 * pingpong.svelte.ts — Ramp Olympics event #5: rally table tennis (Ramp Expense).
 *
 * THE LOOP: the table is fixed; the ball is served to you and rallies back and
 * forth. When it crosses into your hit zone a TIMING window opens — flick inside
 * it to return (the flick's sideways drag places the ball cross-table), and the
 * rally continues against an AI opponent that slides to cover. Each clean return
 * scores at the combo multiplier; place it where the opponent can't reach for an
 * ACE bonus, or smash a lobbed ball for a put-away. Mistime the flick or place it
 * off the table and the rally ends and the combo breaks. The pace escalates over
 * the run — a timed contest, then the board. "trade the rally, catch every point."
 *
 * The ball is an honest bouncing projectile (gravity + restitution) so bounce
 * angles read; placement is telegraphed by a target marker on the far court.
 * One ArcadeRun subclass, read by both the scene and the HUD.
 */
import { ArcadeRun } from './run.svelte';
import { haptic } from './haptics';
import { sfx } from './audio.svelte';
import type { V3 } from './trajectory';

const RUN_SECONDS = 55;
const GRAVITY = 15;
export const BALL_R = 0.12;
export const TW = 2.4; //        table half-width (x)
export const TL = 4.6; //        table half-length (z); net at z = 0
export const TABLE_Y = 1.0; //   table surface height
export const PLAYER_Z = TL + 0.7; //  player's contact line (near, +z)
export const OPP_Z = -(TL + 0.7); //  opponent's contact line (far, −z)
const WIN_OPEN_Z = TL * 0.5; //  the timing window opens when the ball reaches here
const RESTITUTION = 0.82;
const AIM_SPAN = 220; //         px of sideways drag for a full cross-table placement

export type Turn = 'player' | 'opp';

export interface Rally {
  kind: 'rally' | 'ace' | 'smash' | 'miss';
  gained: number;
}

class PingPong extends ArcadeRun {
  ball = $state<V3>({ x: 0, y: TABLE_Y + 0.5, z: PLAYER_Z - 1 });
  vel: V3 = { x: 0, y: 0, z: 0 };
  turn = $state<Turn>('player'); //   who must return the incoming ball
  inPlay = $state(false); //          a ball is live (between serve and point)
  bounces = 0; //                     bounces since the last strike

  oppX = $state(0); //                opponent paddle position along the far line
  aimTarget = $state<{ x: number; z: number }>({ x: 0, z: -TL * 0.6 }); // telegraphed placement
  smashReady = $state(false); //      the incoming ball is a lob — smash it

  rallyLen = $state(0); //            returns in the current rally (drives the ramp)
  feedback = $state<Rally | null>(null);
  shake = $state(0);

  private feedbackClearAt = 0;
  private serveAt = 0;
  private waitingServe = false;

  constructor() {
    super('pingpong', RUN_SECONDS);
  }

  /** Whether the player can legally flick right now (timing window open). */
  get windowOpen() {
    return this.inPlay && this.turn === 'player' && this.vel.z > 0 && this.ball.z >= WIN_OPEN_Z;
  }
  /** Rally pace — grows over the run so the window tightens. */
  private get pace() {
    return 7 + Math.min(6, this.rallyLen * 0.25 + this.makesProxy * 0.15);
  }
  private get makesProxy() {
    return Math.max(0, Math.floor(this.score / 5));
  }
  // Opponent paddle catch radius + slide speed. Kept low relative to the table
  // half-width (TW) so a wide, well-placed ball (or a wrong-footing switch) beats
  // it for an ace, while centre balls come back and the rally builds. Both
  // sharpen a little as the pace climbs.
  private get oppReach() {
    return 0.6 + Math.min(0.25, this.makesProxy * 0.02);
  }
  private get oppSpeed() {
    return 3.5 + Math.min(2, this.pace * 0.12);
  }
  /** How far from centre the opponent can cover — narrower than the table, so the
   *  corners (beyond OPP_RANGE + reach) are a genuine ace zone. Widens slowly. */
  private get oppRange() {
    return 1.25 + Math.min(0.5, this.makesProxy * 0.03);
  }

  protected reset() {
    this.feedback = null;
    this.oppX = 0;
    this.rallyLen = 0;
    this.serveSoon(0.4);
  }

  private serveSoon(delay: number) {
    this.inPlay = false;
    this.waitingServe = true;
    this.serveAt = this.realClock + delay;
    this.ball = { x: 0, y: TABLE_Y + 0.6, z: -1 };
    this.vel = { x: 0, y: 0, z: 0 };
  }

  /** Opponent serves the ball toward the player. */
  private serve() {
    this.waitingServe = false;
    this.inPlay = true;
    this.turn = 'player';
    this.rallyLen = 0;
    this.smashReady = false;
    this.bounces = 0;
    this.ball = { x: (Math.sin(this.realClock * 7) * 0.5), y: TABLE_Y + 0.45, z: OPP_Z + 0.5 };
    this.launchToward(PLAYER_Z, (Math.cos(this.realClock * 5) * 0.8), this.pace, 3.4);
  }

  /**
   * Launch the ball toward a contact line at `lineZ`, landing near `targetX`
   * laterally, at horizontal pace `pace`, with arc `vy`. Lateral velocity is set
   * so the ball reaches `targetX` by the time it crosses the line (one bounce in
   * between gives the real bounce angle).
   */
  private launchToward(lineZ: number, targetX: number, pace: number, vy: number) {
    const dz = lineZ - this.ball.z;
    const vz = Math.sign(dz) * pace;
    const t = Math.abs(dz) / pace;
    this.vel = { x: (targetX - this.ball.x) / t, y: vy, z: vz };
  }

  // ── player input ────────────────────────────────────────────────
  /** A flick: dx places the return cross-table, dy adds depth/smash intent. */
  hit(dx: number, dy: number) {
    if (this.phase === 'ready') {
      this.start();
      return;
    }
    if (this.phase !== 'playing' || !this.inPlay || this.turn !== 'player') return;
    if (!this.windowOpen) {
      // flicked too early (ball not yet in the zone) — a mistimed swing
      this.endRally('miss');
      return;
    }
    // placement from the sideways drag — a full drag OVERSHOOTS the table edge,
    // so going for the corner risks sailing out (a real miss)
    const aimX = Math.max(-1, Math.min(1, dx / AIM_SPAN)) * (TW * 1.12);
    if (Math.abs(aimX) > TW * 0.97) {
      this.endRally('miss'); //  placed it off the table
      return;
    }
    const smash = this.smashReady && -dy > 120;
    this.rallyLen += 1;
    const gained = this.bank(smash ? 3 : 1);
    this.shotWasSmash = smash;
    this.aimTarget = { x: aimX, z: -TL * 0.6 };
    this.turn = 'opp';
    this.bounces = 0;
    this.smashReady = false;
    this.launchToward(OPP_Z, aimX, this.pace * (smash ? 1.5 : 1), smash ? 1.6 : 3.2);
    if (smash) {
      haptic('big'); //  a put-away smash hits harder than a rally return
      sfx('big', this.combo - 1);
      this.feedback = { kind: 'smash', gained };
      this.feedbackClearAt = this.realClock + 1.2;
      this.shake = Math.min(1, this.shake + 0.5);
    } else {
      this.feedback = { kind: 'rally', gained };
      this.feedbackClearAt = this.realClock + 0.7;
    }
  }
  private shotWasSmash = false;

  /** The player's shot beat the opponent to the bounce — a winner. */
  private resolveAce() {
    if (!this.shotWasSmash) {
      const gained = this.bank(2); // placement ace bonus (smashes were already paid)
      haptic('big'); //  an unreturnable placement is a winner
      sfx('big', this.combo - 1);
      this.feedback = { kind: 'ace', gained };
      this.feedbackClearAt = this.realClock + 1.2;
      this.shake = Math.min(1, this.shake + 0.5);
    }
    this.serveSoon(0.6); //  winner — fresh serve, combo kept
  }

  protected step(dt: number) {
    if (this.feedback && this.realClock >= this.feedbackClearAt) this.feedback = null;
    this.shake = Math.max(0, this.shake - dt * 2.4);

    if (this.waitingServe) {
      if (this.realClock >= this.serveAt) this.serve();
      return;
    }
    if (!this.inPlay) return;

    // opponent slides toward the incoming ball, but only within its coverage
    // range — it physically can't reach the corners (that's the ace zone)
    if (this.turn === 'opp') {
      const r = this.oppRange;
      const target = Math.max(-r, Math.min(r, this.ball.x));
      const s = this.oppSpeed * dt;
      this.oppX += Math.max(-s, Math.min(s, target - this.oppX));
    }

    this.integrate(dt);
  }

  private integrate(dt: number) {
    this.ball.x += this.vel.x * dt;
    this.ball.y += this.vel.y * dt;
    this.ball.z += this.vel.z * dt;
    this.vel.y -= GRAVITY * dt;

    // bounce on the table surface (within bounds)
    if (this.ball.y <= TABLE_Y + BALL_R && this.vel.y < 0) {
      const onTable = Math.abs(this.ball.x) < TW && Math.abs(this.ball.z) < TL;
      if (onTable) {
        this.ball.y = TABLE_Y + BALL_R;
        this.vel.y = -this.vel.y * RESTITUTION;
        this.bounces += 1;
      }
    }

    // reached the player's line?
    if (this.turn === 'player' && this.ball.z >= PLAYER_Z) {
      this.endRally('miss'); //  ball went past the player un-returned
      return;
    }
    // reached the opponent's line? the opponent's ACTUAL slid position decides
    // whether it can return — beat it to the spot and it's an ace
    if (this.turn === 'opp' && this.ball.z <= OPP_Z) {
      if (Math.abs(this.ball.x - this.oppX) < this.oppReach) this.opponentReturn();
      else this.resolveAce();
      return;
    }
    // ball hit the floor
    if (this.ball.y <= BALL_R) {
      if (this.turn === 'opp') this.serveSoon(0.5); // player's shot fell off — still their point, re-serve
      else this.endRally('miss'); //                  opponent's ball beat the player
    }
  }

  /** Opponent returns toward the player; every few shots it lobs (a smash chance). */
  private opponentReturn() {
    this.turn = 'player';
    this.bounces = 0;
    const lob = this.rallyLen > 0 && (this.rallyLen + this.makesProxy) % 4 === 3;
    this.smashReady = lob;
    const targetX = Math.max(-TW * 0.9, Math.min(TW * 0.9, (this.oppX * 0.4) + Math.sin(this.realClock * 9) * (TW * 0.6)));
    this.launchToward(PLAYER_Z, targetX, this.pace * (lob ? 0.8 : 1), lob ? 4.6 : 3.3);
  }

  private endRally(kind: 'miss') {
    this.breakCombo();
    this.feedback = { kind, gained: 0 };
    this.feedbackClearAt = this.realClock + 0.9;
    this.smashReady = false;
    this.serveSoon(0.7);
  }
}

export const pingpong = new PingPong();

if (import.meta.env.DEV) (globalThis as Record<string, unknown>).pingpong = pingpong;
