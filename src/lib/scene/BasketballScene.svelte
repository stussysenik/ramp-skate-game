<script lang="ts">
  /**
   * BasketballScene.svelte — the 3D arena for the hoops event.
   *
   * Mirrors skate's pattern: one `useTask` drives the sim (`bball.update`) then
   * flies the camera. The camera sits behind the ball looking at the hoop and
   * kicks on a make (the same shake language as skate). The hoop group damps to
   * its new rack so a rack-back glides instead of snapping.
   *
   * Dressing carries the campaign: a Garden-coded parquet floor (NYC orange +
   * royal blue, the same Knicks-coded heat ladder as the skate trick colors),
   * a Ramp-marked backboard, and a courtside "RAMP BILL PAY" billboard — the
   * product this event advertises.
   */
  import { T, useTask } from '@threlte/core';
  import * as THREE from 'three';
  import { bball, BALL_R, RIM_Y, RIM_R } from '../game/basketball.svelte';
  import { makeProductBillboard, makeBillboardTexture, makeBasketballTexture } from './logoTexture';

  const boardTex = makeBillboardTexture(); //          ramp wordmark on the backboard
  const adTex = makeProductBillboard('bill pay'); //   courtside product ad
  const ballTex = makeBasketballTexture(); //          orange leather + seams

  const ORANGE = '#f58426'; // Knicks orange — rim + court lines
  const BLUE = '#1d6fb8'; //   royal blue — court accent

  let cam = $state<THREE.PerspectiveCamera>();
  let ballSpin = $state<THREE.Group>();
  const lookAt = new THREE.Vector3(0, 4, -1);
  let spin = 0; //  ball roll accumulator while it flies
  let flow = $state(0); // animates the guide trail so it reads as a live, moving arc

  // Animated opacity for the guide dots: a pulse that travels along the parabola
  // toward the hoop, so the trail feels alive the moment you pick the ball up.
  function guideGlow(i: number) {
    const fade = Math.max(0.14, 0.55 - i * 0.02);
    const pulse = 0.5 + 0.5 * Math.sin(flow * 4 - i * 0.7);
    return fade * (0.55 + 0.6 * pulse);
  }

  useTask((delta) => {
    bball.update(delta);
    const dt = Math.min(delta, 1 / 20);
    flow += dt;

    // Tumble the ball while it's in the air; settle the spin when held.
    if (ballSpin) {
      if (bball.ballState === 'flying') spin += dt * 11;
      ballSpin.rotation.set(spin * 0.55, spin, spin * 0.2);
    }

    if (!cam) return;
    // Fixed elevated 3/4 broadcast camera. The hoop never moves (it's bolted
    // down), so the camera stays put too — the shot reads as a real parabola and
    // you see the ball drop *through* the ring. Only a make adds a shake kick.
    cam.lookAt(lookAt);
    const sh = bball.shake;
    if (sh > 0.001) {
      const k = sh * sh;
      const rt = bball.realClock;
      cam.rotation.z += Math.sin(rt * 90) * k * 0.04;
      cam.rotation.x += Math.sin(rt * 67 + 1.3) * k * 0.03;
      cam.rotation.y += Math.cos(rt * 78) * k * 0.025;
    }
  });
</script>

<T.PerspectiveCamera bind:ref={cam} makeDefault fov={54} position={[6.5, 6.6, 15]} />

<!-- Bright, sunny arena light to match the skate event's poster-paint look. -->
<T.Color attach="background" args={['#dfeaff']} />
<T.FogExp2 attach="fog" args={['#e7f0ff', 0.012]} />
<T.AmbientLight intensity={1.05} color="#ffffff" />
<T.HemisphereLight intensity={0.9} color="#fff7e6" groundColor="#d8c2a0" />
<T.DirectionalLight
  position={[8, 24, 14]}
  intensity={2.1}
  color="#fff4e0"
  castShadow
  shadow.mapSize.width={2048}
  shadow.mapSize.height={2048}
  shadow.camera.near={1}
  shadow.camera.far={80}
  shadow.camera.left={-26}
  shadow.camera.right={26}
  shadow.camera.top={26}
  shadow.camera.bottom={-26}
  shadow.bias={-0.0004}
/>
<T.PointLight position={[-12, 8, 6]} intensity={70} color={BLUE} distance={50} />
<T.PointLight position={[12, 8, 6]} intensity={70} color={ORANGE} distance={50} />

<!-- ── parquet court floor + center stripe ──────────────────────────────── -->
<T.Mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
  <T.PlaneGeometry args={[60, 60]} />
  <T.MeshStandardMaterial color="#d7a86a" roughness={0.92} />
