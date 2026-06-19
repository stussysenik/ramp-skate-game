<script lang="ts">
  /**
   * SoccerHud.svelte — HTML overlay for the bent-free-kick event.
   *
   * Same phase shape + design tokens as the rest of the suite. Input is the
   * universal flick: drag up for power, sideways for aim AND curve (the bent
   * preview draws in 3D), release to strike. Owns its own keyboard for start +
   * name entry.
   */
  import { tweened } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { soccer } from '../game/soccer.svelte';
  import { CREDIT, LINKS } from './marketing';
  import RampLogo from './RampLogo.svelte';

  const shownScore = tweened(0, { duration: 420, easing: cubicOut });
  $effect(() => {
    shownScore.set(soccer.score);
  });
  const scoreText = $derived(Math.round($shownScore).toLocaleString('en-US'));
  const clock = $derived(Math.ceil(soccer.timeLeft));

  const liveBoard = $derived.by(() => {
    const rows = soccer.board.map((e) => ({ ...e, live: false }));
    if (soccer.phase === 'over') {
      rows.push({ name: soccer.nameEntry.trim() || '…', score: soccer.pendingScore, live: true });
      rows.sort((a, b) => b.score - a.score);
    }
    return rows.slice(0, 8);
  });

  let hidden: HTMLInputElement | undefined = $state();
  function summonKeyboard() {
    hidden?.focus();
  }
  function onSoftInput(e: Event) {
    const ev = e as InputEvent;
    if (ev.inputType === 'deleteContentBackward') soccer.key('Backspace');
    else if (ev.data && ev.data.length === 1) soccer.key(ev.data);
    if (ev.target) (ev.target as HTMLInputElement).value = '';
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target instanceof HTMLElement && e.target.classList.contains('hidden-input')) return;
    if (soccer.phase === 'playing') {
      if (e.repeat) return;
      const kicks: Record<string, [number, number]> = {
        ArrowLeft: [-105, -190],
        ArrowRight: [105, -190],
        ArrowUp: [0, -210],
        ArrowDown: [0, -150],
        ' ': [65, -190],
        Enter: [65, -190],
      };
      const kick = kicks[e.key];
      if (!kick) return;
      e.preventDefault();
      soccer.kick(kick[0], kick[1]);
      return;
    }
    if (e.key === 'Enter' || e.key === 'Backspace' || e.key === ' ' || e.key.length === 1) {
      e.preventDefault();
      soccer.key(e.key);
    }
  }

  let flickFrom: { x: number; y: number } | null = null;
  function onFlickDown(e: PointerEvent) {
    flickFrom = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    soccer.aimStart();
  }
  function onFlickMove(e: PointerEvent) {
    if (!flickFrom) return;
    soccer.aimMove(e.clientX - flickFrom.x, e.clientY - flickFrom.y);
  }
  function onFlickUp(e: PointerEvent) {
    if (!flickFrom) return;
    const dx = e.clientX - flickFrom.x;
    const dy = e.clientY - flickFrom.y;
    flickFrom = null;
    soccer.aimEnd(dx, dy);
  }
  function onFlickCancel() {
    flickFrom = null;
    soccer.aimCancel();
  }
</script>

<svelte:window onkeydown={onKeydown} />

