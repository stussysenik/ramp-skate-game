<script lang="ts">
  /**
   * Scene.svelte — composes the 3D world and owns the single master loop.
   *
   * One `useTask` drives EVERYTHING in deterministic order each frame:
   *   1. advance the game simulation (motion, tricks, combos, trail)
   *   2. fly the cinematic camera to follow the skater
   * Keeping it in one place guarantees the camera reads the freshest pose.
   */
  import { T, useTask } from '@threlte/core';
  import * as THREE from 'three';
  import { game } from '../game/store.svelte';
  import Ramp from './Ramp.svelte';
  import Skater from './Skater.svelte';
  import GhostTrail from './GhostTrail.svelte';
  import Branding from './Branding.svelte';

  let cam = $state<THREE.PerspectiveCamera>();
  const target = new THREE.Vector3();

  useTask((delta) => {
    game.update(delta);
    if (!cam) return;
    const { x, y } = game.pose;
    const t = game.clock;
    // Front-on cinematic framing that sways gently and tracks the skater.
    cam.position.set(
      x * 0.35 + Math.sin(t * 0.25) * 4.5,
      9 + Math.sin(t * 0.4) * 0.7,
      30
    );
    target.set(x * 0.3, 5 + y * 0.2, 0);
    cam.lookAt(target);
  });
</script>

<T.PerspectiveCamera bind:ref={cam} makeDefault fov={42} position={[0, 9, 30]} />

<!-- Background + atmospheric fog tuned to the ink/lime palette. -->
<T.Color attach="background" args={['#07070b']} />
<T.FogExp2 attach="fog" args={['#07070b', 0.012]} />

<!-- Lighting: cool ambient base, a key light, and two Ramp-colored rims. -->
<T.AmbientLight intensity={0.55} color="#9fb4ff" />
<T.HemisphereLight intensity={0.5} color="#cfe8ff" groundColor="#0a0a0f" />
<T.DirectionalLight
  position={[10, 24, 14]}
  intensity={1.5}
  color="#ffffff"
  castShadow
  shadow.mapSize.width={2048}
  shadow.mapSize.height={2048}
  shadow.camera.near={1}
  shadow.camera.far={80}
  shadow.camera.left={-30}
  shadow.camera.right={30}
  shadow.camera.top={30}
  shadow.camera.bottom={-30}
/>
<T.PointLight position={[-16, 6, 8]} intensity={120} color="#d6fb51" distance={60} />
<T.PointLight position={[16, 6, 8]} intensity={90} color="#8be9ff" distance={60} />

<Ramp />
<Skater />
<GhostTrail />
<Branding />

<!-- A large dark floor with a faint grid feel, far below the bowl. -->
<T.Mesh position={[0, -3.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
  <T.PlaneGeometry args={[400, 400]} />
  <T.MeshStandardMaterial color="#050507" roughness={1} />
</T.Mesh>
