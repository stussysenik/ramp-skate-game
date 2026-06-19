<script lang="ts">
  /**
   * LiveBoard.svelte — the always-on standings, shared by both games.
   *
   * "You should always see who you're competing against": this slim rail sits on
   * screen for the whole run (not just the ready/over cards), splices YOUR live
   * score into the order in real time, and highlights your row — so every flick
   * either holds your rank or climbs it. Kept deliberately quiet (a glass rail,
   * small caps) so it informs without crowding the play.
   *
   * `pace` are display-only rivals ("the desk next to you") that keep the table
   * populated when the real board is sparse; real runs always outrank them.
   */
  interface Entry {
    name: string;
    score: number;
  }

  let {
    board = [],
    pace = [],
    liveScore = 0,
    live = false,
    accent = '#f58426',
  }: {
    board?: Entry[];
    pace?: Entry[];
    liveScore?: number;
    live?: boolean;
    accent?: string;
  } = $props();

  type Row = Entry & { rank: number; you: boolean };

  // On narrow screens the full rail would crowd the centred prompt, so it
  // collapses to two rows (the leader + you) and tucks under the score.
  let narrow = $state(typeof window !== 'undefined' && window.matchMedia('(max-width: 560px)').matches);
  $effect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 560px)');
    const on = () => { narrow = mq.matches; };
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  });

  const rows = $derived.by<Row[]>(() => {
    // Real entries first; pad with pace-setters whose name isn't already real.
    const realNames = new Set(board.map((e) => e.name));
    const merged: (Entry & { you: boolean })[] = [
      ...board.map((e) => ({ ...e, you: false })),
      ...pace.filter((p) => !realNames.has(p.name)).map((e) => ({ ...e, you: false })),
    ];
    if (live) merged.push({ name: 'you', score: liveScore, you: true });

    const ranked = merged
      .sort((a, b) => b.score - a.score)
      .map((e, i) => ({ ...e, rank: i + 1 }));
    if (!ranked.length) return [];

    const top = ranked.slice(0, narrow ? 2 : 4);
    // Always keep your own row visible, even when you're below the cutoff.
    if (live) {
      const you = ranked.find((r) => r.you);
      if (you && !top.some((r) => r.you)) top[top.length - 1] = you;
    }
    return top;
  });
</script>

{#if rows.length}
  <aside class="liveboard" style:--accent={accent} aria-label="live leaderboard">
    <div class="lb-h">standings</div>
    {#each rows as r (r.rank + r.name)}
      <div class="lb-row" class:you={r.you}>
        <span class="lb-rank">{r.rank}</span>
        <span class="lb-name">{r.name}</span>
        <span class="lb-pts">{r.score.toLocaleString('en-US')}</span>
      </div>
    {/each}
  </aside>
{/if}

<style>
  .liveboard {
    position: fixed;
    right: 14px;
    top: 92px; /* tucked under the score stats, in the clear sky band — never over the court dressing */
    z-index: 20;
    width: 150px;
    padding: 10px 10px 8px;
    border-radius: 14px;
    border: 2px solid rgba(20, 19, 26, 0.85);
    background: rgba(255, 253, 247, 0.78);
    backdrop-filter: blur(6px);
    box-shadow: 3px 3px 0 rgba(20, 19, 26, 0.85);
    font-variant-numeric: tabular-nums;
    pointer-events: none;
  }
  .lb-h {
    font-size: 10px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: #6b6975;
    margin-bottom: 6px;
  }
  .lb-row {
    display: grid;
    grid-template-columns: 16px 1fr auto;
    align-items: baseline;
    gap: 6px;
    padding: 3px 4px;
    border-radius: 7px;
    font-size: 13px;
    color: #2a2932;
  }
  .lb-rank { color: #9a98a4; font-size: 11px; font-weight: 700; }
  .lb-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-transform: lowercase;
  }
  .lb-pts { font-weight: 800; }
  .lb-row.you {
    background: var(--accent, #f58426);
    color: #14131a;
    box-shadow: inset 0 0 0 1.5px rgba(20, 19, 26, 0.85);
  }
  .lb-row.you .lb-rank,
  .lb-row.you .lb-name { color: #14131a; }

  @media (max-width: 560px) {
    /* collapsed to 2 rows (leader + you) on the right edge, vertically centred —
       the one band that clears the top (clock/stats) AND the bottom (dock) AND
       the centred trick prompt, on both games */
    .liveboard { width: 118px; right: 8px; top: 50%; transform: translateY(-50%); padding: 6px 7px 5px; }
    .lb-row { font-size: 11px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .liveboard { backdrop-filter: none; }
  }
</style>
