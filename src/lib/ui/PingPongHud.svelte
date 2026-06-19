<script lang="ts">
  /**
   * PingPongHud.svelte — HTML overlay for the rally event.
   *
   * Same phase shape + tokens as the suite. Input is the universal flick: when
   * the timing window opens (the prompt pulses) flick to return — sideways drag
   * places it cross-table, a hard flick on a gold lob smashes. Owns its keyboard
   * for start + name entry.
   */
  import { tweened } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { pingpong } from '../game/pingpong.svelte';
  import { CREDIT, LINKS } from './marketing';
  import RampLogo from './RampLogo.svelte';

  const shownScore = tweened(0, { duration: 360, easing: cubicOut });
  $effect(() => {
    shownScore.set(pingpong.score);
  });
  const scoreText = $derived(Math.round($shownScore).toLocaleString('en-US'));
  const clock = $derived(Math.ceil(pingpong.timeLeft));

  const liveBoard = $derived.by(() => {
    const rows = pingpong.board.map((e) => ({ ...e, live: false }));
    if (pingpong.phase === 'over') {
      rows.push({ name: pingpong.nameEntry.trim() || '…', score: pingpong.pendingScore, live: true });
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
    if (ev.inputType === 'deleteContentBackward') pingpong.key('Backspace');
    else if (ev.data && ev.data.length === 1) pingpong.key(ev.data);
    if (ev.target) (ev.target as HTMLInputElement).value = '';
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target instanceof HTMLElement && e.target.classList.contains('hidden-input')) return;
    if (pingpong.phase === 'playing') {
      if (e.repeat) return;
      const returns: Record<string, [number, number]> = {
        ArrowLeft: [-95, -70],
        ArrowRight: [95, -70],
        ArrowUp: [0, -150],
        ArrowDown: [0, -45],
        ' ': [0, -120],
        Enter: [0, -120],
      };
      const shot = returns[e.key];
      if (!shot) return;
      e.preventDefault();
      pingpong.hit(shot[0], shot[1]);
      return;
    }
    if (e.key === 'Enter' || e.key === 'Backspace' || e.key === ' ' || e.key.length === 1) {
      e.preventDefault();
      pingpong.key(e.key);
    }
  }

  let flickFrom: { x: number; y: number } | null = null;
  function onFlickDown(e: PointerEvent) {
    flickFrom = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onFlickUp(e: PointerEvent) {
    if (!flickFrom) return;
    const dx = e.clientX - flickFrom.x;
    const dy = e.clientY - flickFrom.y;
    flickFrom = null;
    pingpong.hit(dx, dy);
  }
  function onFlickCancel() {
    flickFrom = null;
  }
</script>

<svelte:window onkeydown={onKeydown} />

{#if pingpong.phase === 'playing'}
  <header class="hud-top">
    <div class="brand"><RampLogo size={24} /><span class="brand-tag">rally</span></div>
    <div class="stats">
      <div class="stat"><span class="stat-k">score</span><span class="stat-v">{scoreText}</span></div>
      <div class="stat combo" class:hot={pingpong.combo > 1}>
        <span class="stat-k">combo</span><span class="stat-v">×{pingpong.multiplier}</span>
      </div>
      <div class="stat" class:low={clock <= 10}><span class="stat-k">time</span><span class="stat-v">{clock}</span></div>
    </div>
  </header>

  <div
    class="flick-field"
    onpointerdown={onFlickDown}
    onpointerup={onFlickUp}
    onpointercancel={onFlickCancel}
    aria-hidden="true"
  ></div>
{/if}

{#if pingpong.feedback}
  {#key pingpong.realClock}
    {#if pingpong.feedback.kind === 'miss'}
      <div class="bail">miss</div>
    {:else if pingpong.feedback.kind === 'rally'}
      <div class="flash mini" style:--c="var(--lime)">
        <div class="flash-pts">+{pingpong.feedback.gained.toLocaleString('en-US')}</div>
      </div>
    {:else}
      <div class="flash" style:--c={pingpong.feedback.kind === 'smash' ? '#ffcf3a' : 'var(--lime)'}>
        <div class="flash-name">{pingpong.feedback.kind === 'smash' ? 'smash!' : 'ace!'}</div>
        <div class="flash-pts">+{pingpong.feedback.gained.toLocaleString('en-US')}</div>
      </div>
    {/if}
  {/key}
{/if}

{#if pingpong.phase === 'playing' && pingpong.windowOpen}
  <div class="spot-tag" class:money={pingpong.smashReady}>
    {pingpong.smashReady ? '★ smash it' : 'return!'}
  </div>
{/if}

{#if pingpong.phase === 'ready'}
  <div class="screen">
    <div class="card">
      <RampLogo size={44} />
      <div class="card-tag">ramp expense</div>
      <button class="cue" onclick={() => { summonKeyboard(); pingpong.start(); }}>
        <span class="cue-key">flick to rally</span>
        <span class="cue-sub">press enter</span>
      </button>
      <p class="tagline">trade the rally, catch every point</p>
      <div class="board">
        <div class="board-h">best runs</div>
        {#if pingpong.board.length}
          {#each pingpong.board.slice(0, 5) as e, i (i + e.name + e.score)}
            <div class="row"><span class="rank">{i + 1}</span><span class="who">{e.name}</span><span class="pts">{e.score.toLocaleString('en-US')}</span></div>
          {/each}
        {:else}
          <div class="board-empty">no runs yet — string a rally and you're #1, worldwide</div>
        {/if}
      </div>
    </div>
  </div>
{/if}

{#if pingpong.phase === 'over'}
  <div class="screen over">
    <div class="card">
      <div class="over-score">{pingpong.pendingScore.toLocaleString('en-US')}</div>
      <div class="over-sub">{pingpong.madeBoard ? 'you made the board —' : 'name your run —'} type your name</div>
      <button class="name" onclick={summonKeyboard} aria-label="Type your name">
        <span class="name-val">{pingpong.nameEntry || ' '}</span><span class="caret"></span>
      </button>
      <div class="board">
        {#each liveBoard as e, i (i + e.name + e.score)}
          <div class="row" class:live={e.live}><span class="rank">{i + 1}</span><span class="who">{e.name}</span><span class="pts">{e.score.toLocaleString('en-US')}</span></div>
        {/each}
      </div>
      <button class="cue small" onclick={() => { summonKeyboard(); pingpong.commit(); }}>
        <span class="cue-key">rally again</span>
        <span class="cue-sub">press enter</span>
      </button>
    </div>
  </div>
{/if}

{#if pingpong.phase === 'playing'}
  <footer class="dock hoops-dock">
    <div class="hint">
      <span class="hint-arrow" aria-hidden="true">▴</span>
      <span class="hint-text">flick on your side · place it sideways · arrows/space work too</span>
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
  name="rsk-pingpong"
  data-lpignore="true"
  data-1p-ignore="true"
  data-form-type="other"
  oninput={onSoftInput}
/>

<a class="markout" href={LINKS.ramp} target="_blank" rel="noopener" aria-label="ramp.com">{CREDIT}</a>
