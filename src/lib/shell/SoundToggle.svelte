<script lang="ts">
  /**
   * SoundToggle.svelte — the arcade's ONE sound control.
   *
   * Mounted once by the shell, OUTSIDE the per-view transition, so it's the same
   * button in the same place on the home marquee and inside every game — a
   * single, always-accessible mute the whole suite shares. It reflects + flips
   * the persisted `sfx.muted` flag; nothing else touches audio.
   */
  import { sfx } from '../audio/sfx.svelte';
</script>

<button
  class="sound-toggle"
  class:muted={sfx.muted}
  onclick={() => sfx.toggle()}
  aria-pressed={!sfx.muted}
  aria-label={sfx.muted ? 'Turn sound on' : 'Turn sound off'}
  title={sfx.muted ? 'Sound off' : 'Sound on'}
>
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
    {#if sfx.muted}
      <path d="M16 9l5 5M21 9l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" />
    {:else}
      <path d="M16 8.5a4 4 0 0 1 0 7M18.5 6a7.5 7.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" />
    {/if}
  </svg>
</button>

<style>
  .sound-toggle {
    position: fixed;
    left: 16px;
    bottom: 16px;
    z-index: 50;
    display: grid;
    place-items: center;
    width: 46px;
    height: 46px;
    padding: 0;
    border-radius: 14px;
    border: 2px solid var(--ink, #14131a);
    background: var(--card, #fffdf7);
    color: var(--ink, #14131a);
    box-shadow: 3px 3px 0 var(--ink, #14131a);
    cursor: pointer;
    transition: transform 0.08s ease, box-shadow 0.08s ease, background 0.12s ease;
  }
  .sound-toggle:hover { transform: translate(-1px, -1px); box-shadow: 4px 4px 0 var(--ink, #14131a); }
  .sound-toggle:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--ink, #14131a); }
  .sound-toggle.muted { color: #8a8a92; background: #efece4; }
  .sound-toggle:focus-visible { outline: 3px solid #1d8fe1; outline-offset: 2px; }

  @media (prefers-reduced-motion: reduce) {
    .sound-toggle { transition: none; }
  }
</style>
