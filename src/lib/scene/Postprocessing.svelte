<script lang="ts">
  /**
   * Postprocessing.svelte — takes over rendering so the frame passes through an
   * EffectComposer instead of a plain render. Two passes stacked on the scene:
   *
   *   1. AfterimagePass  — frame-to-frame persistence. On our light scene the
   *      `max` blend only catches the bright/emissive bits (the neon trail, the
   *      lit helmet), so fast motion leaves real, tasteful motion-blur streaks
   *      without muddying the matte ramp.
   *   2. cinematic ShaderPass — radial blur + chromatic aberration + vignette +
   *      grain, all dialled by the game's slow-mo amount (see cinematic.ts).
   *
   * Renders nothing itself; it just reconfigures Threlte's loop. We disable
   * Threlte's auto-render on mount and drive `composer.render()` from a task in
   * the render stage, restoring the default on teardown.
   */
  import { useThrelte, useTask } from '@threlte/core';
  import { onMount } from 'svelte';
  import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
  import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
  import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
  import { AfterimagePass } from 'three/examples/jsm/postprocessing/AfterimagePass.js';
  import { game } from '../game/store.svelte';
  import { cinematicShader } from './cinematic';

  const { renderer, scene, camera, size, autoRender, renderStage } = useThrelte();

  const composer = new EffectComposer(renderer);
  const afterimage = new AfterimagePass(0.42);
  const cinematic = new ShaderPass(cinematicShader());
  let built = false;

  function applySize() {
    const { width, height } = size.current;
    composer.setSize(width, height);
    composer.setPixelRatio(renderer.getPixelRatio());
    cinematic.uniforms.uResolution.value = [
      width * renderer.getPixelRatio(),
      height * renderer.getPixelRatio(),
    ];
  }

  onMount(() => {
    const prev = autoRender.current;
    autoRender.set(false);
    const unsub = size.subscribe(() => built && applySize());
    return () => {
      autoRender.set(prev);
      unsub();
      composer.dispose?.();
    };
  });

  useTask(
    (delta) => {
      const cam = camera.current;
      if (!cam) return;
      if (!built) {
        // Build once the default camera exists (it binds during first render).
        composer.addPass(new RenderPass(scene, cam));
        composer.addPass(afterimage);
        composer.addPass(cinematic);
        applySize();
        built = true;
      }
      cinematic.uniforms.uIntensity.value = game.slowmo;
      cinematic.uniforms.uTime.value = game.realClock;
      composer.render(delta);
    },
    { stage: renderStage, autoInvalidate: false }
  );
</script>
