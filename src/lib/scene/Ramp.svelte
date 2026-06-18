<script lang="ts">
  /**
   * Ramp.svelte — the half-pipe itself: the extruded solid surface plus two
   * glowing coping rails at the lips. Geometry is built once (it never changes)
   * from the shared cross-section math in halfpipe.ts.
   */
  import { T } from '@threlte/core';
  import * as THREE from 'three';
  import { buildRampGeometry, LIP_X, LIP_Y, WIDTH } from '../game/halfpipe';

  // Built a single time on component create — not in the render loop.
  const rampGeo = buildRampGeometry();
</script>

<!-- The riding surface. Dark, matte, faintly tinted so the neon trail pops. -->
<T.Mesh geometry={rampGeo} receiveShadow castShadow>
  <T.MeshStandardMaterial color="#14151b" roughness={0.62} metalness={0.15} />
</T.Mesh>

<!-- Glowing coping rails along both lips (cylinders laid along Z). -->
{#each [-1, 1] as side (side)}
  <T.Mesh position={[side * LIP_X, LIP_Y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
    <T.CylinderGeometry args={[0.22, 0.22, WIDTH, 20]} />
    <T.MeshStandardMaterial
      color="#d6fb51"
      emissive="#d6fb51"
      emissiveIntensity={1.8}
      roughness={0.3}
    />
  </T.Mesh>
{/each}

<!-- A faint lime wash on the flat bottom to ground the scene. -->
<T.Mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
  <T.PlaneGeometry args={[12, WIDTH - 1]} />
  <T.MeshStandardMaterial
    color="#0e0f14"
    emissive="#1b2207"
    emissiveIntensity={0.5}
    roughness={0.9}
  />
</T.Mesh>
