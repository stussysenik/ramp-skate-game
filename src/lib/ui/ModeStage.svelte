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
  import { audio } from '../game/audio.svelte';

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

<button
  class="mode-mute"
  onclick={() => audio.toggle()}
  aria-label={audio.muted ? 'Unmute sound' : 'Mute sound'}
  aria-pressed={audio.muted}
>
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
    <path
      d="M4 9v6h4l5 4V5L8 9H4z"
      fill="currentColor"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linejoin="round"
    />
    {#if audio.muted}
      <path d="M17 9l5 6M22 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
    {:else}
      <path
        d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
      />
    {/if}
  </svg>
</button>
