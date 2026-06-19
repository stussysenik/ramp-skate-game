<script lang="ts">
  /**
   * PosterStage.svelte — the arcade's shared 2.5D environment.
   *
   * Bright poster-paint lighting, a soft daytime sky + light fog, and a
   * shadow-catching ground. Both games mount this so they sit in ONE house
   * style; only the two accent point-lights change per game (skate: hot
   * pink/cyan, hoops: Knicks orange/blue), which is what lets the suite feel
   * authored rather than assembled.
   */
  import { T } from '@threlte/core';
  import { RIG } from './rig';

  let {
    accentA = '#ff3d8b',
    accentB = '#14e0e0',
    fogDensity = 0.009,
    groundY = -3.02,
    groundColor = '#cfe0ff',
  }: {
    accentA?: string;
    accentB?: string;
    fogDensity?: number;
    groundY?: number;
    groundColor?: string;
  } = $props();
</script>

<!-- Sky + fog: the shared atmosphere every game breathes. -->
<T.Color attach="background" args={[RIG.sky]} />
<T.FogExp2 attach="fog" args={[RIG.fog, fogDensity]} />

<!-- Punchy, sunny key + fill for the poster-paint look. -->
<T.AmbientLight intensity={1.05} color="#ffffff" />
<T.HemisphereLight intensity={0.9} color="#fff7e6" groundColor="#bcd0ff" />
<T.DirectionalLight
  position={[12, 26, 16]}
  intensity={2.1}
  color="#fff4e0"
  castShadow
  shadow.mapSize.width={2048}
  shadow.mapSize.height={2048}
  shadow.camera.near={1}
  shadow.camera.far={90}
  shadow.camera.left={-32}
  shadow.camera.right={32}
  shadow.camera.top={32}
  shadow.camera.bottom={-32}
  shadow.bias={-0.0004}
/>
<!-- Per-game accent rim lights — the one thing each cartridge recolours. -->
<T.PointLight position={[-16, 7, 9]} intensity={90} color={accentA} distance={60} />
<T.PointLight position={[16, 7, 9]} intensity={80} color={accentB} distance={60} />

<!-- Soft ground plane to catch the contact shadow under the action. -->
<T.Mesh position={[0, groundY, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
  <T.PlaneGeometry args={[400, 400]} />
  <T.MeshStandardMaterial color={groundColor} roughness={1} />
</T.Mesh>
