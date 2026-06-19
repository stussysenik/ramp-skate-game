<script lang="ts">
  /**
   * ModePicker.svelte — the Ramp Olympics front door.
   *
   * A pure view over the mode registry: a grid of event tiles. Registered modes
   * are live and selectable; the rest of the roster shows as quiet locked tiles
   * so the lineup reads as intentional while each event is built. Styling reuses
   * the global design tokens (see app.css `.picker*`) so it sits in the same
   * poster-paint language as the game HUD.
   */
  import type { GameMode } from '../modes/registry';
  import { MODES, UPCOMING } from '../modes/registry';
  import { COPY, OLYMPICS } from './marketing';
  import RampLogo from './RampLogo.svelte';

  let { onpick }: { onpick: (mode: GameMode) => void } = $props();
</script>

<div class="screen picker">
  <div class="picker-card">
    <header class="picker-head">
      <RampLogo size={40} />
      <div class="card-tag">{OLYMPICS.tag}</div>
      <h1 class="picker-title">{OLYMPICS.title}</h1>
      <p class="picker-sub">{OLYMPICS.sub}</p>
    </header>

    <div class="picker-grid">
      {#each MODES as mode (mode.id)}
        <button class="tile" style:--c={mode.accent} onclick={() => onpick(mode)}>
          <span class="tile-chip" aria-hidden="true">{mode.glyph}</span>
          <span class="tile-body">
            <span class="tile-name">{mode.label}</span>
            <span class="tile-product">{mode.product}</span>
          </span>
          <span class="tile-go" aria-hidden="true">→</span>
        </button>
      {/each}

      {#each UPCOMING as event (event.label)}
        <div class="tile locked" style:--c={event.accent} aria-disabled="true">
          <span class="tile-chip" aria-hidden="true">{event.glyph}</span>
          <span class="tile-body">
            <span class="tile-name">{event.label}</span>
            <span class="tile-product">{event.product}</span>
          </span>
          <span class="tile-soon">{OLYMPICS.soon}</span>
        </div>
      {/each}
    </div>

    <div class="credit">{COPY.by}</div>
  </div>
</div>
