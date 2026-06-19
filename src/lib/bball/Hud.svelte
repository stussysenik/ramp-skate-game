<script lang="ts">
  /**
   * Hud.svelte (hoops) — the HTML layer over the court canvas. A pure view of the
   * `hoops` store, switching on phase: a ready card, the live shot-clock + score,
   * and a run-over board. It shares the arcade's design language (cards, hard
   * offset shadows, tracked caps) so moving between games feels like one world.
   */
  import { tweened } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { hoops } from './store.svelte';
  import { CREDIT, LINKS, RIVALS } from '../ui/marketing';
  import LiveBoard from '../ui/LiveBoard.svelte';
  import { arcade } from '../shell/arcade.svelte';

  const shownScore = tweened(0, { duration: 350, easing: cubicOut });
  $effect(() => { shownScore.set(hoops.score); });
  const scoreText = $derived(Math.round($shownScore).toLocaleString('en-US'));

  const liveBoard = $derived.by(() => {
    const rows = hoops.board.map((e) => ({ ...e, live: false }));
    if (hoops.phase === 'over') {
      rows.push({ name: hoops.nameEntry.trim() || '…', score: hoops.pendingScore, live: true });
      rows.sort((a, b) => b.score - a.score);
    }
    return rows.slice(0, 8);
  });

  const low = $derived(hoops.timeLeft <= 6);
</script>

{#if hoops.phase === 'playing'}
  <header class="hud-top">
    <div class="brand hoops-brand"><span class="hoops-dot"></span><span class="brand-tag">hoops</span></div>
    <div class="stats">
      <div class="stat">
        <span class="stat-k">score</span>
        <span class="stat-v">{scoreText}</span>
      </div>
      <div class="stat combo" class:hot={hoops.combo > 1}>
        <span class="stat-k">combo</span>
        <span class="stat-v">×{hoops.multiplier}</span>
      </div>
      <div class="stat level" class:hot={hoops.level >= 4}>
        <span class="stat-k">level</span>
        <span class="stat-v">{hoops.level}</span>
      </div>
    </div>
  </header>

  <!-- shot clock: the one clear constraint — flips to the clutch buzzer-beater -->
  {#if hoops.clutch}
    <div class="clock clutch">
      <div class="clock-bar"><div class="clock-fill clutch-fill" style:transform="scaleX({Math.max(0, hoops.clutchLeft / 6)})"></div></div>
      <div class="clock-num">last shot — sink it to stay in</div>
    </div>
  {:else}
    <div class="clock" class:low>
      <div class="clock-bar"><div class="clock-fill" style:transform="scaleX({hoops.timeFrac})"></div></div>
      <div class="clock-num">{Math.ceil(hoops.timeLeft)}s</div>
    </div>
  {/if}

  {#if hoops.flash}
    {#key hoops.flash}
      <div class="hflash" class:swish={hoops.flash.swish}>
        <div class="hflash-name">{hoops.flash.text}</div>
        <div class="hflash-pts">+{hoops.flash.pts}{#if hoops.multiplier > 1}<span class="hflash-x"> ×{hoops.multiplier}</span>{/if}</div>
      </div>
    {/key}
  {/if}

  <footer class="dock hoops-dock">
    <div class="hint" aria-hidden="true">
      <span class="hint-arrow">▴</span>
      <span class="hint-text">flick the ball up to shoot</span>
      <span class="hint-arrow">▴</span>
    </div>
  </footer>

  <!-- always-on standings: who you're chasing, your live rank spliced in -->
  <LiveBoard board={hoops.board} pace={RIVALS.hoops} liveScore={hoops.score} live accent="#f58426" />
{/if}

{#if hoops.phase === 'ready'}
  <div class="screen hoops-screen">
    <div class="card">
      <div class="hoops-logo"><span class="hoops-dot big"></span></div>
      <div class="card-tag">Ramp · Hoops</div>
      <div class="hoops-title">flick. arc. drain.</div>
      <button class="cue" onclick={() => hoops.start()}>
        <span class="cue-key">shoot</span>
        <span class="cue-sub">flick up or press enter</span>
      </button>
      <p class="tagline">you lose 100% of the shots you don't take</p>
      {#if hoops.board.length}
        <div class="board">
          <div class="board-h">best runs</div>
          {#each hoops.board.slice(0, 5) as e, i (i + e.name + e.score)}
            <div class="row"><span class="rank">{i + 1}</span><span class="who">{e.name}</span><span class="pts">{e.score.toLocaleString('en-US')}</span></div>
          {/each}
        </div>
      {/if}
    </div>
    <div class="credit">{CREDIT}</div>
  </div>
{/if}

{#if hoops.phase === 'over'}
  <div class="screen over hoops-screen">
    <div class="card">
      <div class="over-tag">time</div>
      <div class="over-score">{hoops.pendingScore.toLocaleString('en-US')}</div>
      <div class="over-sub">{hoops.madeBoard ? 'you made the board —' : 'nice run —'} type a name (optional)</div>
      <div class="name"><span class="name-val">{hoops.nameEntry || ' '}</span><span class="caret"></span></div>
      <div class="board">
        {#each liveBoard as e, i (i + e.name + e.score)}
          <div class="row" class:live={e.live}><span class="rank">{i + 1}</span><span class="who">{e.name}</span><span class="pts">{e.score.toLocaleString('en-US')}</span></div>
        {/each}
      </div>
      <div class="cue-row">
        <button class="cue small" onclick={() => hoops.commit()}>
          <span class="cue-key">play again</span>
          <span class="cue-sub">flick up or press enter</span>
        </button>
        <button class="cue small ghost" onclick={() => { hoops.commit(); arcade.home(); }}>
          <span class="cue-key">try another game</span>
          <span class="cue-sub">back to the arcade</span>
        </button>
      </div>
    </div>
  </div>
{/if}

<a class="markout" href={LINKS.ramp} target="_blank" rel="noopener" aria-label="ramp.com">ramp</a>
