<script lang="ts">
  /**
   * Hud.svelte — the HTML game UI layered over the WebGL canvas.
   *
   * It's a pure reactive *view* over the `game` store (it never simulates) and
   * it switches on `game.phase`:
   *   · ready   → start screen: the mark, "press enter to skate", the board
   *   · playing → the live loop: score / combo / lives, the timed trick prompt,
   *               landed + bail stickers, and the always-visible touch controls
   *   · over    → run-over screen: type your name, see where you land on the board
   *
   * MOBILE: the trick chips ARE the controls — big, tappable, always on screen —
   * and an animated "tap a move" arrow points right at them so there's never a
   * hidden gesture to discover. A hidden field summons the soft keyboard for
   * players who'd rather type.
   */
  import { tweened } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { game } from '../game/store.svelte';
  import { HERO_TRICKS } from '../game/tricks';
  import { GLYPH_FOR_TRICK, resolveFlick } from '../game/gestures';
  import { COPY, CREDIT, LINKS } from './marketing';
  import RampLogo from './RampLogo.svelte';

  // Score counts up smoothly instead of snapping — small, satisfying detail.
  const shownScore = tweened(0, { duration: 450, easing: cubicOut });
  $effect(() => {
    shownScore.set(game.score);
  });
  const scoreText = $derived(Math.round($shownScore).toLocaleString('en-US'));

  // The board with the in-progress run spliced in at its live rank (on 'over').
  const liveBoard = $derived.by(() => {
    const rows = game.board.map((e) => ({ ...e, live: false }));
    if (game.phase === 'over') {
      const entry = { name: game.nameEntry.trim() || '…', score: game.pendingScore, live: true };
      rows.push(entry);
      rows.sort((a, b) => b.score - a.score);
    }
    return rows.slice(0, 8);
  });

  // Hidden field summons the mobile soft keyboard; we forward its InputEvents
  // into the same router (soft keyboards don't fire reliable keydowns).
  let hidden: HTMLInputElement | undefined = $state();
  function summonKeyboard() {
    hidden?.focus();
  }
  function onSoftInput(e: Event) {
    const ev = e as InputEvent;
    if (ev.inputType === 'deleteContentBackward') {
      game.key('Backspace');
    } else if (ev.data && ev.data.length === 1) {
      game.key(ev.data);
    }
    if (ev.target) (ev.target as HTMLInputElement).value = '';
  }

  // Touch plays as a timing game: when the window names a target trick (with its
  // flick glyph) you must flick THAT gesture in time. Detect a coarse (touch)
  // pointer once and tell the store, so it picks gesture-performable targets and
  // routes flicks through the timing match. Desktop keeps the keyboard loop.
  $effect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      game.gestureMode = window.matchMedia('(pointer: coarse)').matches;
    }
  });

  // Flick input: a directional swipe is matched against the open window's target
  // (right gesture, right time = land; wrong = bail). A pure tap (no travel) is
  // ignored so a stray touch never bails. Lives below the dock/prompt in z-order,
  // so an actual chip tap always wins over a flick.
  let flickFrom: { x: number; y: number } | null = null;
  function onFlickDown(e: PointerEvent) {
    flickFrom = { x: e.clientX, y: e.clientY };
  }
  function onFlickUp(e: PointerEvent) {
    if (!flickFrom) return;
    const dx = e.clientX - flickFrom.x;
    const dy = e.clientY - flickFrom.y;
    flickFrom = null;
    const flick = resolveFlick(dx, dy);
    if (flick.tap) return; //  a stationary tap isn't a committed gesture
    game.attempt(flick.trick);
  }
</script>

