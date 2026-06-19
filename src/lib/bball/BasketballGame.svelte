<script lang="ts">
  /**
   * BasketballGame.svelte — Ramp Hoops as a self-contained 3D arcade cartridge,
   * mirroring SkateGame: a Threlte <Canvas> renders the arena, a full-surface
   * gesture layer turns touch into the shot, and the HTML HUD sits on top.
   *
   * Input is the SAME language as skate — press, drag, release → a vector — so
   * the suite controls consistently and never asks for a keyboard on touch:
   * press the ball, drag to aim (a live arc previews the shot), release to flick
   * it up. Up is power (deeper rack), the angle steers left/right. A physical
   * keyboard still works as a laptop fallback.
   */
  import { Canvas } from '@threlte/core';
  import * as THREE from 'three';
  import HoopsScene from './HoopsScene.svelte';
  import Hud from './Hud.svelte';
  import { hoops } from './store.svelte';
  import { attachGestures } from '../input/gesture';
  import { arcade } from '../shell/arcade.svelte';

  const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio : 1);

  function onKeydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return; // leave browser shortcuts alone
    if (e.key === 'Escape') { arcade.home(); return; }
    if (e.key === 'Enter' || e.key === 'Backspace' || e.key === ' ' || e.key.length === 1) {
      e.preventDefault();
      hoops.key(e.key);
    }
  }

  // Full-surface gesture layer: press to aim, drag for the live arc, release to
  // flick. A tap on the ready card starts the run.
  function gestures(el: HTMLElement) {
    return { destroy: attachGestures(el, {
      onStart: () => {
        if (hoops.phase === 'ready') { hoops.start(); return false; }
        hoops.aimStart();
        return hoops.ballState === 'held';
      },
      onMove: ({ x, y, from }) => hoops.aimMove(x - from.x, y - from.y),
      onSwipe: (s) => hoops.aimEnd(s.dx, s.dy),
      onTap: () => { if (hoops.phase === 'ready') hoops.start(); else hoops.aimCancel(); },
    }) };
  }
</script>

<svelte:window onkeydown={onKeydown} />

<main class="stage">
  <Canvas {dpr} toneMapping={THREE.ACESFilmicToneMapping} shadows renderMode="always">
    <HoopsScene />
  </Canvas>

  <!-- play surface: catches the aim/flick everywhere the HUD isn't a button -->
  <div class="gesture-layer" use:gestures></div>

  <div class="overlay">
    <Hud />
    <button class="arcade-back" onclick={() => arcade.home()} aria-label="Back to arcade">‹ arcade</button>
  </div>
</main>
