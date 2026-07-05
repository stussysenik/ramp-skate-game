/**
 * camera.ts — the arcade's headless camera director.
 *
 * Every game in the suite frames its world the same disciplined way: damp the
 * camera toward a target position, look at a focus point, ease the lens, and add
 * a small fast-decaying kick on impact. That *language* used to live inline in
 * each game's Threlte scene (two near-identical copies). This module owns it
 * once, as pure logic.
 *
 * Deliberately ENGINE-AGNOSTIC: it imports nothing from three/threlte and works
 * on plain `{x,y,z}` numbers. A game hands it a `Shot` (what to frame this
 * frame) and gets back a `CameraFrame` (the resolved transform) which the view
 * applies verbatim. Today that view is a Threlte `<T.PerspectiveCamera>`;
 * tomorrow the walkable world is a Godot camera fed the same contract — the
 * director never has to know which. That seam is the whole point: the camera
 * feel is authored once and survives the move off the web rig.
 *
 * It owns only presentation. Input, the sim, and every game concept stay in the
 * stores — the director just watches their state and frames it.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Per-axis smoothing rates (1/seconds). Higher = snappier follow. */
export interface Lambda3 {
  x: number;
  y: number;
  z: number;
}

/** One rotational shake term: `amp · sin(freq·clock + phase)`. */
export interface ShakeAxis {
  amp: number;
  freq: number;
  phase?: number;
}

/** The shake "flavour" — each game kicks on its own axes/frequencies. */
export interface ShakeProfile {
  x?: ShakeAxis;
  y?: ShakeAxis;
  z?: ShakeAxis;
}

/** What a game asks to frame this frame. The director eases toward `pos`/`fov`;
 *  `target` is followed immediately (games pre-ease their own focus points). */
export interface Shot {
  pos: Vec3; //      desired camera position
  target: Vec3; //   point to look at
  fov: number; //    desired field of view
  shake?: number; // 0..1 impact impulse (decays in the game store)
  clock?: number; // real-time clock driving the shake oscillation
}

/** The resolved transform a view applies as-is. `roll` is an additive euler
 *  (radians) applied AFTER the look-at, so the kick rides a level horizon. */
export interface CameraFrame {
  pos: Vec3;
  target: Vec3;
  fov: number;
  roll: Vec3;
}

export interface DirectorConfig {
  posLambda: Lambda3; // per-axis position smoothing
  fovLambda: number; //  lens easing rate
  shake?: ShakeProfile;
}

/** Critically-damped approach toward a goal — frame-rate independent. */
function approach(current: number, goal: number, lambda: number, dt: number): number {
  return current + (goal - current) * (1 - Math.exp(-lambda * dt));
}

/** Clamp a raw frame delta so a stutter can't teleport the camera/sim. */
export function frameDt(delta: number): number {
  return Math.min(delta, 1 / 20);
}

/**
 * Stateful camera director. Construct once per game with its framing config and
 * a starting pose; call `step(shot, dt)` each frame and apply the returned
 * `CameraFrame` to whatever camera the view holds.
 */
export class CameraDirector {
  private pos: Vec3;
  private fov: number;
  private readonly roll: Vec3 = { x: 0, y: 0, z: 0 };

  constructor(
    private readonly cfg: DirectorConfig,
    start: { pos: Vec3; fov: number },
  ) {
    this.pos = { x: start.pos.x, y: start.pos.y, z: start.pos.z };
    this.fov = start.fov;
  }

  step(shot: Shot, dt: number): CameraFrame {
    const L = this.cfg.posLambda;
    this.pos.x = approach(this.pos.x, shot.pos.x, L.x, dt);
    this.pos.y = approach(this.pos.y, shot.pos.y, L.y, dt);
    this.pos.z = approach(this.pos.z, shot.pos.z, L.z, dt);
    this.fov = approach(this.fov, shot.fov, this.cfg.fovLambda, dt);

    // Shake → additive roll, recomputed fresh each frame (eased by k = s² so
    // small impulses stay subtle). Skipped entirely when there's no impulse.
    this.roll.x = this.roll.y = this.roll.z = 0;
    const s = shot.shake ?? 0;
    const sp = this.cfg.shake;
    if (s > 0.001 && sp) {
      const k = s * s;
      const t = shot.clock ?? 0;
      if (sp.x) this.roll.x = Math.sin(t * sp.x.freq + (sp.x.phase ?? 0)) * k * sp.x.amp;
      if (sp.y) this.roll.y = Math.sin(t * sp.y.freq + (sp.y.phase ?? 0)) * k * sp.y.amp;
      if (sp.z) this.roll.z = Math.sin(t * sp.z.freq + (sp.z.phase ?? 0)) * k * sp.z.amp;
    }

    return { pos: this.pos, target: shot.target, fov: this.fov, roll: this.roll };
  }
}
