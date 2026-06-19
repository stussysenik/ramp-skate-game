/**
 * rig.ts — the arcade's shared 2.5D camera language.
 *
 * Both games render in the SAME Threlte engine through one shallow, locked,
 * low-FOV framing so they read as siblings — not two different 3D rooms. A low
 * field of view flattens perspective convergence: depth becomes stacked
 * parallax (a poster diorama you look *across*) rather than a deep hall you look
 * *into*. That flattened, legible, one-thumb depth is what "2.5D" means here —
 * pocket-arcade readability with just enough dimension to feel premium.
 *
 * The camera POSITION still belongs to each game (skate frames the bowl, hoops
 * frames the rim); this module owns the shared lens + the damping math so the
 * two never drift apart.
 */
import * as THREE from 'three';

export const RIG = {
  /** Flattened lens — the 2.5D tell. Low enough to kill deep-room convergence,
   *  high enough to keep a little honest parallax between layers. */
  fov: 34,
  sky: '#dfeaff',
  fog: '#e7f0ff',
} as const;

/** Critically-damped smoothing toward a moving target (frame-rate independent). */
export function damp(current: THREE.Vector3, goal: THREE.Vector3, lambda: number, dt: number) {
  current.lerp(goal, 1 - Math.exp(-lambda * dt));
}

/** Clamp a raw frame delta so a stutter can't teleport the sim/camera. */
export function frameDt(delta: number): number {
  return Math.min(delta, 1 / 20);
}
