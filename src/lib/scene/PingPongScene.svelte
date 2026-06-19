<script lang="ts">
  /**
   * PingPongScene.svelte — the 3D table for the rally event.
   *
   * Fixed table, fixed net → a fixed low ¾ camera from the player's end
   * (shotCamera preset): the ball's bounce arc and its cross-table placement both
   * read. The opponent paddle slides the far line; a target ring telegraphs where
   * the player's return is placed. Expense signage sits beyond the table ends.
   */
  import { T, useTask } from '@threlte/core';
  import * as THREE from 'three';
  import { pingpong, BALL_R, TW, TL, TABLE_Y, PLAYER_Z, OPP_Z } from '../game/pingpong.svelte';
  import { PINGPONG_SHOT_CAM, applyCameraShake, frameShotCam } from './shotCamera';
  import { makeProductBillboard } from './logoTexture';

  const adTex = makeProductBillboard('expense', '#ff2d87'); // Expense pink
  const TABLE = '#15528a';
  const PINK = '#ff2d87';
  const LIME = '#d6fb51';

  let cam = $state<THREE.PerspectiveCamera>();
  let vw = $state(1280);
  let vh = $state(720);
  const shotCam = $derived(frameShotCam(PINGPONG_SHOT_CAM, { width: vw, height: vh }));
  const lookAt = $derived(new THREE.Vector3(...shotCam.lookAt));

  // player paddle tracks the incoming ball x (cosmetic); held near the player line
  const playerX = $derived(pingpong.turn === 'player' ? Math.max(-TW, Math.min(TW, pingpong.ball.x)) : 0);

  useTask((delta) => {
    pingpong.update(delta);
    if (!cam) return;
    cam.lookAt(lookAt);
    applyCameraShake(cam, pingpong.shake, pingpong.realClock);
  });
</script>

<svelte:window bind:innerWidth={vw} bind:innerHeight={vh} />

<T.PerspectiveCamera bind:ref={cam} makeDefault fov={shotCam.fov} position={shotCam.position} />

<T.Color attach="background" args={['#dfeaff']} />
<T.FogExp2 attach="fog" args={['#e7f0ff', 0.02]} />
<T.AmbientLight intensity={1.05} color="#ffffff" />
<T.HemisphereLight intensity={0.9} color="#fff7e6" groundColor="#c8d0dc" />
<T.DirectionalLight
  position={[5, 16, 9]}
  intensity={2.0}
  color="#fff4e0"
  castShadow
  shadow.mapSize.width={2048}
  shadow.mapSize.height={2048}
  shadow.camera.near={1}
  shadow.camera.far={60}
  shadow.camera.left={-16}
  shadow.camera.right={16}
  shadow.camera.top={16}
  shadow.camera.bottom={-16}
  shadow.bias={-0.0004}
/>

<!-- ── floor ─────────────────────────────────────────────────────────────── -->
<T.Mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
  <T.PlaneGeometry args={[50, 50]} />
  <T.MeshStandardMaterial color="#cdb892" roughness={0.95} />
</T.Mesh>

<!-- ── table: blue top, white edge + centre lines, raised on legs ─────────── -->
<T.Mesh position={[0, TABLE_Y - 0.06, 0]} castShadow receiveShadow>
  <T.BoxGeometry args={[TW * 2, 0.12, TL * 2]} />
  <T.MeshStandardMaterial color={TABLE} roughness={0.6} />
