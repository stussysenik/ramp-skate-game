<script lang="ts">
  /**
   * Skater.svelte — the auto-skating character + board, cel-shaded and built
   * from primitives in a bold Jet-Set-Radio palette.
   *
   * Orientation is a clean hierarchy of nested groups, each owning one concern:
   *   position  → where on the surface             (pose.x / y)
   *   rotate Z  → tilt tangent to the ramp         (pose.slope)
   *   rotate Y  → face the travel direction        (pose.facing)
   *   squash    → physics juice (stretch in air)   (pose.squash)
   *   trick     → flip (X) + spin/shuv (Y)         (pose.roll / yaw / shuv)
   */
  import { T } from '@threlte/core';
  import { game } from '../game/store.svelte';
  import { toonGradient } from './toon';

  const grad = toonGradient();
  const pose = $derived(game.pose);
  const faceFlip = $derived(pose.facing > 0 ? 0 : Math.PI);
  const tint = $derived(game.activeTrick?.color ?? '#ff3d8b');
</script>

<T.Group position={[pose.x, pose.y, pose.z]} scale={[1, pose.squash, 1]}>
  <T.Group rotation={[0, 0, pose.slope]}>
    <T.Group rotation={[0, faceFlip, 0]}>
      <T.Group rotation={[pose.roll, pose.yaw + pose.shuv, 0]}>
        <!-- ───────── skateboard ───────── -->
        <T.Mesh position={[0, 0.32, 0]} castShadow>
          <T.BoxGeometry args={[3.2, 0.16, 0.92]} />
          <T.MeshToonMaterial color="#1b1b22" gradientMap={grad} />
        </T.Mesh>
        <T.Mesh position={[0, 0.41, 0]}>
          <T.BoxGeometry args={[3.0, 0.03, 0.74]} />
          <T.MeshStandardMaterial color={tint} emissive={tint} emissiveIntensity={0.8} roughness={0.5} />
        </T.Mesh>
        {#each [[-1.15, 0.34], [1.15, 0.34], [-1.15, -0.34], [1.15, -0.34]] as [wx, wz] (`${wx}:${wz}`)}
          <T.Mesh position={[wx, 0.12, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <T.CylinderGeometry args={[0.2, 0.2, 0.16, 14]} />
            <T.MeshToonMaterial color="#ffd400" gradientMap={grad} />
          </T.Mesh>
        {/each}

        <!-- ───────── skater (crouched stance) ───────── -->
        <!-- legs (teal) -->
        <T.Mesh position={[-0.7, 0.95, 0.22]} rotation={[0, 0, 0.25]} castShadow>
          <T.BoxGeometry args={[0.34, 1.1, 0.34]} />
          <T.MeshToonMaterial color="#14b8b8" gradientMap={grad} />
        </T.Mesh>
        <T.Mesh position={[0.75, 0.95, -0.22]} rotation={[0, 0, -0.2]} castShadow>
          <T.BoxGeometry args={[0.34, 1.1, 0.34]} />
          <T.MeshToonMaterial color="#14b8b8" gradientMap={grad} />
        </T.Mesh>
        <!-- torso (hot orange jacket) -->
        <T.Mesh position={[0.05, 1.85, 0]} rotation={[0, 0, 0.06]} castShadow>
          <T.BoxGeometry args={[0.95, 1.15, 0.66]} />
          <T.MeshToonMaterial color="#ff7a1a" gradientMap={grad} />
        </T.Mesh>
        <!-- arms out for balance -->
        <T.Mesh position={[-0.75, 1.95, 0.35]} rotation={[0.3, 0, 0.9]} castShadow>
          <T.BoxGeometry args={[0.26, 1.0, 0.26]} />
          <T.MeshToonMaterial color="#ff7a1a" gradientMap={grad} />
        </T.Mesh>
        <T.Mesh position={[0.85, 1.95, -0.35]} rotation={[-0.3, 0, -0.9]} castShadow>
          <T.BoxGeometry args={[0.26, 1.0, 0.26]} />
          <T.MeshToonMaterial color="#ff7a1a" gradientMap={grad} />
        </T.Mesh>
        <!-- head -->
        <T.Mesh position={[0.1, 2.7, 0]} castShadow>
          <T.SphereGeometry args={[0.38, 18, 18]} />
          <T.MeshToonMaterial color="#f0c9a0" gradientMap={grad} />
        </T.Mesh>
        <!-- helmet (lit by the active trick color) -->
        <T.Mesh position={[0.1, 2.82, 0]} castShadow>
          <T.SphereGeometry args={[0.46, 18, 18, 0, Math.PI * 2, 0, Math.PI / 1.7]} />
          <T.MeshStandardMaterial color={tint} emissive={tint} emissiveIntensity={0.4} roughness={0.4} />
        </T.Mesh>
      </T.Group>
    </T.Group>
  </T.Group>
</T.Group>
