<script lang="ts">
  /**
   * SkateGame.svelte — the skate game as a self-contained arcade cartridge.
   *
   * It owns the skate inputs so the shell doesn't have to: the physical keyboard
   * (always listening) AND a full-surface swipe layer so touch never needs a
   * keyboard — swipe up to land the lit trick. A press on a chip is handled by
   * the chip itself (it sits above this layer), so taps and swipes never fight.
   */
  import { Canvas } from '@threlte/core';
  import * as THREE from 'three';
  import Scene from '../scene/Scene.svelte';
  import Hud from '../ui/Hud.svelte';
  import { game } from '../game/store.svelte';
  import { attachGestures } from '../input/gesture';
  import { arcade } from '../shell/arcade.svelte';

  const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio : 1);

  function onKeydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return; // leave browser shortcuts alone
    if (e.key === 'Escape') { arcade.home(); return; }
    if (e.key === 'Enter' || e.key === 'Backspace' || e.key === ' ' || e.key.length === 1) {
      e.preventDefault();
      game.key(e.key);
    }
  }

  // Full-surface swipe layer: a quick upward flick lands the lit trick.
  function gestures(el: HTMLElement) {
    return { destroy: attachGestures(el, {
      onTap: () => { if (game.phase === 'ready') game.start(); },
      onSwipe: (s) => { if (s.isUpFlick) game.flick(); },
    }) };
  }
</script>

<svelte:window onkeydown={onKeydown} />

<main class="stage">
  <Canvas {dpr} toneMapping={THREE.ACESFilmicToneMapping} shadows renderMode="always">
    <Scene />
  </Canvas>

  <!-- play surface: catches swipes everywhere the HUD isn't a button -->
  <div class="gesture-layer" use:gestures></div>

  <div class="overlay">
    <Hud />
    <button class="arcade-back" onclick={() => arcade.home()} aria-label="Back to arcade">‹ arcade</button>
  </div>
</main>