<!-- ── top bar: brand · score · combo · lives (playing) ────────────────── -->
{#if game.phase === 'playing'}
  <header class="hud-top">
    <div class="brand"><RampLogo size={24} /><span class="brand-tag">skate</span></div>
    <div class="stats">
      <div class="stat">
        <span class="stat-k">score</span>
        <span class="stat-v">{scoreText}</span>
      </div>
      <div class="stat combo" class:hot={game.combo > 1}>
        <span class="stat-k">combo</span>
        <span class="stat-v">×{game.multiplier}</span>
      </div>
      <div class="stat lives" aria-label="{game.lives} lives left">
        <span class="stat-k">lives</span>
        <span class="pips">
          {#each { length: 3 } as _, i (i)}
            <span class="pip" class:out={i >= game.lives}></span>
          {/each}
        </span>
      </div>
    </div>
  </header>
{/if}

<!-- ── flick field: swipe anywhere on the deck to pop a trick ───────────── -->
{#if game.phase === 'playing'}
  <div
    class="flick-field"
    onpointerdown={onFlickDown}
    onpointerup={onFlickUp}
    onpointercancel={() => (flickFrom = null)}
    aria-hidden="true"
  ></div>
{/if}

<!-- ── center: the timed trick prompt — flick the glyph (touch) or type it ─ -->
{#if game.phase === 'playing' && game.windowOpen && game.target}
  <div class="prompt" class:shake={game.inputStatus === 'miss'} style:--c={game.target.color}>
    {#if game.gestureMode}
      <div class="prompt-tag">flick it</div>
      <div class="prompt-word">
        <span class="prompt-glyph" aria-hidden="true">{GLYPH_FOR_TRICK.get(game.target.name)}</span>
        <span class="rest">{game.target.label}</span>
      </div>
    {:else}
      <div class="prompt-tag">type it</div>
      <div class="prompt-word">
        <span class="hit">{game.typed}</span><span class="rest">{game.rest}</span>
      </div>
    {/if}
    <div class="prompt-bar"><div class="prompt-fill" style:transform="scaleX({game.windowFrac})"></div></div>
  </div>
{/if}

<!-- landed sticker -->
{#if game.flash}
  {#key game.landed}
    <div class="flash" style:--c={game.flash.trick.color}>
      <div class="flash-name">{game.flash.trick.label}</div>
      <div class="flash-pts">
        +{game.flash.gained.toLocaleString('en-US')}{#if game.flash.mult > 1}<span class="flash-x"> ×{game.flash.mult}</span>{/if}
      </div>
    </div>
  {/key}
{/if}

<!-- bail sticker -->
{#if game.bail}
  <div class="bail">bail</div>
{/if}

<!-- ── start screen ─────────────────────────────────────────────────────── -->
{#if game.phase === 'ready'}
  <div class="screen">
    <div class="card">
      <RampLogo size={44} />
      <button class="cue" onclick={() => { summonKeyboard(); game.start(); }}>
        <span class="cue-key">{COPY.start}</span>
        <span class="cue-sub">{COPY.cue}</span>
      </button>
      <p class="tagline">{COPY.tagline}</p>

      <div class="board">
        <div class="board-h">best runs</div>
        {#if game.board.length}
          {#each game.board.slice(0, 5) as e, i (i + e.name + e.score)}
            <div class="row">
              <span class="rank">{i + 1}</span>
              <span class="who">{e.name}</span>
              <span class="pts">{e.score.toLocaleString('en-US')}</span>
            </div>
          {/each}
        {:else}
          <div class="board-empty">no runs yet — land one and you're #1, worldwide</div>
        {/if}
      </div>
    </div>
  </div>
{/if}

<!-- ── run-over screen: type your name, land on the board ──────────────── -->
{#if game.phase === 'over'}
  <div class="screen over">
    <div class="card">
      <div class="over-score">{game.pendingScore.toLocaleString('en-US')}</div>
      <div class="over-sub">{game.madeBoard ? 'you made the board —' : 'name your run —'} type your name</div>

      <button class="name" onclick={summonKeyboard} aria-label="Type your name">
        <span class="name-val">{game.nameEntry || ' '}</span><span class="caret"></span>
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

      <button class="cue small" onclick={() => { summonKeyboard(); game.commit(); }}>
        <span class="cue-key">{COPY.again}</span>
        <span class="cue-sub">{COPY.cue}</span>
      </button>
    </div>
  </div>
{/if}

<!-- ── always-visible touch controls (the trick chips) ─────────────────── -->
{#if game.phase === 'playing'}
  <footer class="dock">
    <button class="hint" onclick={summonKeyboard} aria-label="Show the keyboard to type a trick">
      <span class="hint-arrow" aria-hidden="true">▾</span>
      <span class="hint-text">flick the deck · tap a chip · or type</span>
      <span class="hint-arrow" aria-hidden="true">▾</span>
    </button>
    <div class="chips">
      {#each HERO_TRICKS as trick (trick.name)}
        <button
          class="chip"
          class:armed={game.target === trick}
          style:--c={trick.color}
          onclick={() => game.attempt(trick)}
        >
          <span class="chip-name">{trick.label}</span>
          <span class="chip-meta">
            {#if GLYPH_FOR_TRICK.get(trick.name)}
              <span class="chip-flick" aria-hidden="true">{GLYPH_FOR_TRICK.get(trick.name)}</span>
            {/if}
            <span class="chip-pts">{trick.points}</span>
          </span>
        </button>
      {/each}
    </div>
  </footer>
{/if}

<!-- hidden field (always present): summons the mobile soft keyboard for both
     trick-typing and name entry; its keystrokes route through game.key -->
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
  aria-label="type a trick"
  name="rsk-trick"
  data-lpignore="true"
  data-1p-ignore="true"
  data-form-type="other"
  oninput={onSoftInput}
/>

<!-- quiet corner mark: Ramp is the vibe, not the pitch -->
<a class="markout" href={LINKS.ramp} target="_blank" rel="noopener" aria-label="ramp.com">{CREDIT}</a>
