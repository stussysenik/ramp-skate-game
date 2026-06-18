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
  import { makeCardTexture, makeWordmarkTexture } from './logoTexture';
  import { WIDTH, LIP_X } from '../game/halfpipe';
  import { game } from '../game/store.svelte';

  const cardTex = makeCardTexture();
  const markTex = makeWordmarkTexture();

  // A handful of floating cards at fixed, hand-placed spots around the bowl.
  const cards = [
    { pos: [-13, 11, -4], rot: [0.1, 0.6, 0.15], scale: 1.2 },
    { pos: [14, 9, -6], rot: [-0.1, -0.7, -0.12], scale: 1.0 },
    { pos: [0, 15, -9], rot: [0.2, 0, 0], scale: 1.5 },
    { pos: [-9, 7, 7], rot: [0.0, 0.9, 0.2], scale: 0.85 },
    { pos: [11, 13, 5], rot: [0.15, -0.5, -0.2], scale: 1.1 },
  ];

  // Gently rotate the whole card swarm for a living, campaign-reel feel.
  let swarm = $state<THREE.Group>();
  useTask((delta) => {
    if (swarm) swarm.rotation.y += delta * 0.06;
  });

  const CARD_W = 3.2;
  const CARD_H = CARD_W / 1.585;
</script>

<!-- Back-wall hero wordmark, big and proud behind the pipe. -->
<T.Mesh position={[0, 9, -WIDTH / 2 - 0.4]}>
  <T.PlaneGeometry args={[26, 9.75]} />
  <T.MeshBasicMaterial map={markTex} transparent toneMapped={false} />
</T.Mesh>

<!-- Wordmark on each side deck wall, facing inward. -->
<T.Mesh position={[-LIP_X - 1, 9, 0]} rotation={[0, Math.PI / 2, 0]}>
  <T.PlaneGeometry args={[16, 6]} />
  <T.MeshBasicMaterial map={markTex} transparent toneMapped={false} />
</T.Mesh>
<T.Mesh position={[LIP_X + 1, 9, 0]} rotation={[0, -Math.PI / 2, 0]}>
  <T.PlaneGeometry args={[16, 6]} />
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
