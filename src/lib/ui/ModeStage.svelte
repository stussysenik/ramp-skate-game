<script lang="ts">
  /**
   * ModeStage.svelte — the WebGL stage for an active event.
   *
   * This is the ONLY module that imports Threlte's `<Canvas>` and three.js, and
   * it's loaded lazily by `App.svelte` the moment a mode is selected. That keeps
   * the heavy 3D runtime out of the initial picker load entirely — the front door
   * is HTML-only and instant; three.js arrives with the first event you open.
   *
   * It's a thin shell: given an already-loaded Scene + Hud component, it mounts
   * the Scene inside the shared Canvas, overlays the Hud, and renders the
   * persistent "back to olympics" chip.
   */
  import { Canvas } from '@threlte/core';
  import * as THREE from 'three';
  import type { Component } from 'svelte';
  import { OLYMPICS } from './marketing';

  let {
    Scene,
    Hud,
    dpr,
    onback,
  }: { Scene: Component; Hud: Component; dpr: number; onback: () => void } = $props();
</script>

<Canvas {dpr} toneMapping={THREE.ACESFilmicToneMapping} shadows renderMode="always">
  <Scene />
</Canvas>

<div class="overlay">
  <Hud />
</div>

<button class="mode-back" onclick={onback} aria-label="Back to Ramp Olympics">
  ‹ {OLYMPICS.back}
</button>
