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

/** The maker's mark. Stylised with the umlaut. */
export const CREDIT = 'stüssy senik';

/**
 * Display-only pace-setters — literally "the desk next to you". They keep the
 * live standings populated so you always have someone to chase, and they're
 * on-theme (Ramp's org chart, not fake people). They are NEVER written to the
 * real leaderboard — actual ranks come from real runs and outrank these.
 */
export const RIVALS: Record<'skate' | 'hoops', { name: string; score: number }[]> = {
  skate: [
    { name: 'treasury', score: 1280 },
    { name: 'the intern', score: 940 },
    { name: 'controller', score: 760 },
    { name: 'sales floor', score: 520 },
  ],
  hoops: [
    { name: 'treasury', score: 38 },
    { name: 'the intern', score: 27 },
    { name: 'controller', score: 21 },
    { name: 'sales floor', score: 14 },
  ],
};

export const COPY = {
  /** Small uppercase tag above the hook. */
  title: 'Ramp · Skate',
  /** Start screen — the hook line (skate cue + Ramp cue in three words). */
  start: 'get on ramp',
  /** The mechanic beneath the hook. */
  cue: 'press enter',
  // how: 'a trick rides the trail at every lip — type it before you land',
  /** The earned wink: a riff on Ramp's "Time is money. Save both." */
  tagline: 'time is money. land both.',
  /** Run-over screen. */
  over: 'run over',
  again: 'drop back in',
  /** Tiny footer credit line. */
  by: `a creative-producer audition by ${CREDIT}`,
};
