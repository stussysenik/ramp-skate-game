## Why

The skate game has found its shape: a tight, addictive, on-brand arcade loop
with a live shared board. The natural next act is **breadth** — turn the single
game into **Ramp Olympics**, a suite of short, cinematic, instantly-playable
sports that all share one chrome, one leaderboard system, and one brand voice.

For a creative-producer audition this is the strongest possible artifact: it
proves a *system* (not a one-off), shows range across distinct game feels, and
gives Ramp a viral umbrella ("Ramp Olympics") instead of a single toy. The risk
is scope: five game feels plus real-time multiplayer is a multi-phase build, and
done carelessly it becomes five half-games. This proposal sequences it so the
project is **shippable and polished at the end of every phase**.

## What Changes

- **Phase 1 — Foundation.** Introduce a `GameMode` contract and an "Ramp
  Olympics" mode picker shell. `App.svelte` becomes a thin router that mounts the
  active mode's scene (inside the shared `<Canvas>`) and HUD. Skate is wrapped as
  the first mode against the contract with **zero changes to its internals**
  (no regression). `api/scores.ts` + `leaderboard.ts` gain a `mode` param so each
  sport keeps its own board; skate retains its existing key for continuity.
- **Phase 2 — Billiards flagship.** A cinematic, "ad"-quality billiards mode as
  the reference template: cushioned table, cue aiming + power, elastic
  ball-to-ball collisions, pocket capture, slow-mo on the pot, Ramp-branded felt.
  Establishes the per-mode bar for feel, motion, and brand.
- **Phase 3 — Fan-out modes.** Basketball (NBA-themed), soccer (FIFA World
  Cup-themed), and ping pong, each built against the proven contract. These are
  independent and parallelizable (candidate for isolated-worktree agent builds).
- **Phase 4 — 2v2 real-time PvP.** A *separate infrastructure phase*: a
  persistent realtime transport (Vercel serverless functions cannot hold live
  connections), an authoritative server simulation with client prediction, and
  lightweight matchmaking. Scored on lives. Gated behind the single-player modes.

## Capabilities

### New Capabilities
- `game-mode-shell`: a `GameMode` contract + mode picker that hosts many games
  under one chrome and one per-mode leaderboard.
- `billiards-mode`: the cinematic billiards reference mode.
- `basketball-mode`, `soccer-mode`, `pingpong-mode`: the fan-out sports.
- `realtime-pvp`: 2v2 real-time multiplayer over a persistent transport.

### Modified Capabilities
- `shared-leaderboard`: keyed per mode (`mode` param), skate key preserved.

## Impact

- New: `src/lib/modes/` (one folder per mode + a `registry.ts` contract),
  `src/lib/ui/ModePicker.svelte`.
- Changed (additive, low-risk): `src/App.svelte` (mode router),
  `api/scores.ts` + `src/lib/game/leaderboard.ts` (`mode` param).
- Skate: wrapped, **not** rewritten — existing `Scene.svelte` / `Hud.svelte` /
  `store.svelte.ts` stay as the skate mode's implementation.
- Phase 4 only: a new realtime dependency/service (PartyKit / Ably / Upstash
  realtime) + a small relay/authoritative-sim function. Decided in `design.md`.
- Constraints held throughout: 60fps, no glitchy FX, Knicks-coded accents, Ramp
  lime as the brand. Ships via push to `main` → Vercel.
- IP: real sport/trick names only; EA's Skate 3 logo is **not** bundled — the
  user supplies that asset at their own discretion.
