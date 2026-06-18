<script lang="ts">
  /**
   * App.svelte — the root. Stacks the WebGL canvas under the HTML HUD and wires
   * up the physical keyboard. Soft-keyboard input is handled inside the HUD's
   * hidden field (see Hud.svelte), so here we only forward *physical* key
   * presses, ignoring events that originate from that field to avoid double
   * counting.
   */
  import { Canvas } from '@threlte/core';
  import * as THREE from 'three';
  import Scene from './lib/scene/Scene.svelte';
  import Hud from './lib/ui/Hud.svelte';
  import { game } from './lib/game/store.svelte';

  const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio : 1);

  function onKeydown(e: KeyboardEvent) {
    // Let the HUD's hidden input own its own keystrokes.
    if (e.target instanceof HTMLElement && e.target.classList.contains('hidden-input')) return;
    // Don't hijack browser shortcuts.
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Backspace' || e.key.length === 1) e.preventDefault();
    game.type(e.key);
  }
</script>

<svelte:window onkeydown={onKeydown} />

<main class="stage">
  <Canvas {dpr} toneMapping={THREE.ACESFilmicToneMapping} shadows renderMode="always">
    <Scene />
  </Canvas>

  <div class="overlay">
    <Hud />
  </div>

  <!-- Vignette to sell the "campaign reel" look. -->
  <div class="vignette" aria-hidden="true"></div>
</main>
