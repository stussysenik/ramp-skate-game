## Why

The Olympics shell shipped and the first two events are real: skate (now with
flick input) and basketball (flick-to-shoot). But building basketball surfaced a
pile of *cross-cutting* lessons the hard way — the camera must show an arc as a
parabola, physical objects must not teleport, the aim geometry must be drawn on
screen, the Ramp product ad must be *seen*, the art must be refined. If each
remaining event (billiards, soccer, ping pong) re-discovers these by hand, the
suite becomes five inconsistent half-games — the exact failure mode an audition
can't afford.

This change is the **overarching spec**: it promotes those lessons into shared,
testable conventions (engine, camera, physics, branding) and then pins each
event's design against them, so finishing the suite is assembly, not invention.
It supersedes the older `add-ramp-olympics` plan (which predated the
product-branding spine, the fixed-target physics, and the dance-game skate
direction).

## What Changes

- **Shared arcade engine.** Formalize the `ArcadeRun` base (phase machine, timed
  run, combo-multiplied score, per-mode global leaderboard + name entry) that
  every new event subclasses with only its own `reset()` + `step()`. Skate's
  shipped store stays untouched. Formalize the additive mode registry (now
  carrying a `product` tag) and the input convention (touch = flick, desktop =
  keyboard, each mode owns its input).
- **Shot-camera convention.** A three-quarter camera (elevated *and* offset off
  the firing axis) so projectile arcs read as parabolas instead of collapsing
  edge-on; subject in the foreground; the target's opening visible; fixed camera
  when the target is fixed; a brief shake kick on success.
- **Game-physics convention.** Physical targets/obstacles stay fixed in world
  space (no gliding/teleporting); launch is *solved* from target distance so
  every position is reachable; the aim trajectory is drawn (a guide arc + a live
  drag preview — the geometry/math made visible); tolerances are forgiving with
  a real skill window.
- **Event-branding convention.** Every event advertises one Ramp product, shown
  on the picker tile *and* as prominent in-world signage; a Knicks/NYC accent
  thread (blue→orange) runs across events with Ramp lime as the brand mark; no
  real Knicks IP.
- **Per-event specs.** Skate (touch = dance-game timing gestures, desktop =
  keyboard), basketball (fixed hoop, spot-shooting, Bill Pay), billiards
  (Treasury, bank-shot angle geometry), soccer (Travel, bent free kick), ping
  pong (Expense, rally timing) — each defined against the conventions above.

## Capabilities

### New Capabilities
- `arcade-engine`: shared `ArcadeRun` base, additive mode registry + shell, input convention.
- `shot-camera`: the camera convention that makes shot geometry legible.
- `game-physics`: fixed-target physics, solved launch, visible aim trajectory.
- `event-branding`: per-event Ramp product mapping + Knicks/NYC thread + visible signage.
- `skate-event`, `basketball-event`, `billiards-event`, `soccer-event`, `pingpong-event`: the five events.

## Impact

- Specs only at this stage (no code). Implementation follows in apply.
- Code surfaces the specs will govern: `src/lib/game/run.svelte.ts` (engine),
  `src/lib/modes/registry.ts` (registry + product tag), `src/lib/game/*.svelte.ts`
  (per-event physics), `src/lib/scene/*Scene.svelte` (camera + render),
  `src/lib/ui/*Hud.svelte` (HUD + input), `src/lib/scene/logoTexture.ts` +
  `src/app.css` (branding).
- Supersedes `add-ramp-olympics` (to be archived/abandoned once this lands).
  Skate stays wrapped, not rewritten. Constraints held: 60fps, no glitchy FX,
  Knicks-coded accents, Ramp lime brand, clean/Airbnb aesthetic.
- 2v2 real-time PvP remains out of scope here (separate infra change).
