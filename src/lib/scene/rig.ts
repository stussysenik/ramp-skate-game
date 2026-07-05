/**
 * rig.ts — the arcade's shared 2.5D lens.
 *
 * Both games render in the SAME Threlte engine through one shallow, locked,
 * low-FOV framing so they read as siblings — not two different 3D rooms. A low
 * field of view flattens perspective convergence: depth becomes stacked
 * parallax (a poster diorama you look *across*) rather than a deep hall you look
 * *into*. That flattened, legible, one-thumb depth is what "2.5D" means here —
 * pocket-arcade readability with just enough dimension to feel premium.
 *
 * This module owns only the shared lens + sky/fog constants. How each game flies
 * the camera (damping, look-at, shake) lives in the engine-agnostic `camera.ts`
 * director, so the framing language can outlive the web rig.
 */
export const RIG = {
  /** Flattened lens — the 2.5D tell. Low enough to kill deep-room convergence,
   *  high enough to keep a little honest parallax between layers. */
  fov: 34,
  sky: '#dfeaff',
  fog: '#e7f0ff',
} as const;
