<script lang="ts">
  /**
   * Ramp.svelte — the half-pipe: a cel-shaded (toon) surface plus two bright
   * coping rails. Geometry is built once from the shared cross-section math.
   */
  import { T } from '@threlte/core';
  import { buildRampGeometry, LIP_X, LIP_Y, WIDTH } from '../game/halfpipe';
  import { toonGradient } from './toon';

  const rampGeo = buildRampGeometry();
  const grad = toonGradient();

  // Hot-pink + cyan coping = instant Jet Set Radio energy.
  const copings = [
    { side: -1, color: '#ff3d8b' },
    { side: 1, color: '#14e0e0' },
  ];
</script>

<!-- Riding surface: pale poster-paint concrete, flat toon shading. -->
<T.Mesh geometry={rampGeo} receiveShadow castShadow>
  <T.MeshToonMaterial color="#eceadf" gradientMap={grad} />
</T.Mesh>

<!-- Glowing coping rails along both lips (cylinders laid along Z). -->
{#each copings as { side, color } (side)}
  <T.Mesh position={[side * LIP_X, LIP_Y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
    <T.CylinderGeometry args={[0.24, 0.24, WIDTH, 22]} />
    <T.MeshStandardMaterial {color} emissive={color} emissiveIntensity={1.4} roughness={0.3} />
  </T.Mesh>
{/each}

<!-- Bold paint stripe down the flat bottom. -->
<T.Mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
  <T.PlaneGeometry args={[3.2, WIDTH - 1]} />
  <T.MeshToonMaterial color="#ffd400" gradientMap={grad} />
</T.Mesh>
<T.Mesh position={[0, 0.021, -WIDTH / 2 + 2.2]} rotation={[-Math.PI / 2, 0, 0]}>
  <T.PlaneGeometry args={[10, 1.6]} />
  <T.MeshToonMaterial color="#ff3d8b" gradientMap={grad} />
</T.Mesh>
<T.Mesh position={[0, 0.021, WIDTH / 2 - 2.2]} rotation={[-Math.PI / 2, 0, 0]}>
  <T.PlaneGeometry args={[10, 1.6]} />
  <T.MeshToonMaterial color="#14e0e0" gradientMap={grad} />
</T.Mesh>
