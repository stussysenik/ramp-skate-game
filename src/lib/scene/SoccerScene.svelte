<script lang="ts">
  /**
   * SoccerScene.svelte — the 3D pitch for the bent-free-kick event.
   *
   * The goal is bolted to the pitch (fixed), so the camera is a fixed ¾ view
   * from behind the kicker, offset off the firing axis so the curve reads as a
   * bend (shotCamera preset). The ball sits in the foreground; the goal mouth is
   * framed beyond, with the keeper sliding the line. The bent trajectory (guide +
   * live preview) draws in the air. Travel signage sits behind the goal, never
   * over the ball, goal, or aim arc.
   */
  import { T, useTask } from '@threlte/core';
  import * as THREE from 'three';
  import { soccer, BALL_R, GOAL_Z, GOAL_HW, GOAL_H } from '../game/soccer.svelte';
  import { SOCCER_SHOT_CAM, applyCameraShake, frameShotCam } from './shotCamera';
  import { makeProductBillboard } from './logoTexture';

  const adTex = makeProductBillboard('travel', '#1d6fb8'); // Travel blue
  const ORANGE = '#f58426';
  const BLUE = '#1d6fb8';
  const POST = '#fbfbf7';

  let cam = $state<THREE.PerspectiveCamera>();
  let vw = $state(1280);
  let vh = $state(720);
  const shotCam = $derived(frameShotCam(SOCCER_SHOT_CAM, { width: vw, height: vh }));
  const lookAt = $derived(new THREE.Vector3(...shotCam.lookAt));
  let flow = $state(0);

  useTask((delta) => {
    soccer.update(delta);
    flow += Math.min(delta, 1 / 20);
    if (!cam) return;
    cam.lookAt(lookAt);
    applyCameraShake(cam, soccer.shake, soccer.realClock);
  });

  function guideGlow(i: number) {
    const fade = Math.max(0.14, 0.5 - i * 0.014);
    return fade * (0.55 + 0.55 * (0.5 + 0.5 * Math.sin(flow * 4 - i * 0.6)));
  }
</script>

<svelte:window bind:innerWidth={vw} bind:innerHeight={vh} />

<T.PerspectiveCamera bind:ref={cam} makeDefault fov={shotCam.fov} position={shotCam.position} />

<T.Color attach="background" args={['#dfeaff']} />
<T.FogExp2 attach="fog" args={['#e7f0ff', 0.008]} />
<T.AmbientLight intensity={1.05} color="#ffffff" />
<T.HemisphereLight intensity={0.9} color="#fff7e6" groundColor="#a9d18e" />
<T.DirectionalLight
  position={[8, 22, 12]}
  intensity={2.0}
  color="#fff4e0"
  castShadow
  shadow.mapSize.width={2048}
  shadow.mapSize.height={2048}
  shadow.camera.near={1}
  shadow.camera.far={90}
  shadow.camera.left={-30}
  shadow.camera.right={30}
  shadow.camera.top={30}
  shadow.camera.bottom={-30}
  shadow.bias={-0.0004}
/>

