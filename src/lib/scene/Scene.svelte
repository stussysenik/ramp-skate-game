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
  import { RIG, damp, frameDt } from './rig';
  import PosterStage from './PosterStage.svelte';
  import Ramp from './Ramp.svelte';
  import Skater from './Skater.svelte';
  import GhostTrail from './GhostTrail.svelte';
  import Branding from './Branding.svelte';

  // Pulled back + low FOV: the flattened 2.5D lens, with the bowl framing
  // preserved (distance scaled to compensate for the narrower field of view).
  const BASE = { y: 10.5, z: 43 };

  let cam = $state<THREE.PerspectiveCamera>();
  const camPos = new THREE.Vector3(0, BASE.y, BASE.z);
  const look = new THREE.Vector3(0, 5, 0);
  const desired = new THREE.Vector3();

  useTask((delta) => {
    game.update(delta);
    if (!cam) return;
    const dt = frameDt(delta);
    const { x, y, airing } = game.pose;

    // Calm hold on the 2.5D lens: keep the whole bowl framed, drift a little
    // toward the skater. No idle sway, no heading chase, no banking.
    desired.set(x * 0.16, BASE.y + y * 0.12, BASE.z);
    damp(camPos, desired, 3.0, dt);
    cam.position.copy(camPos);

    look.set(x * 0.14, 5.2 + y * 0.16, 0);
    cam.lookAt(look);

    // Barely-there FOV breath: a hair wider in the air / slow-mo for life, not
    // a zoom rush. (lookAt recomputes rotation each frame, so the kick below is
    // added cleanly on top of a level horizon.)
    const targetFov = RIG.fov + (airing ? 1.0 : 0) + game.slowmo * 1.0;
    cam.fov += (targetFov - cam.fov) * (1 - Math.exp(-4 * dt));

    // The one motion allowed to pop: a small landing/bail kick in *real* time
    // (so it reads through slow-mo) that decays fast — the frame settles right
    // back to calm.
    const sh = game.shake;
    if (sh > 0.001) {
      const k = sh * sh; // ease so small impulses stay subtle
      const rt = game.realClock;
      cam.rotation.z += Math.sin(rt * 60) * k * 0.018;
      cam.rotation.x += Math.sin(rt * 52 + 1.7) * k * 0.014;
    }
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
