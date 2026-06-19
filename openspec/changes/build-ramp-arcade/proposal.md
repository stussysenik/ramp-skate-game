## Why

The repo started as one keyboard-driven 3D skate game. The new ambition is a
**pocket arcade** — a small set of "five-minute-break / pass-it-around-the-desk"
games in one cohesive world, each instantly playable by touch, mouse, or keys.
Two things forced a real architecture decision rather than ad-hoc growth:

1. **A second game (basketball) exists now.** Without a clean boundary, two games
   bleed into each other's state, inputs, and styles.
2. **Each game must be ownable in isolation.** The honest unit of work is *one
   game*. So the organizing rule is: **one URL slug = one game = its own game UI.**
   `/` is the arcade home; `/skate` and `/hoops` are self-contained cartridges.
   You can reason about, build, and fix a game without touching the others.

This change also fixes felt problems in the first pass: the skate camera was
over-animated, touch was unfair (free points, soft-keyboard noise), the basketball
lacks an **opinionated, disciplined camera**, and the UI is not separated at the
right level (layout/state/presentation tangled in single components).

## What Changes

- **Route-per-game shell.** A tiny client router maps slugs to games:
  `/` → arcade home, `/skate` → Ramp Skate, `/hoops` → Ramp Hoops. Each route
  mounts ONE self-contained game that owns its canvas, HUD, inputs, and store.
  The shell only routes and frames the journey; it never reaches into a game.
- **Clean separation at the right level.** Per game: a `*Game.svelte` cartridge
  (owns inputs + render loop), a stateful store (the brain), and *presentational*
  HUD components that are pure views. Shared primitives (design tokens, gesture
  recogniser, leaderboard client, board/score UI) live in a shared layer — used,
  not copied.
- **Opinionated, disciplined cameras.** Every game has a deliberate, authored
  viewpoint with restraint: stable framing, lead the action a little, reserve
  motion (a small punch + hold) for the payoff. Skate: kill the idle sway/bank.
  Hoops: give the flat court a real virtual camera (frame ball→hoop, restrained
  make-cam) so it reads as composed, not a static canvas.
- **One control model, every input.** Tap / click / type / swipe all converge on
  the same fair, windowed action. No soft-keyboard summon anywhere.
- **Adaptive difficulty in every game.** A learned `skill` from reaction time +
  streak drives pace, tolerance, and a HUD `level`; timing is jittered.
- **Composed, centred UI.** Every screen reads as one deliberate frame (home,
  ready, playing, over) — shared card/board/HUD language across games.
- **Pocket format.** Portrait-first, one-thumb, instant start + retry, one clear
  constraint (lives / shot clock), score rivalry as the hook.

## Capabilities

### New Capabilities
- `arcade-shell`: route-per-game client shell (`/`, `/skate`, `/hoops`) + home
  marquee; each slug owns one self-contained game UI.
- `hoops-game`: Ramp Hoops — swipe-to-shoot parabola basketball with a shot
  clock and NY-Knicks branding.
- `game-camera`: the opinionated-but-disciplined camera contract every game obeys.
- `touch-input`: a shared swipe/flick recogniser; touch needs no keyboard.
- `adaptive-difficulty`: a learned, unpredictable difficulty model for each game.
- `ui-composition`: the separation-of-concerns + composed-frame contract for UI.

### Modified Capabilities
- `slow-mo-feel`: the skate camera section is superseded by `game-camera`
  (calm framing, no idle sway/bank).

## Impact

- New: `src/lib/shell/` (router + Home), `src/lib/skate/SkateGame.svelte`,
  `src/lib/bball/*` (store, game, HUD), `src/lib/input/gesture.ts`,
  `public/{knicks-mark,basketball,skate3-mark}.svg`.
- Changed: `src/App.svelte` (router switch), `src/lib/scene/Scene.svelte` (camera),
  `src/lib/game/store.svelte.ts` (tap gate, adaptive, flick), `src/lib/ui/Hud.svelte`
  (no soft-kb, level), `src/lib/game/leaderboard.ts` (per-game `game` param),
  `src/app.css` (shell + hoops + home).
- Routing: SPA rewrites already send all paths to `index.html` (`vercel.json`);
  the router reads `location.pathname` + History API. No SvelteKit migration.
- Deps: none added (no Rust/WebGPU, no CSS framework — keep the token CSS).