</T.Mesh>
<!-- white perimeter + centre line, just above the top -->
<T.Mesh position={[0, TABLE_Y + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
  <T.PlaneGeometry args={[0.06, TL * 2]} />
  <T.MeshBasicMaterial color="#ffffff" toneMapped={false} />
</T.Mesh>
{#each [-TW, TW] as ex (ex)}
  <T.Mesh position={[ex - Math.sign(ex) * 0.05, TABLE_Y + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
    <T.PlaneGeometry args={[0.06, TL * 2]} />
    <T.MeshBasicMaterial color="#ffffff" toneMapped={false} />
  </T.Mesh>
{/each}
{#each [-TL, TL] as ez (ez)}
  <T.Mesh position={[0, TABLE_Y + 0.002, ez - Math.sign(ez) * 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
    <T.PlaneGeometry args={[TW * 2, 0.06]} />
    <T.MeshBasicMaterial color="#ffffff" toneMapped={false} />
  </T.Mesh>
{/each}
<!-- legs -->
{#each [[-TW + 0.4, -TL + 0.4], [TW - 0.4, -TL + 0.4], [-TW + 0.4, TL - 0.4], [TW - 0.4, TL - 0.4]] as [lx, lz] (lx + ',' + lz)}
  <T.Mesh position={[lx, (TABLE_Y - 0.12) / 2, lz]}>
    <T.BoxGeometry args={[0.14, TABLE_Y - 0.12, 0.14]} />
    <T.MeshStandardMaterial color="#2a2a30" roughness={0.6} />
  </T.Mesh>
{/each}

<!-- ── net ───────────────────────────────────────────────────────────────── -->
<T.Mesh position={[0, TABLE_Y + 0.17, 0]}>
  <T.PlaneGeometry args={[TW * 2 + 0.3, 0.34]} />
  <T.MeshStandardMaterial color="#f4f4ee" transparent opacity={0.5} side={THREE.DoubleSide} roughness={1} />
</T.Mesh>

<!-- ── placement target on the far court (telegraph) ─────────────────────── -->
{#if pingpong.turn === 'opp'}
  <T.Mesh position={[pingpong.aimTarget.x, TABLE_Y + 0.01, pingpong.aimTarget.z]} rotation={[-Math.PI / 2, 0, 0]}>
    <T.RingGeometry args={[0.28, 0.4, 24]} />
    <T.MeshBasicMaterial color={LIME} transparent opacity={0.85} side={THREE.DoubleSide} toneMapped={false} />
  </T.Mesh>
{/if}

<!-- ── paddles ───────────────────────────────────────────────────────────── -->
<!-- opponent (far), slides the line; blade stands up facing the players -->
<T.Group position={[pingpong.oppX, TABLE_Y + 0.42, OPP_Z]}>
  <T.Mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
    <T.CylinderGeometry args={[0.42, 0.42, 0.08, 20]} />
    <T.MeshStandardMaterial color={PINK} roughness={0.5} />
  </T.Mesh>
</T.Group>
<!-- player (near) -->
<T.Group position={[playerX, TABLE_Y + 0.42, PLAYER_Z]}>
  <T.Mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
    <T.CylinderGeometry args={[0.42, 0.42, 0.08, 20]} />
    <T.MeshStandardMaterial color={LIME} roughness={0.5} />
  </T.Mesh>
</T.Group>

<!-- ── ball ──────────────────────────────────────────────────────────────── -->
{#if pingpong.inPlay}
  <T.Mesh position={[pingpong.ball.x, pingpong.ball.y, pingpong.ball.z]} castShadow>
    <T.SphereGeometry args={[BALL_R, 18, 18]} />
    <T.MeshStandardMaterial
      color={pingpong.smashReady ? '#ffcf3a' : '#ffffff'}
      emissive={pingpong.smashReady ? '#7a5a00' : '#000000'}
      emissiveIntensity={pingpong.smashReady ? 0.4 : 0}
      roughness={0.4}
    />
  </T.Mesh>
{/if}

<!-- ── Expense signage: beyond the table ends, never over the play ────────── -->
<T.Mesh position={[0, 3.4, OPP_Z - 3]}>
  <T.PlaneGeometry args={[11, 4]} />
  <T.MeshBasicMaterial map={adTex} transparent toneMapped={false} />
</T.Mesh>
<T.Mesh position={[-TW - 4.5, 2.2, -1]} rotation={[0, 0.7, 0]}>
  <T.PlaneGeometry args={[8, 2.8]} />
  <T.MeshBasicMaterial map={adTex} transparent toneMapped={false} />
</T.Mesh>
<T.Mesh position={[TW + 4.5, 2.2, -1]} rotation={[0, -0.7, 0]}>
  <T.PlaneGeometry args={[8, 2.8]} />
  <T.MeshBasicMaterial map={adTex} transparent toneMapped={false} />
</T.Mesh>
