<script lang="ts">
  /**
   * Home.svelte — the arcade marquee. The opening frame of the journey: one
   * centred composition that says "pick a pocket game and go". Each game is a
   * card in its own signature colour so the hand-off into the game feels like
   * the same world continuing, not a new app booting.
   */
  import { arcade, GAMES, type GameId } from './arcade.svelte';
  import { CREDIT, LINKS, RIVALS } from '../ui/marketing';
  import RampLogo from '../ui/RampLogo.svelte';
  import { sfx } from '../audio/sfx.svelte';
  import { game } from '../game/store.svelte';
  import { hoops } from '../bball/store.svelte';

  const marks: Record<string, string> = {
    skate: `${import.meta.env.BASE_URL}skate3-mark.svg`,
    hoops: `${import.meta.env.BASE_URL}basketball.svg`,
  };

  // The leader per category, so each card shows a record to chase (real runs
  // outrank the themed pace-setters). Keeps the landing feeling lived-in.
  const boards: Record<GameId, { board: { name: string; score: number }[] }> = { skate: game, hoops };
  function leader(id: GameId) {
    const real = boards[id].board[0];
    const pace = RIVALS[id][0];
    return real && real.score >= pace.score ? real : pace;
  }
</script>

<div class="home">
  <div class="home-inner">
    <header class="home-head">
      <div class="home-brand"><RampLogo size={40} /><span class="home-arcade">arcade</span></div>
      <p class="home-hook">pocket games for the five-minute break — <b>beat the desk next to you.</b></p>
    </header>

    <div class="home-cards">
      {#each GAMES as g (g.id)}
        <button
          class="gcard"
          style:--accent={g.accent}
          style:--gink={g.ink}
          onclick={() => { sfx.play('tap'); arcade.play(g.id); }}
        >
          <div class="gcard-art">
            <img src={marks[g.id]} alt="" aria-hidden="true" />
          </div>
          <div class="gcard-body">
            <div class="gcard-title">{g.title}</div>
            <div class="gcard-tag">{g.tag}</div>
            <div class="gcard-top">top · {leader(g.id).name} · {leader(g.id).score.toLocaleString('en-US')}</div>
          </div>
          <div class="gcard-go">play ›</div>
        </button>
      {/each}
    </div>

    <footer class="home-foot">
      <span>a creative-producer audition by {CREDIT}</span>
    </footer>
  </div>

  <a class="markout" href={LINKS.ramp} target="_blank" rel="noopener" aria-label="ramp.com">ramp</a>
</div>
