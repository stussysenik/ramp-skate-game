<script lang="ts">
  /**
   * Skater.svelte — the auto-skating character + board, assembled from simple
   * primitives in a low-poly, Roblox-ish style.
   *
   * Orientation is a clean hierarchy of nested groups so each concern is
   * independent and never fights the others:
   *
   *   position  → where on the surface we are            (game.pose.x/y)
   *   rotate Z  → tilt the board tangent to the ramp     (game.pose.slope)
   *   rotate Y  → turn to face the travel direction      (game.pose.facing)
   *   trick     → flip (X) + spin/shuv (Y) during a pop  (game.pose.roll/…)
   *
   * Every transform reads straight from the reactive `game.pose`, which the
   * scene's render loop rewrites each frame — so the skater "just moves".
   */
  import { T } from '@threlte/core';
  import { game } from '../game/store.svelte';

  const pose = $derived(game.pose);
  const faceFlip = $derived(pose.facing > 0 ? 0 : Math.PI);
  const tint = $derived(game.activeTrick?.color ?? '#d6fb51');
</script>

<T.Group position={[pose.x, pose.y, pose.z]}>
  <!-- surface tilt -->
  <T.Group rotation={[0, 0, pose.slope]}>
    <!-- face travel direction -->
    <T.Group rotation={[0, faceFlip, 0]}>
      <!-- trick rotations: flip about board long-axis (X), spin/shuv about up (Y) -->
      <T.Group rotation={[pose.roll, pose.yaw + pose.shuv, 0]}>
        <!-- ───────── skateboard ───────── -->
        <!-- deck -->
        <T.Mesh position={[0, 0.32, 0]} castShadow>
          <T.BoxGeometry args={[3.2, 0.16, 0.92]} />
          <T.MeshStandardMaterial color="#0c0c0f" roughness={0.5} />
        </T.Mesh>
        <!-- grip-tape glow strip on top of the deck -->
        <T.Mesh position={[0, 0.41, 0]}>
          <T.BoxGeometry args={[3.0, 0.03, 0.74]} />
          <T.MeshStandardMaterial color={tint} emissive={tint} emissiveIntensity={0.7} roughness={0.6} />
        </T.Mesh>
        <!-- wheels -->
        {#each [[-1.15, 0.34], [1.15, 0.34], [-1.15, -0.34], [1.15, -0.34]] as [wx, wz] (`${wx}:${wz}`)}
          <T.Mesh position={[wx, 0.12, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <T.CylinderGeometry args={[0.2, 0.2, 0.16, 14]} />
            <T.MeshStandardMaterial color="#f4f4f0" roughness={0.4} />
          </T.Mesh>
        {/each}

        <!-- ───────── skater (crouched skate stance) ───────── -->
        <!-- back leg -->
        <T.Mesh position={[-0.7, 0.95, 0.22]} rotation={[0, 0, 0.25]} castShadow>
          <T.BoxGeometry args={[0.34, 1.1, 0.34]} />
          <T.MeshStandardMaterial color="#1d1f26" roughness={0.7} />
        </T.Mesh>
        <!-- front leg -->
        <T.Mesh position={[0.75, 0.95, -0.22]} rotation={[0, 0, -0.2]} castShadow>
          <T.BoxGeometry args={[0.34, 1.1, 0.34]} />
          <T.MeshStandardMaterial color="#1d1f26" roughness={0.7} />
        </T.Mesh>
        <!-- torso (lime jacket) -->
        <T.Mesh position={[0.05, 1.85, 0]} rotation={[0, 0, 0.06]} castShadow>
          <T.BoxGeometry args={[0.95, 1.15, 0.66]} />
          <T.MeshStandardMaterial color="#c7ef3f" emissive="#3a4a10" emissiveIntensity={0.4} roughness={0.55} />
        </T.Mesh>
        <!-- arms out for balance -->
        <T.Mesh position={[-0.75, 1.95, 0.35]} rotation={[0.3, 0, 0.9]} castShadow>
          <T.BoxGeometry args={[0.26, 1.0, 0.26]} />
          <T.MeshStandardMaterial color="#15161b" roughness={0.7} />
        </T.Mesh>
        <T.Mesh position={[0.85, 1.95, -0.35]} rotation={[-0.3, 0, -0.9]} castShadow>
          <T.BoxGeometry args={[0.26, 1.0, 0.26]} />
          <T.MeshStandardMaterial color="#15161b" roughness={0.7} />
        </T.Mesh>
        <!-- head -->
        <T.Mesh position={[0.1, 2.7, 0]} castShadow>
          <T.SphereGeometry args={[0.38, 18, 18]} />
          <T.MeshStandardMaterial color="#e7c9a0" roughness={0.6} />
        </T.Mesh>
        <!-- helmet -->
        <T.Mesh position={[0.1, 2.82, 0]} castShadow>
          <T.SphereGeometry args={[0.46, 18, 18, 0, Math.PI * 2, 0, Math.PI / 1.7]} />
          <T.MeshStandardMaterial color={tint} emissive={tint} emissiveIntensity={0.35} roughness={0.4} />
        </T.Mesh>
      </T.Group>
    </T.Group>
  </T.Group>
</T.Group>