<!-- ── pitch + mowed stripes ─────────────────────────────────────────────── -->
<T.Mesh position={[0, 0, -6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
  <T.PlaneGeometry args={[80, 80]} />
  <T.MeshStandardMaterial color="#3f9a4e" roughness={0.95} />
</T.Mesh>
{#each [-12, -8, -4, 0] as zb (zb)}
  <T.Mesh position={[0, 0.01, zb]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <T.PlaneGeometry args={[80, 2]} />
    <T.MeshStandardMaterial color="#379146" roughness={1} />
  </T.Mesh>
{/each}
<!-- goal-line + box accents (Knicks blue) -->
<T.Mesh position={[0, 0.02, GOAL_Z]} rotation={[-Math.PI / 2, 0, 0]}>
  <T.PlaneGeometry args={[GOAL_HW * 4, 0.12]} />
  <T.MeshStandardMaterial color="#eef4ff" roughness={1} />
</T.Mesh>

<!-- ── the goal: posts, crossbar, net (fixed) ────────────────────────────── -->
{#each [-GOAL_HW, GOAL_HW] as px (px)}
  <T.Mesh position={[px, GOAL_H / 2, GOAL_Z]} castShadow>
    <T.CylinderGeometry args={[0.1, 0.1, GOAL_H, 12]} />
    <T.MeshStandardMaterial color={POST} roughness={0.5} />
  </T.Mesh>
{/each}
<T.Mesh position={[0, GOAL_H, GOAL_Z]} rotation={[0, 0, Math.PI / 2]} castShadow>
  <T.CylinderGeometry args={[0.1, 0.1, GOAL_HW * 2, 12]} />
  <T.MeshStandardMaterial color={POST} roughness={0.5} />
</T.Mesh>
<!-- net: a translucent back + roof -->
<T.Mesh position={[0, GOAL_H / 2, GOAL_Z - 1.4]}>
  <T.PlaneGeometry args={[GOAL_HW * 2, GOAL_H]} />
  <T.MeshStandardMaterial color="#ffffff" transparent opacity={0.18} side={THREE.DoubleSide} roughness={1} />
</T.Mesh>
<T.Mesh position={[0, GOAL_H, GOAL_Z - 0.7]} rotation={[-Math.PI / 2, 0, 0]}>
  <T.PlaneGeometry args={[GOAL_HW * 2, 1.4]} />
  <T.MeshStandardMaterial color="#ffffff" transparent opacity={0.14} side={THREE.DoubleSide} roughness={1} />
</T.Mesh>

<!-- ── keeper: slides the line (Knicks blue kit, orange gloves) ───────────── -->
<T.Group position={[soccer.keeperX, 0, GOAL_Z + 0.25]}>
  <T.Mesh position={[0, 1.0, 0]} castShadow>
    <T.BoxGeometry args={[0.9, 1.6, 0.4]} />
    <T.MeshStandardMaterial color={BLUE} roughness={0.6} />
  </T.Mesh>
  <T.Mesh position={[0, 2.0, 0]} castShadow>
    <T.SphereGeometry args={[0.32, 16, 16]} />
    <T.MeshStandardMaterial color="#e9b489" roughness={0.7} />
  </T.Mesh>
  <!-- outstretched gloves -->
  <T.Mesh position={[0, 1.3, 0]}>
    <T.BoxGeometry args={[2.0, 0.26, 0.26]} />
    <T.MeshStandardMaterial color={ORANGE} roughness={0.6} />
  </T.Mesh>
</T.Group>

<!-- ── kick-spot marker ──────────────────────────────────────────────────── -->
<T.Mesh position={[soccer.spot.x, 0.02, soccer.spot.z]} rotation={[-Math.PI / 2, 0, 0]}>
  <T.RingGeometry args={[0.34, 0.46, 24]} />
  <T.MeshBasicMaterial color="#ffffff" transparent opacity={0.7} side={THREE.DoubleSide} toneMapped={false} />
</T.Mesh>

<!-- ── bent trajectory: guide arc + live preview ─────────────────────────── -->
{#if soccer.ballState === 'held'}
  {#each soccer.guide as p, i (i)}
    <T.Mesh position={[p.x, p.y, p.z]}>
      <T.SphereGeometry args={[0.09, 8, 8]} />
      <T.MeshBasicMaterial color="#d6fb51" transparent opacity={guideGlow(i)} toneMapped={false} />
    </T.Mesh>
  {/each}
{/if}
{#if soccer.aiming}
  {#each soccer.preview as p, i (i)}
    <T.Mesh position={[p.x, p.y, p.z]}>
      <T.SphereGeometry args={[0.11, 10, 10]} />
      <T.MeshBasicMaterial color={ORANGE} transparent opacity={Math.max(0.25, 0.95 - i * 0.035)} toneMapped={false} />
    </T.Mesh>
  {/each}
{/if}

<!-- ── the ball ──────────────────────────────────────────────────────────── -->
<T.Mesh position={[soccer.ball.x, soccer.ball.y, soccer.ball.z]} castShadow>
  <T.SphereGeometry args={[BALL_R, 24, 24]} />
  <T.MeshStandardMaterial color="#ffffff" roughness={0.45} metalness={0.02} />
</T.Mesh>

<!-- ── Travel signage: behind the goal, never over the play ──────────────── -->
<T.Mesh position={[0, 4.2, GOAL_Z - 5]}>
  <T.PlaneGeometry args={[16, 5.6]} />
  <T.MeshBasicMaterial map={adTex} transparent toneMapped={false} />
</T.Mesh>
<T.Mesh position={[-13, 2.4, GOAL_Z + 3]} rotation={[0, 0.7, 0]}>
  <T.PlaneGeometry args={[9, 3]} />
  <T.MeshBasicMaterial map={adTex} transparent toneMapped={false} />
</T.Mesh>
<T.Mesh position={[13, 2.4, GOAL_Z + 3]} rotation={[0, -0.7, 0]}>
  <T.PlaneGeometry args={[9, 3]} />
  <T.MeshBasicMaterial map={adTex} transparent toneMapped={false} />
</T.Mesh>
