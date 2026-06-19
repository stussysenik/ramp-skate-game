<script lang="ts">
  /**
   * HoopsScene.svelte — the 3D arena for Ramp Hoops, mounted on the SAME 2.5D
   * rig as skate (PosterStage environment + the RIG lens) so the two games are
   * visibly siblings.
   *
   * One `useTask` drives the sim (`hoops.update`) then flies a disciplined
   * camera: it holds behind the ball looking at the rim, eases a little toward
   * the hoop's drift so an off-centre rack stays framed, and adds a small,
   * fast-decaying kick on a make. The hoop tracks its rack — exact in x (so the
   * visible rim matches the make test) and gliding in z (so a rack-back reads as
   * a smooth retreat, not a snap).
   *
   * Dressing carries the Ramp pitch: a Knicks-coded parquet court, a
   * Ramp-marked backboard, and courtside product banners (fleshed out in the
   * branding slug).
   */
  import { T, useTask } from '@threlte/core';
  import * as THREE from 'three';
  import { hoops, BALL_R, RIM_Y, RIM_R } from './store.svelte';
  import { RIG, damp, frameDt } from '../scene/rig';
  import PosterStage from '../scene/PosterStage.svelte';
  import { makeBillboardTexture, makeBasketballTexture, makeProductBillboard } from '../scene/logoTexture';

  const boardTex = makeBillboardTexture(); //                     ramp wordmark on the backboard
  const ballTex = makeBasketballTexture(); //                     orange leather + seams
  const adTex = makeProductBillboard('bill pay', 'nothing but net'); // the product wink
  const floorTex = makeBillboardTexture(); //                     center-court wordmark

  const ORANGE = '#f58426'; // Knicks orange — rim + court lines
  const BLUE = '#1d6fb8'; //   royal blue — court accent

  const reduceMotion =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

  let cam = $state<THREE.PerspectiveCamera>();
  let hoop = $state<THREE.Group>();
  let ballSpin = $state<THREE.Group>();
  const camPos = new THREE.Vector3(0, 5.4, 27);
  const look = new THREE.Vector3(0, 3.9, -3);
  let spin = 0; // ball roll accumulator while it flies
  let hoopZ = -3; // gliding depth (eased toward the rack)

  useTask((delta) => {
    hoops.update(delta);
    const dt = frameDt(delta);

    // Hoop tracks its rack: exact in x (matches the make test + the drift),
    // gliding in z so a rack-back retreats smoothly.
    if (hoop) {
      hoopZ += (hoops.hoopZ - hoopZ) * (1 - Math.exp(-7 * dt));
      hoop.position.set(hoops.hoopX, 0, hoopZ);
    }

    // Tumble the ball while it's airborne; settle the spin when it's held.
    if (ballSpin) {
      if (hoops.ballState === 'flying') spin += dt * 11;
      ballSpin.rotation.set(spin * 0.55, spin, spin * 0.2);
    }

    if (!cam) return;
    // Hold behind the ball; ease a little toward the hoop's x so off-centre
    // racks/drift stay framed (a capped lead — discipline, no constant pan).
    const tx = hoops.hoopX * 0.18;
    camPos.x += (tx - camPos.x) * (1 - Math.exp(-3 * dt));

    // Restrained make-cam: a small dolly-in around the rim, then it settles.
    const punch = reduceMotion ? 0 : hoops.makeCam;
    const targetZ = 27 - punch * 1.6;
    camPos.z += (targetZ - camPos.z) * (1 - Math.exp(-6 * dt));
    cam.position.copy(camPos);

    look.set(hoops.hoopX * 0.5, 3.9, hoopZ);
    cam.lookAt(look);

    // The one motion allowed to pop: a quick make/clank kick in real time.
    const sh = reduceMotion ? 0 : hoops.shake;
    if (sh > 0.001) {
      const k = sh * sh;
      const rt = hoops.realClock;
      cam.rotation.z += Math.sin(rt * 90) * k * 0.03;
      cam.rotation.x += Math.sin(rt * 67 + 1.3) * k * 0.024;
      cam.rotation.y += Math.cos(rt * 78) * k * 0.02;
    }
  });
</script>

<T.PerspectiveCamera bind:ref={cam} makeDefault fov={RIG.fov} position={[0, 5.4, 27]} />

<!-- Shared 2.5D environment; hoops recolours the accent rims Knicks orange/blue. -->
<PosterStage accentA={BLUE} accentB={ORANGE} fogDensity={0.008} groundColor="#d7a86a" />

<!-- ── parquet court floor + Knicks-coded accent stripes ─────────────────── -->
<T.Mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
  <T.PlaneGeometry args={[60, 60]} />
  <T.MeshStandardMaterial color="#d7a86a" roughness={0.92} />
</T.Mesh>
<T.Mesh position={[0, 0.02, -2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
  <T.PlaneGeometry args={[18, 0.3]} />
  <T.MeshStandardMaterial color={ORANGE} roughness={1} />
</T.Mesh>
<T.Mesh position={[0, 0.02, 6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
  <T.PlaneGeometry args={[26, 0.3]} />
  <T.MeshStandardMaterial color={BLUE} roughness={1} />
</T.Mesh>

<!-- ── the hoop assembly (tracks the current rack) ───────────────────────── -->
<T.Group bind:ref={hoop}>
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

<!-- ── your swing made visible: a light preview of the flick you're drawing ─ -->
{#if hoops.aiming}
  {#each hoops.preview as p, i (i)}
    <T.Mesh position={[p.x, p.y, p.z]}>
      <T.SphereGeometry args={[0.12, 10, 10]} />
      <T.MeshBasicMaterial color={ORANGE} transparent opacity={Math.max(0.25, 0.95 - i * 0.04)} toneMapped={false} />
    </T.Mesh>
  {/each}
{/if}

<!-- ── the ball: leather skin + seams, tumbling as it flies ──────────────── -->
<T.Group position={[hoops.ball.x, hoops.ball.y, hoops.ball.z]}>
  <T.Group bind:ref={ballSpin}>
    <T.Mesh castShadow>
      <T.SphereGeometry args={[BALL_R, 40, 40]} />
      <T.MeshStandardMaterial map={ballTex} roughness={0.62} metalness={0.02} />
    </T.Mesh>
  </T.Group>
</T.Group>

<!-- ── arena advertising: Ramp personality, each board in its OWN clear space —
     nothing sits behind the rim/clock and nothing sits under the ball ─────── -->
<!-- courtside side boards: the Bill Pay wink, out at the wings (where the HUD
     and the play never reach), angled in for arena depth -->
<T.Mesh position={[-13, 1.9, -7]} rotation={[0, 0.6, 0]}>
  <T.PlaneGeometry args={[9, 2.9]} />
  <T.MeshBasicMaterial map={adTex} transparent toneMapped={false} />
</T.Mesh>
<T.Mesh position={[13, 1.9, -7]} rotation={[0, -0.6, 0]}>
  <T.PlaneGeometry args={[9, 2.9]} />
  <T.MeshBasicMaterial map={adTex} transparent toneMapped={false} />
</T.Mesh>
