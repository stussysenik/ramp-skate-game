<script lang="ts">
  /**
   * BasketballHud.svelte — the HTML overlay for the hoops event.
   *
   * A pure reactive view over the `bball` store, switching on phase exactly like
   * skate's HUD (ready → playing → over) and reusing the shared design-token
   * classes (.hud-top/.stat/.screen/.card/.board/.cue) so the suite is visually
   * one piece. Input is the SAME flick language as skate: a swipe anywhere on
   * the court shoots — harder flick = deeper shot, angle = aim. This mode owns
   * its own keyboard (name entry + start) so it's independent of skate's router.
   */
  import { tweened } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { bball } from '../game/basketball.svelte';
  import { CREDIT, LINKS } from './marketing';
  import RampLogo from './RampLogo.svelte';

  const shownScore = tweened(0, { duration: 420, easing: cubicOut });
  $effect(() => {
    shownScore.set(bball.score);
  });
  const scoreText = $derived(Math.round($shownScore).toLocaleString('en-US'));
  const clock = $derived(Math.ceil(bball.timeLeft));

  const liveBoard = $derived.by(() => {
    const rows = bball.board.map((e) => ({ ...e, live: false }));
    if (bball.phase === 'over') {
      rows.push({ name: bball.nameEntry.trim() || '…', score: bball.pendingScore, live: true });
      rows.sort((a, b) => b.score - a.score);
    }
    return rows.slice(0, 8);
  });

  // Hidden field summons the mobile soft keyboard for name entry on 'over'.
  let hidden: HTMLInputElement | undefined = $state();
  function summonKeyboard() {
    hidden?.focus();
  }
  function onSoftInput(e: Event) {
    const ev = e as InputEvent;
    if (ev.inputType === 'deleteContentBackward') bball.key('Backspace');
    else if (ev.data && ev.data.length === 1) bball.key(ev.data);
    if (ev.target) (ev.target as HTMLInputElement).value = '';
  }

  // This mode owns its hardware keyboard: start on the ready screen, type your
  // name on the over screen. Skate's router ignores non-skate modes, so there's
  // no double-handling.
  function onKeydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target instanceof HTMLElement && e.target.classList.contains('hidden-input')) return;
    if (bball.phase === 'playing') {
      if (e.repeat) return;
      const shots: Record<string, [number, number]> = {
        ArrowLeft: [-90, -185],
        ArrowRight: [90, -185],
        ArrowUp: [0, -205],
        ArrowDown: [0, -150],
        ' ': [0, -185],
        Enter: [0, -185],
      };
      const shot = shots[e.key];
      if (!shot) return;
      e.preventDefault();
      bball.shoot(shot[0], shot[1]);
      return;
    }
    if (e.key === 'Enter' || e.key === 'Backspace' || e.key === ' ' || e.key.length === 1) {
      e.preventDefault();
      bball.key(e.key);
    }
  }

  // Drag to aim, release to shoot: pointerdown starts the aim, pointermove feeds
  // the live trajectory preview, pointerup launches with the final delta.
  let flickFrom: { x: number; y: number } | null = null;
  function onFlickDown(e: PointerEvent) {
    flickFrom = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    bball.aimStart();
  }
  function onFlickMove(e: PointerEvent) {
    if (!flickFrom) return;
    bball.aimMove(e.clientX - flickFrom.x, e.clientY - flickFrom.y);
  }
  function onFlickUp(e: PointerEvent) {
    if (!flickFrom) return;
    const dx = e.clientX - flickFrom.x;
    const dy = e.clientY - flickFrom.y;
    flickFrom = null;
    bball.aimEnd(dx, dy);
  }
  function onFlickCancel() {
    flickFrom = null;
    bball.aimCancel();
  }
</script>

<svelte:window onkeydown={onKeydown} />

