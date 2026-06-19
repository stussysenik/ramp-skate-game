<script lang="ts">
  /**
   * BilliardsScene.svelte — the 3D table for the bank-shot pool event.
   *
   * The table is bolted down (fixed felt + fixed pockets), so the camera is a
   * fixed elevated ¾ view from behind the cue ball (shotCamera preset) — every
   * rail and bank angle stays legible, since the geometry IS the game. The aim
   * lines (straight cue path + reflected bank path) are drawn flat on the felt.
   * Treasury signage sits beyond the rails, never over the play surface.
   */
  import { T, useTask } from '@threlte/core';
  import * as THREE from 'three';
  import { billiards, BALL_R, PW, PH, POCKET_R, POCKETS } from '../game/billiards.svelte';
  import { BILLIARDS_SHOT_CAM, applyCameraShake, frameShotCam } from './shotCamera';
  import { makeProductBillboard } from './logoTexture';

  const adTex = makeProductBillboard('treasury', '#1f7a4d'); // Treasury green
  const FELT = '#15683f';
  const RAIL = '#5a3a22';
  const LIME = '#d6fb51';
  const TABLE_TOP = 0.21; // felt surface height — everything plays ON this plane

  let cam = $state<THREE.PerspectiveCamera>();
  let vw = $state(1280);
  let vh = $state(720);
  const shotCam = $derived(frameShotCam(BILLIARDS_SHOT_CAM, { width: vw, height: vh }));
  const lookAt = $derived(new THREE.Vector3(...shotCam.lookAt));
  let flow = $state(0);

  useTask((delta) => {
    billiards.update(delta);
    flow += Math.min(delta, 1 / 20);
    if (!cam) return;
    cam.lookAt(lookAt);
    applyCameraShake(cam, billiards.shake, billiards.realClock);
  });

  function dotGlow(i: number) {
    return 0.45 + 0.45 * Math.sin(flow * 4 - i * 0.5);
  }
</script>

<svelte:window bind:innerWidth={vw} bind:innerHeight={vh} />

<T.PerspectiveCamera
  bind:ref={cam}
  makeDefault
  fov={shotCam.fov}
  position={shotCam.position}
/>

<T.Color attach="background" args={['#dfeaff']} />
<T.FogExp2 attach="fog" args={['#e7f0ff', 0.01]} />
<T.AmbientLight intensity={1.0} color="#ffffff" />
<T.HemisphereLight intensity={0.85} color="#fff7e6" groundColor="#cdd8c4" />
<T.DirectionalLight
  position={[6, 22, 12]}
  intensity={2.0}
  color="#fff4e0"
  castShadow
  shadow.mapSize.width={2048}
  shadow.mapSize.height={2048}
  shadow.camera.near={1}
  shadow.camera.far={70}
  shadow.camera.left={-20}
  shadow.camera.right={20}
  shadow.camera.top={20}
  shadow.camera.bottom={-20}
  shadow.bias={-0.0004}
/>

<!-- ── floor under the table ─────────────────────────────────────────────── -->
<T.Mesh position={[0, -0.6, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
  <T.PlaneGeometry args={[60, 60]} />
  <T.MeshStandardMaterial color="#cdb892" roughness={0.95} />
</T.Mesh>

<!-- ── table: wooden body with the felt bed laid on top (the rail border is the
     part of the body that shows around the felt) ─────────────────────────── -->
<T.Mesh position={[0, TABLE_TOP - 0.3, 0]} receiveShadow castShadow>
  <T.BoxGeometry args={[PW * 2 + 1.4, 0.6, PH * 2 + 1.4]} />
  <T.MeshStandardMaterial color={RAIL} roughness={0.55} metalness={0.05} />
</T.Mesh>
<T.Mesh position={[0, TABLE_TOP, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
  <T.PlaneGeometry args={[PW * 2, PH * 2]} />
  <T.MeshStandardMaterial color={FELT} roughness={0.95} />
</T.Mesh>

<!-- ── six fixed pockets ─────────────────────────────────────────────────── -->
{#each POCKETS as p (p.x + ',' + p.z)}
  <T.Mesh position={[p.x, TABLE_TOP + 0.012, p.z]} rotation={[-Math.PI / 2, 0, 0]}>
    <T.CircleGeometry args={[POCKET_R, 24]} />
    <T.MeshStandardMaterial color="#0b0b0d" roughness={1} />
  </T.Mesh>
{/each}

<!-- ── aim geometry: cue line (bright) + bank/reflection path (dim) ───────── -->
{#if !billiards.rolling}
  {#each billiards.cueLine as p, i (i)}
    <T.Mesh position={[p.x, TABLE_TOP + 0.06, p.z]}>
      <T.SphereGeometry args={[0.08, 8, 8]} />
      <T.MeshBasicMaterial color={LIME} transparent opacity={0.35 + 0.45 * dotGlow(i)} toneMapped={false} />
    </T.Mesh>
  {/each}
  {#each billiards.bankLine as p, i (i)}
    <T.Mesh position={[p.x, TABLE_TOP + 0.06, p.z]}>
      <T.SphereGeometry args={[0.07, 8, 8]} />
      <T.MeshBasicMaterial color="#f58426" transparent opacity={Math.max(0.12, 0.5 - i * 0.03)} toneMapped={false} />
    </T.Mesh>
  {/each}
{/if}

<!-- ── balls ─────────────────────────────────────────────────────────────── -->
{#each billiards.balls as b (b.id)}
  {#if !b.potted}
    <T.Mesh position={[b.x, TABLE_TOP + BALL_R, b.z]} castShadow>
      <T.SphereGeometry args={[BALL_R, 24, 24]} />
      <T.MeshStandardMaterial
        color={b.color}
        roughness={0.28}
        metalness={0.05}
        emissive={b.money ? '#7a5a00' : '#000000'}
        emissiveIntensity={b.money ? 0.35 : 0}
      />
    </T.Mesh>
  {/if}
{/each}

<!-- ── Treasury signage: beyond the rails, never over the felt ───────────── -->
<T.Mesh position={[0, 2.4, -PH - 2.4]}>
  <T.PlaneGeometry args={[12, 4.4]} />
  <T.MeshBasicMaterial map={adTex} transparent toneMapped={false} />
</T.Mesh>
<T.Mesh position={[-PW - 3.6, 1.6, 0]} rotation={[0, Math.PI / 2, 0]}>
  <T.PlaneGeometry args={[10, 3.2]} />
  <T.MeshBasicMaterial map={adTex} transparent toneMapped={false} />
</T.Mesh>
<T.Mesh position={[PW + 3.6, 1.6, 0]} rotation={[0, -Math.PI / 2, 0]}>
  <T.PlaneGeometry args={[10, 3.2]} />
  <T.MeshBasicMaterial map={adTex} transparent toneMapped={false} />
</T.Mesh>
