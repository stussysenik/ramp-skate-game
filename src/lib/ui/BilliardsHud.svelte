<script lang="ts">
  /**
   * BilliardsHud.svelte — HTML overlay for the bank-shot pool event.
   *
   * Same shape as the other events (ready → playing → over, shared design-token
   * classes) so the suite reads as one piece. Input is the universal flick: drag
   * to aim the cue (direction + power, with the bank line drawn on the felt),
   * release to strike. Owns its own keyboard for start + name entry.
   */
  import { tweened } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { billiards } from '../game/billiards.svelte';
  import { CREDIT, LINKS } from './marketing';
  import RampLogo from './RampLogo.svelte';

  const shownScore = tweened(0, { duration: 420, easing: cubicOut });
  $effect(() => {
    shownScore.set(billiards.score);
  });
  const scoreText = $derived(Math.round($shownScore).toLocaleString('en-US'));
  const clock = $derived(Math.ceil(billiards.timeLeft));

  const liveBoard = $derived.by(() => {
    const rows = billiards.board.map((e) => ({ ...e, live: false }));
    if (billiards.phase === 'over') {
      rows.push({ name: billiards.nameEntry.trim() || '…', score: billiards.pendingScore, live: true });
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
    if (ev.inputType === 'deleteContentBackward') billiards.key('Backspace');
    else if (ev.data && ev.data.length === 1) billiards.key(ev.data);
    if (ev.target) (ev.target as HTMLInputElement).value = '';
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target instanceof HTMLElement && e.target.classList.contains('hidden-input')) return;
    if (billiards.phase === 'playing') {
      if (e.repeat) return;
      const shots: Record<string, [number, number]> = {
        ArrowLeft: [-110, -190],
        ArrowRight: [110, -190],
        ArrowUp: [0, -220],
        ArrowDown: [0, -145],
        ' ': [0, -190],
        Enter: [0, -190],
      };
      const shot = shots[e.key];
      if (!shot) return;
      e.preventDefault();
      billiards.aimStart();
      billiards.aimMove(shot[0], shot[1]);
      billiards.aimEnd();
      return;
    }
    if (e.key === 'Enter' || e.key === 'Backspace' || e.key === ' ' || e.key.length === 1) {
      e.preventDefault();
      billiards.key(e.key);
    }
  }

  let flickFrom: { x: number; y: number } | null = null;
  function onFlickDown(e: PointerEvent) {
    flickFrom = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    billiards.aimStart();
  }
  function onFlickMove(e: PointerEvent) {
    if (!flickFrom) return;
    billiards.aimMove(e.clientX - flickFrom.x, e.clientY - flickFrom.y);
  }
  function onFlickUp() {
    if (!flickFrom) return;
    flickFrom = null;
    billiards.aimEnd();
  }
  function onFlickCancel() {
    flickFrom = null;
    billiards.aimCancel();
  }

  const flashCopy = $derived.by(() => {
    const f = billiards.feedback;
    if (!f) return null;
    if (f.gained === 0) return { name: 'scratch', c: 'var(--pink)', miss: true };
    if (f.money) return { name: 'yield!', c: '#ffcf3a', miss: false };
    if (f.banked) return { name: 'bank!', c: 'var(--lime)', miss: false };
    return { name: 'potted', c: '#1f7a4d', miss: false };
  });
</script>

<svelte:window onkeydown={onKeydown} />

{#if billiards.phase === 'playing'}
  <header class="hud-top">
    <div class="brand"><RampLogo size={24} /><span class="brand-tag">pool</span></div>
    <div class="stats">
      <div class="stat"><span class="stat-k">score</span><span class="stat-v">{scoreText}</span></div>
      <div class="stat combo" class:hot={billiards.combo > 1}>
        <span class="stat-k">combo</span><span class="stat-v">×{billiards.multiplier}</span>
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

{#if flashCopy}
  {#key billiards.realClock}
    {#if flashCopy.miss}
      <div class="bail">{flashCopy.name}</div>
    {:else}
      <div class="flash" style:--c={flashCopy.c}>
        <div class="flash-name">{flashCopy.name}</div>
        <div class="flash-pts">+{billiards.feedback?.gained.toLocaleString('en-US')}</div>
      </div>
    {/if}
  {/key}
{/if}

{#if billiards.phase === 'ready'}
  <div class="screen">
    <div class="card">
      <RampLogo size={44} />
      <div class="card-tag">ramp treasury</div>
      <button class="cue" onclick={() => { summonKeyboard(); billiards.start(); }}>
        <span class="cue-key">flick to break</span>
        <span class="cue-sub">press enter</span>
      </button>
      <p class="tagline">read the angle, bank the shot, stack the yield</p>
      <div class="board">
        <div class="board-h">best runs</div>
        {#if billiards.board.length}
          {#each billiards.board.slice(0, 5) as e, i (i + e.name + e.score)}
            <div class="row"><span class="rank">{i + 1}</span><span class="who">{e.name}</span><span class="pts">{e.score.toLocaleString('en-US')}</span></div>
          {/each}
        {:else}
          <div class="board-empty">no runs yet — clear a rack and you're #1, worldwide</div>
        {/if}
      </div>
    </div>
  </div>
{/if}

{#if billiards.phase === 'over'}
  <div class="screen over">
    <div class="card">
      <div class="over-score">{billiards.pendingScore.toLocaleString('en-US')}</div>
      <div class="over-sub">{billiards.madeBoard ? 'you made the board —' : 'name your run —'} type your name</div>
      <button class="name" onclick={summonKeyboard} aria-label="Type your name">
        <span class="name-val">{billiards.nameEntry || ' '}</span><span class="caret"></span>
      </button>
      <div class="board">
        {#each liveBoard as e, i (i + e.name + e.score)}
          <div class="row" class:live={e.live}><span class="rank">{i + 1}</span><span class="who">{e.name}</span><span class="pts">{e.score.toLocaleString('en-US')}</span></div>
        {/each}
      </div>
      <button class="cue small" onclick={() => { summonKeyboard(); billiards.commit(); }}>
        <span class="cue-key">rack again</span>
        <span class="cue-sub">press enter</span>
      </button>
    </div>
  </div>
{/if}

{#if billiards.phase === 'playing'}
  <footer class="dock hoops-dock">
    <div class="hint">
      <span class="hint-arrow" aria-hidden="true">▴</span>
      <span class="hint-text">drag to aim · longer = harder · arrows/space work too</span>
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
  name="rsk-billiards"
  data-lpignore="true"
  data-1p-ignore="true"
  data-form-type="other"
  oninput={onSoftInput}
/>

<a class="markout" href={LINKS.ramp} target="_blank" rel="noopener" aria-label="ramp.com">{CREDIT}</a>
