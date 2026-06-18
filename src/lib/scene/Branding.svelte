<script lang="ts">
  /**
   * Branding.svelte — "lots of good logo": the Ramp campaign dressing.
   *
   * Floating Ramp credit cards orbit the arena (the literal "ramp card" the
   * promo sells), wall billboards carry the wordmark, and a back-wall hero
   * logo anchors the space. All art is canvas-drawn (see logoTexture.ts) so it
   * renders with zero network dependency.
   */
  import { T, useTask } from '@threlte/core';
  import { Float } from '@threlte/extras';
  import * as THREE from 'three';
  import { makeCardTexture, makeBillboardTexture } from './logoTexture';
  import { WIDTH, LIP_X } from '../game/halfpipe';

  const cardTex = makeCardTexture();
  const markTex = makeBillboardTexture();

  // A handful of floating cards at fixed, hand-placed spots around the bowl.
  const cards = [
    { pos: [-19, 13, -3], rot: [0.1, 0.6, 0.15], scale: 1.2 },
    { pos: [20, 11, -6], rot: [-0.1, -0.7, -0.12], scale: 1.0 },
    { pos: [-16, 18, -8], rot: [0.2, 0.3, 0.1], scale: 1.4 },
    { pos: [-13, 8, 9], rot: [0.0, 0.9, 0.2], scale: 0.85 },
    { pos: [16, 17, 6], rot: [0.15, -0.5, -0.2], scale: 1.1 },
  ];

  // Gently rotate the whole card swarm for a living, campaign-reel feel.
  let swarm = $state<THREE.Group>();
  useTask((delta) => {
    if (swarm) swarm.rotation.y += delta * 0.06;
  });

  const CARD_W = 3.2;
  const CARD_H = CARD_W / 1.585;
</script>

<!-- Back-wall hero wordmark, set well behind the pipe so it frames, not buries. -->
<T.Mesh position={[0, 13.5, -WIDTH / 2 - 9]}>
  <T.PlaneGeometry args={[20, 7.5]} />
  <T.MeshBasicMaterial map={markTex} transparent toneMapped={false} />
</T.Mesh>

<!-- Wordmark on each side deck wall, facing inward. -->
<T.Mesh position={[-LIP_X - 1.4, 10.5, 0]} rotation={[0, Math.PI / 2, 0]}>
  <T.PlaneGeometry args={[13, 4.9]} />
  <T.MeshBasicMaterial map={markTex} transparent toneMapped={false} />
</T.Mesh>
<T.Mesh position={[LIP_X + 1.4, 10.5, 0]} rotation={[0, -Math.PI / 2, 0]}>
  <T.PlaneGeometry args={[13, 4.9]} />
  <T.MeshBasicMaterial map={markTex} transparent toneMapped={false} />
</T.Mesh>

<!-- Orbiting Ramp cards. Each bobs (Float) inside a slowly spinning swarm. -->
<T.Group bind:ref={swarm}>
  {#each cards as card, i (i)}
    <Float floatIntensity={1.4} rotationIntensity={0.5} speed={1.5 + i * 0.2}>
      <T.Group position={card.pos as [number, number, number]} rotation={card.rot as [number, number, number]} scale={card.scale}>
        <!-- card body -->
        <T.Mesh castShadow>
          <T.BoxGeometry args={[CARD_W, CARD_H, 0.1]} />
          <T.MeshStandardMaterial color="#101014" roughness={0.5} metalness={0.3} />
        </T.Mesh>
        <!-- logo on both faces so it reads from any orbit angle -->
        <T.Mesh position={[0, 0, 0.052]}>
          <T.PlaneGeometry args={[CARD_W, CARD_H]} />
          <T.MeshStandardMaterial map={cardTex} roughness={0.4} metalness={0.2} />
        </T.Mesh>
        <T.Mesh position={[0, 0, -0.052]} rotation={[0, Math.PI, 0]}>
          <T.PlaneGeometry args={[CARD_W, CARD_H]} />
          <T.MeshStandardMaterial map={cardTex} roughness={0.4} metalness={0.2} />
        </T.Mesh>
      </T.Group>
    </Float>
  {/each}
</T.Group>
