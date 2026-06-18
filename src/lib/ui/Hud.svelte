<script lang="ts">
  /**
   * Hud.svelte — the mobile-first game UI layered over the canvas.
   *
   * It does three jobs:
   *   1. THE LOOP — show the timed trick prompt (the target word you race to
   *      type, with a depleting timer) plus score/combo, landed flashes, bails.
   *   2. CASUAL INPUT — tappable trick chips so it plays with no keyboard.
   *   3. THE CAMPAIGN — a persistent CTA bar + an in-game "shop" of Ramp value
   *      props, every button linking out to demo / card / careers.
   *
   * The HUD never simulates; it's a reactive view over the `game` store.
   */
  import { game } from '../game/store.svelte';
  import { TRICKS } from '../game/tricks';
  import { CAMPAIGN, LINKS, SHOP } from './marketing';
  import RampLogo from './RampLogo.svelte';

  const scoreText = $derived(game.score.toLocaleString('en-US'));
  let showShop = $state(false);

  // Hidden field summons the mobile soft keyboard; we forward its InputEvents
  // into the same trick parser (soft keyboards don't fire reliable keydowns).
  let hidden: HTMLInputElement | undefined = $state();
  function summonKeyboard() {
    hidden?.focus();
  }
  function onSoftInput(e: Event) {
    const ev = e as InputEvent;
    if (ev.inputType === 'deleteContentBackward') {
      game.type('Backspace');
    } else if (ev.data && ev.data.length === 1) {
      // Only single-character insertions are real keystrokes; multi-char
      // insertions are browser autofill / paste and are ignored.
      game.type(ev.data);
    }
    if (ev.target) (ev.target as HTMLInputElement).value = '';
  }
</script>

<!-- ── top: brand + score/combo (single-line, tabular) ─────────────────── -->
<header class="hud-top">
  <div class="brand"><RampLogo size={26} /><span class="brand-tag">skate</span></div>
  <div class="stats">
    <div class="stat">
      <span class="stat-k">SCORE</span>
      <span class="stat-v">{scoreText}</span>
    </div>
    <div class="stat combo" class:hot={game.combo > 1}>
      <span class="stat-k">COMBO</span>
      <span class="stat-v">×{game.multiplier}</span>
    </div>
  </div>
</header>

<!-- ── center: the timed trick prompt (ride the ghost-trail, type the word) ─ -->
{#if game.started && game.windowOpen && game.target}
  <div class="prompt" style:--c={game.target.color}>
    <div class="prompt-tag">RIDE THE TRAIL — TYPE IT</div>
    <div class="prompt-word">
      <span class="hit">{game.typed}</span><span class="miss">{game.rest}</span>
    </div>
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
  <div class="bail">BAILED!</div>
{/if}

<!-- ── start / hook overlay ────────────────────────────────────────────── -->
{#if !game.started}
  <div class="start">
    <div class="start-card">
      <RampLogo size={40} />
      <h1>{CAMPAIGN.hook}</h1>
      <p>{CAMPAIGN.sub}</p>
      <div class="start-how">A trick rides the trail at every lip. <b>Type it</b> before you land — or tap a chip. Chain combos. Don't bail.</div>
      <button class="btn btn-primary" onclick={summonKeyboard}>Tap to skate ▸</button>
      <a class="start-demo" href={LINKS.demo} target="_blank" rel="noopener">or schedule a Ramp demo →</a>
    </div>
  </div>
{/if}

<!-- ── bottom dock: input + chips + campaign bar ───────────────────────── -->
<footer class="dock">
  <button class="ghostbox" onclick={summonKeyboard} aria-label="Type the trick">
    <span class="ghost-hint">tap &amp; type the trick</span>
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
      name="rsk-trick"
      data-lpignore="true"
      data-1p-ignore="true"
      data-form-type="other"
      oninput={onSoftInput}
    />
  </button>

  <div class="chips">
    {#each TRICKS as trick (trick.name)}
      <button class="chip" class:armed={game.target === trick} style:--c={trick.color} onclick={() => game.tap(trick)}>
        <span class="chip-name">{trick.label}</span>
        <span class="chip-pts">{trick.points}</span>
      </button>
    {/each}
  </div>

  <div class="cta">
    <span class="cta-hook">{CAMPAIGN.hook}</span>
    <div class="cta-actions">
      <a class="btn btn-ghost" href={LINKS.demo} target="_blank" rel="noopener">Schedule a demo</a>
      <button class="btn btn-primary" onclick={() => (showShop = true)}>🛒 Shop</button>
    </div>
  </div>
</footer>

<!-- ── in-game shop: Ramp value props as power-ups ─────────────────────── -->
{#if showShop}
  <div
    class="sheet-scrim"
    role="button"
    tabindex="0"
    aria-label="Close shop"
    onclick={() => (showShop = false)}
    onkeydown={(e) => e.key === 'Escape' && (showShop = false)}
  >
    <div
      class="sheet"
      role="dialog"
      aria-label="Ramp shop"
      tabindex="-1"
      onclick={(e) => e.stopPropagation()}
      onkeydown={() => {}}
    >
      <div class="sheet-head">
        <div>
          <div class="sheet-title">RAMP POWER-UPS</div>
          <div class="sheet-sub">Real perks. Equip them off the ramp.</div>
        </div>
        <button class="sheet-x" onclick={() => (showShop = false)} aria-label="Close">✕</button>
      </div>

      <div class="shop-grid">
        {#each SHOP as item (item.title)}
          <a class="shop-item" style:--c={item.color} href={item.href} target="_blank" rel="noopener">
            <span class="shop-icon">{item.icon}</span>
            <span class="shop-text">
              <span class="shop-name">{item.title}</span>
              <span class="shop-blurb">{item.blurb}</span>
            </span>
            <span class="shop-buy"><span class="shop-price">{item.price}</span><span class="shop-cta">{item.cta} ▸</span></span>
          </a>
        {/each}
      </div>

      <div class="sheet-foot">
        <a class="btn btn-primary wide" href={LINKS.demo} target="_blank" rel="noopener">Get hooked — schedule a demo</a>
        <a class="sheet-careers" href={LINKS.careers} target="_blank" rel="noopener">psst — Ramp is hiring designers →</a>
      </div>
    </div>
  </div>
{/if}
