## Context

Today the app is single-mode: `App.svelte` mounts one `<Scene>` (skate Threlte
scene) + one `<Hud>`, both reading a `game` singleton. The leaderboard uses one
fixed Redis key (`rsk:lb:v1`). Ramp Olympics needs many self-contained games to
coexist without destabilising the polished skate mode.

## Goals / Non-Goals

- **Goals:** an additive mode system (skate untouched internally); per-mode
  boards; a reference mode (billiards) that sets the polish bar; a sequence that
  keeps the build shippable at every phase.
- **Non-Goals (this change):** rewriting skate; a physics engine dependency
  (modes use small, purpose-built deterministic physics); building all modes at
  once. Phase 4 realtime is scoped here but executed last.

## Decision 1 — The `GameMode` contract (additive router)

Each mode is a self-contained module exposing a plain descriptor:

```ts
export interface GameMode {
  id: string;            // 'skate' | 'billiards' | …  → leaderboard namespace
  label: string;         // 'Skate'  (picker tile)
  blurb: string;         // one line of show-don't-tell copy
  accent: string;        // Knicks-coded tile accent
  Scene: Component;      // Threlte scene, mounted inside the shared <Canvas>
  Hud: Component;        // HTML overlay for this mode
}
```

`App.svelte` becomes a router: a top-level `activeMode` store starts at a new
**Olympics picker** (a `ModePicker.svelte` grid of mode tiles). Selecting a tile
mounts that mode's `Scene` (in the shared `<Canvas>`) and `Hud` (in the overlay).
A persistent "back to Olympics" affordance returns to the picker.

**Skate is wrapped, not rewritten.** The skate mode descriptor simply points
`Scene`/`Hud` at the existing `Scene.svelte`/`Hud.svelte`. Its `store.svelte.ts`
singleton is unchanged. This guarantees zero regression and is the cheapest path.

Trade-off considered: a full per-mode store-injection refactor (context-provided
stores) would be "purer" but touches skate's internals and risks the shipped
experience. Rejected for now — the descriptor wrapper is enough and reversible.

## Decision 2 — Per-mode leaderboard key

`api/scores.ts` takes an optional `mode` (query for GET, body for POST),
sanitised to `[a-z0-9-]{1,16}`. Key becomes:

- `skate` → `rsk:lb:v1` (unchanged — preserves the existing live board)
- else → `rsk:lb:<mode>:v1`

`leaderboard.ts` `fetchBoard(mode)` / `submitScore(mode, name, score)` thread the
id through. Default arg `'skate'` keeps current callers working. Rate-limit key
stays per-IP (shared across modes — fine for a fun board).

## Decision 3 — Billiards physics (no engine dependency)

2D top-down simulation rendered in Three.js (angled cinematic camera over a felt
table). Deterministic, fixed-timestep, 60fps:

- Balls = circles with position/velocity; **elastic circle-circle collisions**
  (impulse along the contact normal, equal mass) + rolling friction decay.
- Cushions = axis-aligned reflections with restitution.
- Pockets = radial capture tests at the six table points.
- Cue = aim vector + power meter (drag on touch, arrow+hold on keyboard); the
  "ad" beat is a slow-mo break and a slow-mo on the winning pot.

This is the reference mode — its module layout (`physics.ts` pure + reactive
store + Threlte scene + HUD) is the template Phase 3 modes copy.

## Decision 4 — Phase 4 realtime transport (decided, not yet built)

Vercel functions are serverless and cannot hold a socket. Options:

| Option | Fit | Notes |
|--------|-----|-------|
| **PartyKit** | **chosen** | Durable-Object rooms, tiny API, ideal for 2v2 rooms + authoritative tick; deploys alongside. |
| Ably | viable | Managed pub/sub, more infra/cost, less authoritative-sim friendly. |
| Upstash realtime | viable | Reuses an existing vendor, but lower-level for game state. |

Model: authoritative server tick in the room, clients send intents, server
broadcasts state; light client-side prediction for the local paddle/skater.
Matchmaking = a join-or-create room code (shareable link) before full matchmaking.
This phase is explicitly gated behind Phases 1–3.

## Risks

- **Scope creep** → mitigated by phase gates; each phase ships green.
- **Mobile perf with multiple scenes** → only the active mode's `<Scene>` is
  mounted; others are unmounted, not hidden.
- **Skate regression** → avoided by wrapping, not refactoring.
- **Realtime cost/complexity** → isolated to Phase 4 behind its own decision.
