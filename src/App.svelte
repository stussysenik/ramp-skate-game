<script lang="ts">
  /**
   * App.svelte — the root. Stacks the WebGL canvas under the HTML HUD and owns
   * the physical keyboard.
   *
   * INPUT PHILOSOPHY: the game is *always listening*. There is no "click here to
   * focus" step — every physical keystroke on the window is routed straight into
   * the game's single `key()` entry point, which decides what it means based on
   * the phase (start → play → type your name). The HUD's hidden field exists
   * only to summon the mobile soft-keyboard; its keystrokes are ignored here to
   * avoid double-counting (they flow through the HUD's own input handler).
   */
  import { Canvas } from '@threlte/core';
  import * as THREE from 'three';
  import Scene from './lib/scene/Scene.svelte';
  import Hud from './lib/ui/Hud.svelte';
  import { game } from './lib/game/store.svelte';

  const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio : 1);

  function onKeydown(e: KeyboardEvent) {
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

<main class="stage">
  <Canvas {dpr} autoRender={false} toneMapping={THREE.ACESFilmicToneMapping} shadows renderMode="always">
    <Scene />
  </Canvas>

  <div class="overlay">
    <Hud />
  </div>
</main>
