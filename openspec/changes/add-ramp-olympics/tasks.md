## 1. Foundation — mode shell (ships green; skate unchanged internally)

- [x] 1.1 `src/lib/modes/registry.ts`: `GameMode` contract + mode list
- [x] 1.2 Wrap skate as the first mode (point Scene/Hud at existing components)
- [x] 1.3 `src/lib/ui/ModePicker.svelte`: "Ramp Olympics" tile grid (accents)
- [x] 1.4 `App.svelte`: `activeMode` router — picker → mount active Scene + Hud; back affordance
- [x] 1.5 `api/scores.ts`: optional sanitised `mode` param → per-mode key; skate keeps `rsk:lb:v1`
- [x] 1.6 `leaderboard.ts`: thread `mode` through `fetchBoard`/`submitScore` (default `'skate'`)
- [x] 1.7 Verify: `npm run check` + `lint` + `build` clean; skate plays identically; picker works

## 2. Billiards flagship (the reference template)

- [ ] 2.1 `src/lib/modes/billiards/physics.ts`: pure circle-circle + cushion + pocket sim (fixed-step)
- [ ] 2.2 `billiards/store.svelte.ts`: reactive state (aim, power, balls, score, lives)
- [ ] 2.3 `billiards/Scene.svelte`: Threlte felt table, balls, cinematic camera, slow-mo beats
- [ ] 2.4 `billiards/Hud.svelte`: aim/power UI, score, on-brand "ad" framing
- [ ] 2.5 Register billiards in the mode list; wire its leaderboard key
- [ ] 2.6 Verify: 60fps on mid mobile, no glitch FX, clean check/lint/build; playtest the break + pot

## 3. Fan-out modes (parallelizable against the proven contract)

- [ ] 3.1 Basketball (NBA-themed): arc-shot physics, swish feedback, board
- [ ] 3.2 Soccer (FIFA WC-themed): free-kick curve + keeper, board
- [ ] 3.3 Ping pong: rally loop, board
- [ ] 3.4 Each: own module (physics/store/Scene/Hud), registered, leaderboard key
- [ ] 3.5 Verify each independently: clean check/lint/build + playtest; consistent chrome

## 4. 2v2 real-time PvP (separate infrastructure phase)

- [ ] 4.1 Stand up PartyKit room server (authoritative tick + state broadcast)
- [ ] 4.2 Client transport + prediction; reconcile on server state
- [ ] 4.3 Join-or-create room code (shareable link) → later: matchmaking
- [ ] 4.4 A 2v2 mode (scored on lives) using the transport
- [ ] 4.5 Verify: latency/jitter handling, reconnect, two-client smoke test

## Dependencies & sequencing

- 1 blocks 2, 3, 4 (the contract + per-mode board are the foundation).
- 2 should land before 3 (it sets the per-mode polish bar / module template).
- 3.1–3.3 are mutually independent → parallel agent builds in isolated worktrees.
- 4 is gated behind 1–3 and introduces new infra; do not start until 1–3 ship.
