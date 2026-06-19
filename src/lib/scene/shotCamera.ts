/**
 * shotCamera.ts — the shared "make the arc read as a parabola" camera convention.
 *
 * A projectile arc lives in the vertical plane that contains the firing line. If
 * the camera sits ON that plane's axis (e.g. straight behind a centered shot),
 * the plane is viewed edge-on and the parabola collapses to a vertical line — it
 * stops reading as an arc. The fix is a three-quarter framing: elevated AND
 * offset laterally off the firing axis. The lateral offset reveals the curve;
 * the elevation lets you see *into* the target (rim / pocket / goal) so a make is
 * legible. The subject sits in the lower foreground, the target framed beyond it.
 *
 * Because the target is fixed in world space, the camera is fixed too — the only
 * motion is a brief decaying shake on a successful shot. Every shot event reuses
 * this preset + shake so the suite frames its geometry the same way.
 */
import type * as THREE from 'three';

export interface ShotCamPreset {
  /** Camera world position: lateral + elevation offset off the firing axis. */
  position: [number, number, number];
  /** The point the camera holds, framing subject (foreground) and target. */
  lookAt: [number, number, number];
  fov: number;
}

/**
 * Basketball: shooter in the lower foreground, rim framed beyond, camera offset
 * to the right and up so a straight-on shot still curves on screen and you see
 * down into the ring.
 */
export const BASKETBALL_SHOT_CAM: ShotCamPreset = {
  position: [7, 7.4, 17],
  lookAt: [0, 3.2, 3],
  fov: 50,
};

/**
 * The only camera motion for a fixed target: a short decaying shake kick on a
 * make. Mutates `cam.rotation` in place — call it each frame AFTER `cam.lookAt`.
 */
export function applyCameraShake(cam: THREE.Camera, shake: number, clock: number) {
  if (shake <= 0.001) return;
  const k = shake * shake;
  cam.rotation.z += Math.sin(clock * 90) * k * 0.04;
  cam.rotation.x += Math.sin(clock * 67 + 1.3) * k * 0.03;
  cam.rotation.y += Math.cos(clock * 78) * k * 0.025;
}