<!-- ── top bar: brand · score · combo · clock ──────────────────────────── -->
{#if bball.phase === 'playing'}
  <header class="hud-top">
    <div class="brand"><RampLogo size={24} /><span class="brand-tag">hoops</span></div>
    <div class="stats">
      <div class="stat">
        <span class="stat-k">score</span>
        <span class="stat-v">{scoreText}</span>
      </div>
      <div class="stat combo" class:hot={bball.combo > 1}>
        <span class="stat-k">combo</span>
        <span class="stat-v">×{bball.multiplier}</span>
      </div>
      <div class="stat" class:low={clock <= 10}>
        <span class="stat-k">time</span>
        <span class="stat-v">{clock}</span>
      </div>
    </div>
  </header>
{/if}

<!-- flick field: swipe anywhere on the court to shoot -->
{#if bball.phase === 'playing'}
  <div
    class="flick-field"
    onpointerdown={onFlickDown}
    onpointermove={onFlickMove}
    onpointerup={onFlickUp}
    onpointercancel={onFlickCancel}
    aria-hidden="true"
  ></div>
{/if}

<!-- make / swish / miss feedback -->
{#if bball.feedback}
  {#key bball.shotsTaken}
    {#if bball.feedback.kind === 'miss'}
      <div class="bail">miss</div>
    {:else}
      <div class="flash" style:--c={bball.feedback.money ? '#ffcf3a' : bball.feedback.kind === 'swish' ? 'var(--lime)' : '#f58426'}>
        <div class="flash-name">{bball.feedback.money ? 'money!' : bball.feedback.kind === 'swish' ? 'swish!' : 'bucket'}</div>
        <div class="flash-pts">+{bball.feedback.gained.toLocaleString('en-US')}</div>
      </div>
    {/if}
  {/key}
{/if}

<!-- ── ready screen ─────────────────────────────────────────────────────── -->
{#if bball.phase === 'ready'}
  <div class="screen">
    <div class="card">
      <RampLogo size={44} />
      <div class="card-tag">ramp bill pay</div>
      <button class="cue" onclick={() => { summonKeyboard(); bball.start(); }}>
        <span class="cue-key">flick to shoot</span>
        <span class="cue-sub">press enter</span>
      </button>
      <p class="tagline">nothing but net — every bill paid clean</p>

      <div class="board">
        <div class="board-h">best runs</div>
        {#if bball.board.length}
          {#each bball.board.slice(0, 5) as e, i (i + e.name + e.score)}
            <div class="row">
              <span class="rank">{i + 1}</span>
              <span class="who">{e.name}</span>
              <span class="pts">{e.score.toLocaleString('en-US')}</span>
            </div>
          {/each}
        {:else}
          <div class="board-empty">no runs yet — drain one and you're #1, worldwide</div>
        {/if}
      </div>
    </div>
  </div>
{/if}

<!-- ── run-over screen ──────────────────────────────────────────────────── -->
{#if bball.phase === 'over'}
  <div class="screen over">
    <div class="card">
      <div class="over-score">{bball.pendingScore.toLocaleString('en-US')}</div>
      <div class="over-sub">{bball.madeBoard ? 'you made the board —' : 'name your run —'} type your name</div>

      <button class="name" onclick={summonKeyboard} aria-label="Type your name">
        <span class="name-val">{bball.nameEntry || ' '}</span><span class="caret"></span>
      </button>

      <div class="board">
        {#each liveBoard as e, i (i + e.name + e.score)}
          <div class="row" class:live={e.live}>
            <span class="rank">{i + 1}</span>
            <span class="who">{e.name}</span>
            <span class="pts">{e.score.toLocaleString('en-US')}</span>
          </div>
        {/each}
      </div>

      <button class="cue small" onclick={() => { summonKeyboard(); bball.commit(); }}>
        <span class="cue-key">shoot again</span>
        <span class="cue-sub">press enter</span>
      </button>
    </div>
  </div>
{/if}

<!-- ── playing helper: current spot + how to shoot ──────────────────────── -->
{#if bball.phase === 'playing'}
  {#if bball.ballState === 'held'}
    <div class="spot-tag" class:money={bball.current.money}>
      {bball.current.money ? '★ money ball' : bball.current.label}
    </div>
  {/if}
  <footer class="dock hoops-dock">
    <div class="hint">
      <span class="hint-arrow" aria-hidden="true">▴</span>
      <span class="hint-text">drag to aim · release to shoot · arrows/space work too</span>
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
  name="rsk-bball"
  data-lpignore="true"
  data-1p-ignore="true"
  data-form-type="other"
  oninput={onSoftInput}
/>

<a class="markout" href={LINKS.ramp} target="_blank" rel="noopener" aria-label="ramp.com">{CREDIT}</a>
