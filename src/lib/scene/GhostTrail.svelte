<script lang="ts">
  /**
   * GhostTrail.svelte — the satisfying neon ribbon that follows the board.
   *
   * We keep a ring buffer of recent board positions in the store (non-reactive
   * for speed) and, each frame, rebuild a smooth tube through them. Rebuilding
   * a ~64-point TubeGeometry per frame is cheap and gives a fluid trail that
   * curls through every flip. The tube is tinted by the active trick's color.
   *
   * Two passes: a bright core tube + a fatter, transparent "glow" tube to fake
   * bloom without a postprocessing pass.
   */
  import { T, useTask } from '@threlte/core';
  import * as THREE from 'three';
  import { game } from '../game/store.svelte';

  let core = $state<THREE.Mesh>();
  let glow = $state<THREE.Mesh>();

  // Reuse one curve object; we just swap its points each frame.
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3()], false, 'catmullrom', 0.5);

  function rebuild(mesh: THREE.Mesh | undefined, radius: number) {
    if (!mesh) return;
    const pts = game.orderedTrail();
    // Drop consecutive duplicates (the buffer starts collapsed at the origin).
    const distinct: THREE.Vector3[] = [];
    for (const p of pts) {
      const last = distinct[distinct.length - 1];
      if (!last || last.distanceToSquared(p) > 1e-4) distinct.push(p);
    }
    if (distinct.length < 4) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    curve.points = distinct;
    const next = new THREE.TubeGeometry(curve, distinct.length * 2, radius, 8, false);
    mesh.geometry.dispose();
    mesh.geometry = next;
  }

  useTask(() => {
    rebuild(core, 0.2);
    rebuild(glow, 0.6);
    // While a trick is in the air the trail flares to that trick's color;
    // otherwise it's hot magenta — the "ghost-trail you follow and type on".
    const tint = game.activeTrick?.color ?? '#ff2d87';
    if (core) ((core.material as THREE.MeshBasicMaterial).color as THREE.Color).set(tint);
    if (glow) ((glow.material as THREE.MeshBasicMaterial).color as THREE.Color).set(tint);
  });
</script>

<!-- Fat soft halo (normal blending so it reads on the light sky). -->
<T.Mesh bind:ref={glow} frustumCulled={false}>
  <T.TubeGeometry />
  <T.MeshBasicMaterial color="#ff2d87" transparent opacity={0.22} depthWrite={false} />
</T.Mesh>

<!-- Bright core ribbon. -->
<T.Mesh bind:ref={core} frustumCulled={false}>
  <T.TubeGeometry />
  <T.MeshBasicMaterial color="#ff2d87" transparent opacity={0.95} depthWrite={false} toneMapped={false} />
</T.Mesh>
