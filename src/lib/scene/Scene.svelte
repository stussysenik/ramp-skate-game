<script lang="ts">
  /**
   * Scene.svelte — composes the 3D world and owns the single master loop.
   *
   * One `useTask` drives EVERYTHING in order each frame:
   *   1. advance the simulation (motion, trick window, combos, trail)
   *   2. fly the synced chase-cam so it feels glued to the skater (POV-ish)
   *
   * The camera tracks the skater with critically-damped smoothing and banks
   * slightly into the travel direction, plus a speed-reactive FOV punch — so a
   * landed trick gives a satisfying little zoom.
   */
  import { T, useTask } from '@threlte/core';
  import * as THREE from 'three';
  import { game } from '../game/store.svelte';
  import Ramp from './Ramp.svelte';
  import Skater from './Skater.svelte';
  import GhostTrail from './GhostTrail.svelte';
  import Branding from './Branding.svelte';

  let cam = $state<THREE.PerspectiveCamera>();
  let vw = $state(1280);
  let vh = $state(720);
  const camPos = new THREE.Vector3(0, 7.4, 20);
  const look = new THREE.Vector3(0, 5, 0);
  const desired = new THREE.Vector3();
  const compactFrame = $derived(Math.max(0, Math.min(1, ((vh / Math.max(1, vw)) - 1.05) / 0.75)));

  // Critically-damped smoothing toward a moving target.
  function damp(current: THREE.Vector3, goal: THREE.Vector3, lambda: number, dt: number) {
    const f = 1 - Math.exp(-lambda * dt);
    current.lerp(goal, f);
  }

  useTask((delta) => {
    game.update(delta);
    if (!cam) return;
    const dt = Math.min(delta, 1 / 20);
    const { x, y, facing, airing } = game.pose;
    const t = game.clock;

    // Ride-along chase: pan across the bowl *with* the skater and lift into
    // the air on a boost, so the perspective travels with you instead of
    // watching from the stands. Lead a touch into the travel direction and sit
    // behind on Z / above on Y to keep the board and the lip in frame.
    const follow = 0.92 - compactFrame * 0.14;
    desired.set(
      x * follow + facing * 1.8 + Math.sin(t * 0.4) * 0.8,
      7.4 + compactFrame * 1.8 + y * 0.52,
      20 + compactFrame * 9
    );
    damp(camPos, desired, 5.0, dt);
    cam.position.copy(camPos);

    look.set(x * follow + facing * 0.8, 3.6 + compactFrame * 0.6 + y * 0.55, 0);
    cam.lookAt(look);

    // Gentle speed-reactive FOV punch during the air, plus a little lens
    // breathing as we sink into slow-mo, for a touch more drama.
    const targetFov = (airing ? 48 : 45) + compactFrame * 6 + game.slowmo * 2.5;
    cam.fov += (targetFov - cam.fov) * (1 - Math.exp(-5 * dt));
    // Whisper of bank into the turn.
    cam.rotation.z += (facing * -0.025 - cam.rotation.z) * (1 - Math.exp(-4 * dt));

    // Screen-shake on landings + bails. Driven in *real* time (game.realClock)
    // so the jolt still reads crisply even while the sim is in bullet-time.
    const sh = game.shake;
    if (sh > 0.001) {
      const k = sh * sh; // ease so small impulses stay subtle
      const rt = game.realClock;
      cam.rotation.z += Math.sin(rt * 96) * k * 0.05;
      cam.rotation.x += Math.sin(rt * 71 + 1.7) * k * 0.035;
      cam.rotation.y += Math.cos(rt * 83) * k * 0.03;
    }
    cam.updateProjectionMatrix();
  });
</script>

<svelte:window bind:innerWidth={vw} bind:innerHeight={vh} />

<T.PerspectiveCamera bind:ref={cam} makeDefault fov={45} position={[0, 7.4, 20]} />

<!-- Bright daytime sky + soft light fog tuned to the light theme. -->
<T.Color attach="background" args={['#dfeaff']} />
<T.FogExp2 attach="fog" args={['#e7f0ff', 0.009]} />

<!-- Punchy, sunny lighting for the poster-paint look. -->
<T.AmbientLight intensity={1.05} color="#ffffff" />
<T.HemisphereLight intensity={0.9} color="#fff7e6" groundColor="#bcd0ff" />
<T.DirectionalLight
  position={[12, 26, 16]}
  intensity={2.1}
  color="#fff4e0"
  castShadow
  shadow.mapSize.width={2048}
  shadow.mapSize.height={2048}
  shadow.camera.near={1}
  shadow.camera.far={90}
  shadow.camera.left={-32}
  shadow.camera.right={32}
  shadow.camera.top={32}
  shadow.camera.bottom={-32}
  shadow.bias={-0.0004}
/>
<T.PointLight position={[-16, 7, 9]} intensity={90} color="#ff3d8b" distance={60} />
<T.PointLight position={[16, 7, 9]} intensity={80} color="#14e0e0" distance={60} />

<Ramp />
<Skater />
<GhostTrail />
<Branding />

<!-- Soft ground plane to catch the shadow under the bowl. -->
<T.Mesh position={[0, -3.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
  <T.PlaneGeometry args={[400, 400]} />
  <T.MeshStandardMaterial color="#cfe0ff" roughness={1} />
</T.Mesh>