{#if soccer.phase === 'playing'}
  <header class="hud-top">
    <div class="brand"><RampLogo size={24} /><span class="brand-tag">free kicks</span></div>
    <div class="stats">
      <div class="stat"><span class="stat-k">score</span><span class="stat-v">{scoreText}</span></div>
      <div class="stat combo" class:hot={soccer.combo > 1}>
        <span class="stat-k">combo</span><span class="stat-v">×{soccer.multiplier}</span>
      </div>
      <div class="stat" class:low={clock <= 10}><span class="stat-k">time</span><span class="stat-v">{clock}</span></div>
    </div>
  </header>

  <div
    class="flick-field"
    onpointerdown={onFlickDown}
    onpointermove={onFlickMove}
    onpointerup={onFlickUp}
    onpointercancel={onFlickCancel}
    aria-hidden="true"
  ></div>
{/if}

{#if soccer.feedback}
  {#key soccer.kicks}
    {#if soccer.feedback.kind === 'goal'}
      <div class="flash" style:--c={soccer.feedback.money ? '#ffcf3a' : 'var(--lime)'}>
        <div class="flash-name">{soccer.feedback.money ? 'bonus!' : 'goal!'}</div>
        <div class="flash-pts">+{soccer.feedback.gained.toLocaleString('en-US')}</div>
      </div>
    {:else}
      <div class="bail">{soccer.feedback.kind === 'save' ? 'saved' : 'miss'}</div>
    {/if}
  {/key}
{/if}

{#if soccer.phase === 'playing' && soccer.ballState === 'held'}
  <div class="spot-tag" class:money={soccer.current.money}>
    {soccer.current.money ? '★ bonus kick' : soccer.current.label}
  </div>
{/if}

{#if soccer.phase === 'ready'}
  <div class="screen">
    <div class="card">
      <RampLogo size={44} />
      <div class="card-tag">ramp travel</div>
      <button class="cue" onclick={() => { summonKeyboard(); soccer.start(); }}>
        <span class="cue-key">flick to bend</span>
        <span class="cue-sub">press enter</span>
      </button>
      <p class="tagline">bend it past borders, expensed on landing</p>
      <div class="board">
        <div class="board-h">best runs</div>
        {#if soccer.board.length}
          {#each soccer.board.slice(0, 5) as e, i (i + e.name + e.score)}
            <div class="row"><span class="rank">{i + 1}</span><span class="who">{e.name}</span><span class="pts">{e.score.toLocaleString('en-US')}</span></div>
          {/each}
        {:else}
          <div class="board-empty">no runs yet — bend one in and you're #1, worldwide</div>
        {/if}
      </div>
    </div>
  </div>
{/if}

{#if soccer.phase === 'over'}
  <div class="screen over">
    <div class="card">
      <div class="over-score">{soccer.pendingScore.toLocaleString('en-US')}</div>
      <div class="over-sub">{soccer.madeBoard ? 'you made the board —' : 'name your run —'} type your name</div>
      <button class="name" onclick={summonKeyboard} aria-label="Type your name">
        <span class="name-val">{soccer.nameEntry || ' '}</span><span class="caret"></span>
      </button>
      <div class="board">
        {#each liveBoard as e, i (i + e.name + e.score)}
          <div class="row" class:live={e.live}><span class="rank">{i + 1}</span><span class="who">{e.name}</span><span class="pts">{e.score.toLocaleString('en-US')}</span></div>
        {/each}
      </div>
      <button class="cue small" onclick={() => { summonKeyboard(); soccer.commit(); }}>
        <span class="cue-key">kick again</span>
        <span class="cue-sub">press enter</span>
      </button>
    </div>
  </div>
{/if}

{#if soccer.phase === 'playing'}
  <footer class="dock hoops-dock">
    <div class="hint">
      <span class="hint-arrow" aria-hidden="true">▴</span>
      <span class="hint-text">drag up to bend · release to strike · arrows/space work too</span>
      <span class="hint-arrow" aria-hidden="true">▴</span>
    </div>
  </footer>
{/if}

<input
  bind:this={hidden}
  class="hidden-input"
  type="text"
  autocomplete="off"
  autocapitalize="none"
  autocorrect="off"
  spellcheck="false"
  inputmode="text"
  tabindex="-1"
  aria-label="type your name"
  name="rsk-soccer"
  data-lpignore="true"
  data-1p-ignore="true"
  data-form-type="other"
  oninput={onSoftInput}
/>

<a class="markout" href={LINKS.ramp} target="_blank" rel="noopener" aria-label="ramp.com">{CREDIT}</a>
