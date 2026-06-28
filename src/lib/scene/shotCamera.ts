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
 * When both the target AND the shooter are fixed, the camera is fixed too — the
 * only motion is a brief decaying shake on a make. But where the SHOOTER moves
 * between attempts (basketball's spot-shooting), the camera must travel with the
 * shooter to keep that ¾ framing — see `frameSpotCam`. Every shot event reuses a
 * preset + shake so the suite frames its geometry the same way.
 */
import type * as THREE from 'three';
import { horizFrame, type V3 } from '../game/trajectory';

export interface ShotCamPreset {
  /** Camera world position: lateral + elevation offset off the firing axis. */
  position: [number, number, number];
  /** The point the camera holds, framing subject (foreground) and target. */
  lookAt: [number, number, number];
  fov: number;
}

export interface ShotCamViewport {
  width: number;
  height: number;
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
 * Billiards: an elevated ¾ table view from behind the cue ball, offset to the
 * side so the felt, both rails, and the bank angles all read — the geometry is
 * the whole game, so the camera keeps it legible.
 */
export const BILLIARDS_SHOT_CAM: ShotCamPreset = {
  position: [5.5, 15, 16],
  lookAt: [0, 0, -1.5],
  fov: 46,
};

/**
 * Soccer: behind and above the kicker, offset off the firing axis so a bent
 * free kick reads as a curve and you see into the goal mouth.
 */
export const SOCCER_SHOT_CAM: ShotCamPreset = {
  position: [5.5, 5, 4.5],
  lookAt: [0, 1.6, -9],
  fov: 52,
};

/**
 * Ping pong: low ¾ from the player's end of the table, so the ball's bounce
 * arc and cross-table placement both read.
 */
export const PINGPONG_SHOT_CAM: ShotCamPreset = {
  position: [3.4, 3.2, 7.4],
  lookAt: [0, 0.6, -2],
  fov: 54,
};

const BASE_ASPECT = 16 / 9;
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

/**
 * The presets above frame a fixed shooter. Basketball breaks that: the rim is
 * bolted down, but you shoot from a new spot every attempt (corner, wing, top).
 * A camera that stays centred then frames the lane while you shoot from the
 * corner — the firing line runs diagonally across the screen, so "drag up" no
 * longer points at the rim and an honest shot misses. The shot is unmakeable by
 * default.
 *
 * Fix: the camera travels with the shooter, rebuilding the ¾ framing around THIS
 * spot's firing line, so every spot looks and controls like the free-throw shot
 * that already feels right. The constants are calibrated so the free-throw spot
 * (`{x:0, z:7}` → rim) reproduces BASKETBALL_SHOT_CAM exactly.
 */
const SPOT_CAM = {
  back: 10, //     camera distance behind the shooter, along the firing line
  side: 7, //      lateral ¾ offset that keeps the parabola from collapsing edge-on
  height: 7.4, //  camera elevation
  lookFwd: 4, //   how far past the shooter, toward the rim, the gaze is held
  lookY: 3.2, //   gaze height — frames the shooter (foreground) and rim (beyond)
  fov: 50,
};

/**
 * The shot camera for a moving shooter: the ¾ framing of SPOT_CAM rebuilt around
 * the `spot`→`target` firing line, with the same portrait widen/pull-back as
 * `frameShotCam`. Damp toward this each frame so the camera glides to each new
 * spot instead of snapping.
 */
export function frameSpotCam(spot: V3, target: V3, viewport: ShotCamViewport): ShotCamPreset {
  const width = Math.max(1, viewport.width || 1);
  const height = Math.max(1, viewport.height || 1);
  const aspect = width / height;
  const narrow = clamp01((BASE_ASPECT - aspect) / 1.1);
  const short = clamp01((650 - height) / 260);
  const pullback = 1 + narrow * 0.36 + short * 0.1;
  const lift = 1 + narrow * 0.1;

  const f = horizFrame(spot, target); // forward (fx,fz) toward rim · perp (px,pz) lateral
  const back = SPOT_CAM.back * pullback;
  const side = SPOT_CAM.side * pullback;
  return {
    position: [
      spot.x + f.px * side - f.fx * back,
      SPOT_CAM.height * lift,
      spot.z + f.pz * side - f.fz * back,
    ],
    lookAt: [
      spot.x + f.fx * SPOT_CAM.lookFwd,
      SPOT_CAM.lookY + narrow * 0.18,
      spot.z + f.fz * SPOT_CAM.lookFwd,
    ],
    fov: SPOT_CAM.fov + narrow * 12 + short * 3,
  };
}

/**
 * Portrait phones compress horizontal FOV enough to crop fixed-target games.
 * Keep each preset's authored angle, then back up and widen only as the viewport
 * gets narrow or physically short.
 */
export function frameShotCam(preset: ShotCamPreset, viewport: ShotCamViewport): ShotCamPreset {
  const width = Math.max(1, viewport.width || 1);
  const height = Math.max(1, viewport.height || 1);
  const aspect = width / height;
  const narrow = clamp01((BASE_ASPECT - aspect) / 1.1);
  const short = clamp01((650 - height) / 260);
  const pullback = 1 + narrow * 0.36 + short * 0.1;
  const lift = 1 + narrow * 0.1;
  return {
    position: [
      preset.position[0] * pullback,
      preset.position[1] * lift,
      preset.position[2] * pullback,
    ],
    lookAt: [
      preset.lookAt[0],
      preset.lookAt[1] + narrow * 0.18,
      preset.lookAt[2],
    ],
    fov: preset.fov + narrow * 12 + short * 3,
  };
}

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
