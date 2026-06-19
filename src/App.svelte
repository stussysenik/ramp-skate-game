<script lang="ts">
  /**
   * App.svelte — the root + Ramp Olympics router.
   *
   * The app opens on the Olympics picker. Selecting an event mounts ONLY that
   * mode's Scene (inside the shared WebGL `<Canvas>`) and Hud (the HTML overlay);
   * every other mode stays unmounted, not hidden — so mobile only ever pays for
   * the active scene. A persistent "back to olympics" chip returns to the picker.
   *
   * INPUT PHILOSOPHY (skate): the game is *always listening*. There is no "click
   * here to focus" step — every physical keystroke on the window is routed
   * straight into skate's single `key()` entry point, which decides what it means
   * based on the phase (start → play → type your name). The HUD's hidden field
   * exists only to summon the mobile soft-keyboard; its keystrokes are ignored
   * here to avoid double-counting (they flow through the HUD's own input handler).
   * The hardware-keyboard route is gated to skate — future modes own their input.
   */
  import { Canvas } from '@threlte/core';
  import * as THREE from 'three';
  import { game } from './lib/game/store.svelte';
  import type { GameMode } from './lib/modes/registry';
  import ModePicker from './lib/ui/ModePicker.svelte';
  import { OLYMPICS } from './lib/ui/marketing';

  const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio : 1);

  let activeMode = $state<GameMode | null>(null);

  function onKeydown(e: KeyboardEvent) {
    // Hardware keyboard is the skate input path; other modes own their own input.
    if (activeMode?.id !== 'skate') return;
    // Let the HUD's hidden input own its own keystrokes (soft keyboard path).
    if (e.target instanceof HTMLElement && e.target.classList.contains('hidden-input')) return;
    // Don't hijack browser shortcuts.
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Enter' || e.key === 'Backspace' || e.key === ' ' || e.key.length === 1) {
      e.preventDefault();
      game.key(e.key);
    }
  }
</script>

<svelte:window onkeydown={onKeydown} />

<main class="stage" class:in-mode={activeMode}>
  {#if activeMode}
    {@const Scene = activeMode.Scene}
    {@const Hud = activeMode.Hud}
    <Canvas {dpr} toneMapping={THREE.ACESFilmicToneMapping} shadows renderMode="always">
      <Scene />
    </Canvas>

    <div class="overlay">
      <Hud />
    </div>

    <button class="mode-back" onclick={() => (activeMode = null)} aria-label="Back to Ramp Olympics">
      ‹ {OLYMPICS.back}
    </button>
  {:else}
    <ModePicker onpick={(mode) => (activeMode = mode)} />
  {/if}
</main>
