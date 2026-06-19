# Design — Ramp Arcade

## The organizing rule: one slug, one game, one game UI

The boundary that keeps this from sprawling is the URL.

```
/            → arcade home (marquee + game picker)
/skate       → Ramp Skate   (self-contained cartridge)
/hoops       → Ramp Hoops   (self-contained cartridge)
```

A "cartridge" owns everything inside its slug: its canvas/scene, its HUD, its
inputs, its store. The shell does exactly two jobs — **route** (slug ⇄ view) and
**frame** (the back-to-arcade chrome + the journey transition). It must never read
or mutate a game's state. This is what makes a game ownable in isolation: a bug in
`/hoops` lives entirely under `src/lib/bball/`.

### Router
Plain client routing, no SvelteKit migration. The arcade store derives the view
from `location.pathname`, listens to `popstate`, and navigates with
`history.pushState`. `vercel.json` already rewrites all paths to `index.html`, so
deep links to `/hoops` work on refresh. A `<base>`-relative join keeps it working
under any deploy base.

## Separation at the right level (the UI cleanliness fix)

Per game, three layers, each with one job:

| Layer | File(s) | Job | Rule |
|------|---------|-----|------|
| Cartridge | `*Game.svelte` | own inputs + drive the frame loop | no game rules, no layout math |
| Store (brain) | `store.svelte.ts` | all state + simulation + economy | no DOM, no rendering |
| Views (HUD) | `Hud.svelte`, screens | pure projections of the store | no simulation, no input routing |

Shared, never copied: `src/lib/shell/` (router, home, chrome), `src/lib/input/`
(gesture recogniser), `src/lib/game/leaderboard.ts` (now `game`-keyed), and the
`src/app.css` token layer (cards, board rows, stats, cues). When two games need the
same widget, it graduates into the shared layer rather than being re-implemented.

## Opinionated, disciplined cameras

"Opinionated" = a deliberate authored viewpoint. "Disciplined" = restraint: the
frame holds still, leads the action only a little, and reserves real motion for the
payoff beat. The earlier passes failed in opposite directions — skate was
*over*-animated (constant idle sway), hoops was *under*-directed (a flat static
canvas). Both are camera problems.

- **Skate (3D):** hold the bowl; drift gently toward the skater; no idle sine sway,
  no banking. One small, fast-decaying landing kick. FOV breath ≤ ~1°.
- **Hoops (2D):** the flat court gets a *virtual camera* (a viewport transform):
  a composed default framing of ball→hoop, a gentle lead toward the shot's apex,
  and a restrained "make-cam" (small punch-in + brief hold + slow settle) on a
  bucket. No constant pan. This is the "discipline" the basketball was missing —
  the format is good; it needed an authored eye, not more features.

## Why 2D canvas for hoops (not Threlte)

A flat parabola shot is a 2D problem. Canvas gives exact, cheap control of the
arc, the aim preview, and the make-cam transform, with no second 3D budget. The
two games looking different (3D poster vs. Knicks court) is fine — the shared HUD
language carries the cohesion.

## Adaptive difficulty (shared model, per-game knobs)

`skill ∈ [0,1]`, eased up from reaction time (how much window/clock was left) +
streak, dropped on a miss. Skate maps it to pace + window tightness + tier ceiling;
hoops to hoop drift speed/range + rim tolerance. Timing jitter keeps it
unpredictable. Surfaced as `level` 1–5 so the player feels the climb.

## Pocket / portrait constraints

Portrait-first; controls reachable one-thumb at the bottom; instant start + retry;
one legible constraint per game (3 lives / 30-second shot clock); the board framed
as desk rivalry. Verified one-handed in portrait, not just landscape.

## Non-goals

- No SvelteKit, no Rust/WebGPU, no CSS utility framework (keep the token layer).
- No 3D for hoops. No networked realtime PvP (separate future change).
