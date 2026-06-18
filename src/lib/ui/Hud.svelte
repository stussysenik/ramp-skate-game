<script lang="ts">
  /**
   * Hud.svelte — the HTML overlay on top of the canvas. This is where the game
   * reads as a *game*: score economy, the typed "ghost-text" trick input, the
   * combo meter, and the tap-friendly trick chips that make it play on mobile.
   *
   * Everything here is a thin reactive view over the `game` store. The HUD
   * never simulates anything — it only displays state and forwards input.
   */
  import { game } from '../game/store.svelte';
  import { TRICKS } from '../game/tricks';
  import RampLogo from './RampLogo.svelte';

  const score = $derived(game.score);
  const flash = $derived(game.flash);
  const buffer = $derived(game.buffer);
  const status = $derived(game.inputStatus);
  const comboFrac = $derived(Math.max(0, Math.min(1, game.comboTimer / 4.5)));

  // Pretty thousands separators for the score.
  const scoreText = $derived(score.toLocaleString('en-US'));

  // A hidden input lets mobile users tap the field to summon the soft keyboard.
  // Soft keyboards don't fire reliable keydown events, so we read InputEvents
  // and forward each character (or backspace) into the same trick parser.
  let hidden: HTMLInputElement | undefined = $state();
  function summonKeyboard() {
    hidden?.focus();
  }
  function onSoftInput(e: Event) {
    const ev = e as InputEvent;
    if (ev.inputType === 'deleteContentBackward') {
      game.type('Backspace');
    } else if (ev.data) {
      for (const ch of ev.data) game.type(ch);
    }
    // Keep the field empty so the next character is a clean diff.
    if (ev.target) (ev.target as HTMLInputElement).value = '';
  }
</script>

<!-- Top bar: brand + tagline (left), score economy (right). -->
<header class="topbar">
  <div class="brand">
    <RampLogo size={30} />
    <div class="brandtext">
      <span class="brandsub">skate</span>
      <span class="brandtag">virtual campaign</span>
    </div>
  </div>

  <div class="economy">
    <div class="score">
      <span class="score-label">SCORE</span>
      <span class="score-value">{scoreText}</span>
    </div>
    <div class="combo" class:hot={game.combo > 1}>
      <span class="combo-mult">×{game.multiplier}</span>
      <div class="combo-bar"><div class="combo-fill" style:width="{comboFrac * 100}%"></div></div>
    </div>
  </div>
</header>

<!-- Center: the big "trick landed!" flash. -->
{#if flash}
  {#key game.landedCount}
    <div class="flash" style:--c={flash.trick.color}>
      <div class="flash-name">{flash.trick.label}</div>
      <div class="flash-points">
        +{flash.gained.toLocaleString('en-US')}
        {#if flash.mult > 1}<span class="flash-mult">×{flash.mult} COMBO</span>{/if}
      </div>
    </div>
  {/key}
{/if}

<!-- Onboarding hint until the first input. -->
{#if !game.started}
  <div class="onboard">
    <div class="onboard-card">
      <h1>Type the trick. Land the air.</h1>
      <p>Use your keyboard to spell a trick — or tap a chip below. Chain them before the combo meter runs out.</p>
      <div class="keys">
        <kbd>o</kbd><kbd>l</kbd><kbd>l</kbd><kbd>i</kbd><kbd>e</kbd>
      </div>
    </div>
  </div>
{/if}

<!-- Bottom: ghost-text input + tappable trick chips. -->
<footer class="dock">
  <button class="ghostbox" class:miss={status === 'miss'} onclick={summonKeyboard} aria-label="Type a trick">
    {#if buffer}
      <span class="ghosttext">{buffer}</span>
    {:else}
      <span class="ghosthint">type a trick…</span>
    {/if}
    <span class="caret"></span>
    <input
      bind:this={hidden}
      class="hidden-input"
      type="text"
      autocomplete="off"
      autocapitalize="none"
      autocorrect="off"
      spellcheck="false"
      inputmode="text"
      aria-hidden="true"
      oninput={onSoftInput}
    />
  </button>

  <div class="chips">
    {#each TRICKS as trick (trick.name)}
      <button
        class="chip tier{trick.tier}"
        style:--c={trick.color}
        onclick={() => game.tap(trick)}
      >
        <span class="chip-name">{trick.label}</span>
        <span class="chip-pts">{trick.points}</span>
      </button>
    {/each}
  </div>
</footer>
