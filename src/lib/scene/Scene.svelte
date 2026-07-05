<script lang="ts">
  /**
   * Scene.svelte — composes the skate world and owns its master loop.
   *
   * It mounts the shared 2.5D rig (PosterStage for the environment + the RIG
   * lens for the flattened, locked framing) so skate sits in the SAME house
   * style as hoops, then flies a CALM camera on top: the frame holds the whole
   * bowl (no idle sway, no banking) so the trick word and the chips are always
   * easy to read and reach — the trust a tap-game lives on. The only motion
   * allowed to pop is a tiny, fast-decaying landing kick.
   */
  import { T, useTask } from '@threlte/core';
  import * as THREE from 'three';
  import { game } from '../game/store.svelte';
  import { RIG } from './rig';
  import { CameraDirector, frameDt } from './camera';
  import PosterStage from './PosterStage.svelte';
  import Ramp from './Ramp.svelte';
  import Skater from './Skater.svelte';
  import GhostTrail from './GhostTrail.svelte';
  import Branding from './Branding.svelte';

  // Pulled back + low FOV: the flattened 2.5D lens, with the bowl framing
  // preserved (distance scaled to compensate for the narrower field of view).
  const BASE = { y: 10.5, z: 43 };

  let cam = $state<THREE.PerspectiveCamera>();

  // Calm hold on the 2.5D lens: uniform damping (no idle sway, no banking),
  // a barely-there FOV breath, and a tiny landing/bail kick that decays fast.
  const director = new CameraDirector(
    {
      posLambda: { x: 3.0, y: 3.0, z: 3.0 },
      fovLambda: 4,
      shake: { z: { amp: 0.018, freq: 60 }, x: { amp: 0.014, freq: 52, phase: 1.7 } },
    },
    { pos: { x: 0, y: BASE.y, z: BASE.z }, fov: RIG.fov },
  );

  useTask((delta) => {
    game.update(delta);
    if (!cam) return;
    const dt = frameDt(delta);
    const { x, y, airing } = game.pose;

    const frame = director.step(
      {
        // keep the whole bowl framed, drift a little toward the skater
        pos: { x: x * 0.16, y: BASE.y + y * 0.12, z: BASE.z },
        target: { x: x * 0.14, y: 5.2 + y * 0.16, z: 0 },
        // a hair wider in the air / slow-mo for life, not a zoom rush
        fov: RIG.fov + (airing ? 1.0 : 0) + game.slowmo * 1.0,
        // the kick runs in *real* time so it reads through slow-mo
        shake: game.shake,
        clock: game.realClock,
      },
      dt,
    );

    cam.position.set(frame.pos.x, frame.pos.y, frame.pos.z);
    cam.lookAt(frame.target.x, frame.target.y, frame.target.z);
    // roll rides cleanly on top of the level horizon lookAt just set
    cam.rotation.x += frame.roll.x;
    cam.rotation.z += frame.roll.z;
    cam.fov = frame.fov;
    cam.updateProjectionMatrix();
  });
</script>

<T.PerspectiveCamera bind:ref={cam} makeDefault fov={RIG.fov} position={[0, BASE.y, BASE.z]} />

<!-- Shared 2.5D environment; skate recolours the accent rim lights warm. -->
<PosterStage accentA="#ff3d8b" accentB="#14e0e0" fogDensity={0.006} groundColor="#cfe0ff" />

<Ramp />
<Skater />
<GhostTrail />
<Branding />
