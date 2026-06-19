/**
 * trajectory.ts — the shared "shot geometry" math for every aimed-shot event.
 *
 * The game-physics convention demands two things of every shot event: launch is
 * SOLVED from the target's distance (so every spot is reachable) and the arc is
 * DRAWN on screen (the geometry made visible). Both reduce to the same handful
 * of pure functions, so they live here once and basketball / soccer / any future
 * arc event reuse them instead of re-deriving projectile motion by hand.
 *
 * Pure + side-effect-free: no runes, no THREE. Callers turn these points into
 * meshes (the visible guide/preview) and feed the solved velocity to their sim.
 */

export interface V3 {
  x: number;
  y: number;
  z: number;
}

/**
 * The horizontal launch speed so a projectile fired at angle `theta` (above the
 * horizontal) travels `horizDist` along the ground while climbing `rise` to the
 * target, under gravity `g`. Vertical speed is then `speed * tan(theta)`.
 *
 * This is the "solved launch": given where the target is, it returns the exact
 * power that lands on it, so perfect input is always a make and no spot is
 * unreachable. Returns null only if the geometry is impossible (target higher
 * than the chosen arc can reach at this angle).
 */
export function solveLaunchSpeed(horizDist: number, rise: number, theta: number, g: number): number | null {
  const denom = 2 * (horizDist * Math.tan(theta) - rise);
  if (denom <= 0) return null;
  return Math.sqrt((g * horizDist * horizDist) / denom);
}

/**
 * The horizontal frame from `from` toward `to` in the XZ (ground) plane: the
 * forward unit vector (toward the target) and the perpendicular unit vector
 * (lateral aim), plus the ground distance. Lets a shot be solved along its true
 * firing line and aimed sideways, for spots at any angle — not just straight on.
 */
export function horizFrame(from: V3, to: V3) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const dist = Math.hypot(dx, dz) || 1e-6;
  const fx = dx / dist;
  const fz = dz / dist;
  return { dist, fx, fz, px: -fz, pz: fx }; // perp = forward rotated +90° on the floor
}

/**
 * Sample a parabola for rendering: walk the projectile from `start` with initial
 * velocity `vel` under gravity `g` for up to `n` steps, returning the points to
 * draw as the guide/preview trail. Stops early at the floor or once it passes
 * behind the target, so the trail ends where the shot resolves.
 */
export function sampleParabola(
  start: V3,
  vel: V3,
  g: number,
  n: number,
  opts: { dt?: number; floor?: number; stopZ?: number } = {},
): V3[] {
  const dt = opts.dt ?? 0.06;
  const pts: V3[] = [];
  let x = start.x;
  let y = start.y;
  let z = start.z;
  let vy = vel.y;
  for (let i = 0; i < n; i++) {
    pts.push({ x, y, z });
    x += vel.x * dt;
    z += vel.z * dt;
    y += vy * dt;
    vy -= g * dt;
    if (opts.floor !== undefined && y < opts.floor) break;
    if (opts.stopZ !== undefined && z < opts.stopZ) break;
  }
  return pts;
}