</T.Mesh>
<!-- baseline + half-court accents (Knicks orange / blue) -->
<T.Mesh position={[0, 0.02, -2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
  <T.PlaneGeometry args={[18, 0.3]} />
  <T.MeshStandardMaterial color={ORANGE} roughness={1} />
</T.Mesh>
<T.Mesh position={[0, 0.02, 6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
  <T.PlaneGeometry args={[26, 0.3]} />
  <T.MeshStandardMaterial color={BLUE} roughness={1} />
</T.Mesh>

<!-- ── the hoop assembly — fixed in place, bolted to the floor ───────────── -->
<T.Group position={[bball.hoopX, 0, bball.hoopZ]}>
  <!-- pole -->
  <T.Mesh position={[0, RIM_Y / 2, -RIM_R - 0.6]} castShadow>
    <T.CylinderGeometry args={[0.22, 0.22, RIM_Y + 1.6, 16]} />
    <T.MeshStandardMaterial color="#2a2a30" roughness={0.6} metalness={0.3} />
  </T.Mesh>
  <!-- backboard -->
  <T.Mesh position={[0, RIM_Y + 0.95, -RIM_R - 0.12]} castShadow>
    <T.BoxGeometry args={[3, 1.9, 0.12]} />
    <T.MeshStandardMaterial color="#fbfbf7" roughness={0.5} />
  </T.Mesh>
  <!-- ramp wordmark on the backboard -->
  <T.Mesh position={[0, RIM_Y + 1.25, -RIM_R - 0.05]}>
    <T.PlaneGeometry args={[2.4, 0.9]} />
    <T.MeshBasicMaterial map={boardTex} transparent toneMapped={false} />
  </T.Mesh>
  <!-- shooter's square -->
  <T.Mesh position={[0, RIM_Y + 0.55, -RIM_R - 0.04]}>
    <T.PlaneGeometry args={[1.1, 0.8]} />
    <T.MeshBasicMaterial color={ORANGE} transparent opacity={0.0} />
  </T.Mesh>
  <!-- rim -->
  <T.Mesh position={[0, RIM_Y, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
    <T.TorusGeometry args={[RIM_R, 0.09, 12, 36]} />
    <T.MeshStandardMaterial color={ORANGE} roughness={0.4} metalness={0.4} />
  </T.Mesh>
  <!-- net hint: a short tapered open cylinder under the rim -->
  <T.Mesh position={[0, RIM_Y - 0.7, 0]}>
    <T.CylinderGeometry args={[RIM_R * 0.92, RIM_R * 0.42, 1.4, 20, 1, true]} />
    <T.MeshStandardMaterial color="#ffffff" transparent opacity={0.32} side={THREE.DoubleSide} roughness={1} />
  </T.Mesh>
</T.Group>

<!-- ── shot geometry: the perfect-arc guide + your live aim preview ──────── -->
{#if bball.ballState === 'held'}
  {#each bball.guide as p, i (i)}
    <T.Mesh position={[p.x, p.y, p.z]}>
      <T.SphereGeometry args={[0.1, 8, 8]} />
      <T.MeshBasicMaterial color="#d6fb51" transparent opacity={guideGlow(i)} toneMapped={false} />
    </T.Mesh>
  {/each}
{/if}
{#if bball.aiming}
  {#each bball.preview as p, i (i)}
    <T.Mesh position={[p.x, p.y, p.z]}>
      <T.SphereGeometry args={[0.12, 10, 10]} />
      <T.MeshBasicMaterial color={ORANGE} transparent opacity={Math.max(0.25, 0.95 - i * 0.04)} toneMapped={false} />
    </T.Mesh>
  {/each}
{/if}

<!-- ── the ball: leather skin + seams, tumbling as it flies ──────────────── -->
<T.Group position={[bball.ball.x, bball.ball.y, bball.ball.z]}>
  <T.Group bind:ref={ballSpin}>
    <T.Mesh castShadow>
      <T.SphereGeometry args={[BALL_R, 40, 40]} />
      <T.MeshStandardMaterial map={ballTex} roughness={0.62} metalness={0.02} />
    </T.Mesh>
  </T.Group>
</T.Group>

<!-- ── arena product banner (Ramp Bill Pay): big, high, clears the rim ────── -->
<T.Mesh position={[0, 8.6, -13]}>
  <T.PlaneGeometry args={[15, 5.6]} />
  <T.MeshBasicMaterial map={adTex} transparent toneMapped={false} />
</T.Mesh>
<!-- center-court floor logo — the sponsor read everyone sees ─────────────── -->
<T.Mesh position={[0, 0.03, 3]} rotation={[-Math.PI / 2, 0, 0]}>
  <T.PlaneGeometry args={[9, 3.4]} />
  <T.MeshBasicMaterial map={adTex} transparent toneMapped={false} opacity={0.92} />
</T.Mesh>
<!-- side courtside boards for arena depth -->
<T.Mesh position={[-10, 1.7, -6]} rotation={[0, 0.6, 0]}>
  <T.PlaneGeometry args={[9, 2.9]} />
  <T.MeshBasicMaterial map={adTex} transparent toneMapped={false} />
</T.Mesh>
<T.Mesh position={[10, 1.7, -6]} rotation={[0, -0.6, 0]}>
  <T.PlaneGeometry args={[9, 2.9]} />
  <T.MeshBasicMaterial map={adTex} transparent toneMapped={false} />
</T.Mesh>
