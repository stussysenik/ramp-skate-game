/**
 * marketing.ts — the brand layer, deliberately quiet but on-message.
 *
 * This is a creative-producer audition piece, not a funnel: the game is the
 * hero and Ramp is the *vibe* (the mark, the palette, the speed). The wink is
 * earned, not shouted — two phrases carry it:
 *
 *   · "get on ramp"  — the hook. A skate cue (drop in on the ramp) and a Ramp
 *                      cue (switch to Ramp) in three words.
 *   · "time is money. land both." — a one-line riff on Ramp's own line
 *                      ("Time is money. Save both."). A skate run banks air-time
 *                      and points; Ramp banks time and money. Same instinct:
 *                      move fast, waste nothing, win the line.
 *
 * Everything else stays neutral and confident. Show, don't sell.
 */

/** Quiet links — present, never pushed. */
export const LINKS = {
  ramp: 'https://ramp.com',
  careers: 'https://jobs.ashbyhq.com/ramp/c48fddbc-6063-4cae-8bfc-cf17642f11ae',
};

/** The maker's mark — the identity behind the audition. One mark, one place. */
export const CREDIT = '@2026 STUSSY SENIK';

export const COPY = {
  /** Small uppercase tag above the hook. */
  // title: 'Ramp · Skate',
  /** Start screen — the hook line (skate cue + Ramp cue in three words). */
  start: 'get on ramp.com',
  /** The mechanic beneath the hook. */
  cue: 'press enter',
  // how: 'a trick rides the trail at every lip — type it before you land',
  /** The earned wink: a riff on Ramp's "Time is money. Save both." */
  tagline: 'time is money, land both with ramp.',
  /** Run-over screen. */
  over: 'run over',
  again: 'try again',
  /** Tiny footer credit line. */
  by: `a creative producer audition by ${CREDIT}`,
};

/** The Olympics picker — the shell that hosts every mode. */
export const OLYMPICS = {
  /** Small uppercase tag above the title. */
  tag: 'Ramp · Olympics',
  /** The picker hero line. */
  title: 'pick your event',
  /** One line of context beneath. */
  sub: 'summer game Olympics at ramp',
  /** Locked-tile label for events still in the build. */
  soon: 'soon',
  /** Persistent affordance back to the picker. */
  back: 'olympics',
};
