# 🏟️ Ramp Olympics

**Get on Ramp.** A suite of five bite-size 3D arcade events — pick your event,
nail the timing, climb the board. Each one is one clean mechanic with a Ramp
product stitched into the world. A creative-producer audition piece for Ramp,
built with Svelte 5 and Three.js.

---

## The 1-minute version

Pick an event from the **Ramp Olympics** front door. Each is a 30-second arcade
run — a single skill window, a combo-multiplied score, and its own **global
leaderboard**. One input convention everywhere: **flick on touch, keyboard on
desktop.**

| Event | Mechanic | Ramp product |
| ----- | -------- | ------------ |
| 🛹 **Skate** | type the trick at the lip (desktop) / flick-timed gestures (touch) | *time is money* |
| 🏀 **Basketball** | flick-to-shoot from a new spot every attempt | *Bill Pay* |
| 🎱 **Billiards** | line up the bank-shot angle geometry | *Treasury* |
| ⚽ **Soccer** | bend the free kick around the wall | *Travel* |
| 🏓 **Ping Pong** | rally on the timing beat | *Expense* |

- **The hook is the pun.** *Get on Ramp* = drop in on the ramp / switch to Ramp.
  One earned wink — *“time is money. land both.”* — riffs on Ramp's own line.
- **It reads clean.** No trippy lens FX, a bold-but-disciplined poster palette
  (≈60/30/10, lime as the brand mark), one coherent OKLCH accent family across
  the five tiles, and type that carries hierarchy on its own.
- **Everyone can play.** Keyboard on desktop, flick/tap on mobile, and a shared
  per-event leaderboard built to survive any network.

Skate shipped first and is the deepest worked example — the rest of this README
uses it to show the engineering, then explains how the suite stays additive.

Play it, then read on if you want the engineering.

## The 10-minute version

### The suite is additive — one shell, one spine, N events

The front door is a pure view over a **mode registry**
([`src/lib/modes/registry.ts`](src/lib/modes/registry.ts)): each event is a plain
descriptor (id, picker copy, accent, product tag) plus two **lazy** components —
a Threlte `Scene` and an HTML `Hud`. The picker loads three-free; a mode's heavy
3D code is code-split and only fetched when you pick it. Adding an event is purely
additive: register it and it shows up — no other mode is touched.

Every event after skate shares one spine, [`ArcadeRun`](src/lib/game/run.svelte.ts):
a `ready → playing → over` phase machine, a timed run, a combo-multiplied score,
and a per-event global leaderboard with name entry. A new event subclasses it and
supplies only its own world — `reset()` to rack a fresh run and `step(dt)` to
advance the physics. **Skate is wrapped, not rewritten** — its bespoke store ships
untouched, so the live experience can never regress.

Two more conventions keep five events from drifting into five inconsistent
half-games:

- **Shot camera** ([`shotCamera.ts`](src/lib/scene/shotCamera.ts)) — a
  three-quarter view, elevated *and* offset off the firing axis, so a projectile
  arc reads as a parabola instead of collapsing edge-on. Where the shooter moves
  (basketball's spot-shooting), the camera *travels* with the spot so every
  position controls the same.
- **Visible aim + fixed targets** — physical targets stay bolted in world space
  (no teleporting), the launch is *solved* from target distance so every spot is
  reachable, and the aim geometry is drawn on screen (guide arc + live drag
  preview). The math is made visible.

The rest of this section is **skate**, the deepest event, as the worked example.

### One brain, two dumb views

The whole skate game is a single reactive store — [`src/lib/game/store.svelte.ts`](src/lib/game/store.svelte.ts)
(Svelte 5 runes). The 3D scene and the HTML HUD are **pure projections** of it;
neither simulates anything, so they can never drift out of sync. Add a field to
the store and both surfaces see it the same frame.

### The core computation: time as the game mechanic

Motion is modelled with a `timeScale`. Real frame time (`realClock`) always
advances, but the *simulation* advances by `realClock * timeScale`. Slowing
`timeScale` stretches **everything** at once — the swing, the spinning trick,
and crucially the trick-window countdown — so slow-mo literally buys you reading
time. It's one gentle beat (0.66× → 0.52× when you commit a keystroke), eased in
fast and out slow, with a whisper of camera-FOV breathing and a landing hit-stop.
No lens glitch.

The fairness contract that falls out of this: the window's lifetime is measured
in *sim-seconds*, so your real typing time ≈ `windowDuration / timeScale`. When
the slow-mo was softened, the window was widened (`2.4 / speed`) to keep the
longest trick names landable. The pendulum itself is a `sin()` — it naturally
hangs at the lips where velocity → 0, which is exactly where the window opens.

Tricks are **pure data** ([`tricks.ts`](src/lib/game/tricks.ts)): each is just
rotations on three axes (`flip`/`spin`/`shuv`), an air-time, points, and a tier.
The matcher, the HUD, and the 3D animation all read that one table.

### The shared leaderboard (built for ~3000 concurrent players)

- **Server** — [`api/scores.ts`](api/scores.ts), a Vercel serverless function.
  `GET` returns the global top-N; `POST` submits a run. Storage is a single
  **Upstash Redis sorted set**: `ZADD` is atomic (safe under heavy concurrent
  writes) and `ZRANGE…REV` reads the top-N in one cheap call. Guardrails are
  light by design (public, viral board): score clamp, name sanitise, coarse
  per-IP rate limit.
- **Client** — [`leaderboard.ts`](src/lib/game/leaderboard.ts), dependency-free
  and built for every network: per-request timeout (`AbortController`), retry
  with backoff + jitter, and a strict rule that only a trustworthy `200`+JSON
  board ever replaces the cache (a flaky 5xx or a captive-portal page can't
  clobber a good board). Commits are optimistic locally, then adopt the
  server's authoritative top-N. If Redis isn't reachable, it falls back to the
  local board and the game never breaks.

> _Why no Effect/RxJS?_ For this surface a ~40-line AbortController + retry loop
> covers every network condition without shipping a runtime to thousands of
> laptops.

#### It's live — and how it's wired

The shared board is **live in production** on Upstash Redis (KV). The function
reads `KV_REST_API_URL` + `KV_REST_API_TOKEN` (it also accepts
`UPSTASH_REDIS_REST_URL` / `_TOKEN`); with no creds it returns `503` and the
client quietly falls back to the local `localStorage` board, so the game never
breaks. To provision from scratch (or in a fork):

```bash
vercel integration add upstash/upstash-kv --environment production --environment preview
vercel deploy --prod          # env vars only apply to a fresh deployment
```

Or via the dashboard: **Storage / Marketplace → Upstash for Redis → connect**.
Either path auto-injects the `KV_REST_API_*` vars the function expects.

### Tech stack — and why

| Layer        | Choice | Why |
| ------------ | ------ | --- |
| UI framework | [Svelte 5](https://svelte.dev) (runes) | Fine-grained reactivity → the "one store, dumb views" model is natural and cheap. |
| 3D rendering | [Three.js](https://threejs.org) via [Threlte](https://threlte.xyz) | Declarative Three in Svelte components; one `useTask` drives the master loop. |
| Build/dev    | [Vite](https://vite.dev) | Instant HMR; tiny static output. |
| Language     | TypeScript | One typed contract across game logic, scene, and the API function. |
| Backend      | Vercel Functions + [Upstash Redis](https://upstash.com) | Zero-infra serverless; a sorted set is the textbook leaderboard. |
| Lint         | [oxlint](https://oxc.rs) (oxc) | Rust-fast linting; `npm run lint`. |
| Hosting      | [Vercel](https://vercel.com) | Static SPA + the `/api` function deploy together. |

### Project structure

```
api/
└─ scores.ts     # serverless leaderboard (GET top-N / POST a run), sharded per mode
src/
├─ lib/
│  ├─ modes/     # the mode registry — the additive event roster the picker reads
│  ├─ game/      # skate store + ArcadeRun spine, per-event physics, trajectory,
│  │             #   tricks/matcher, leaderboard client, audio + haptics
│  ├─ scene/     # Threlte 3D per event (skate/basketball/billiards/soccer/pingpong),
│  │             #   shared shot-camera + branding
│  └─ ui/        # picker, per-event HUD overlays, logo, marketing copy
├─ App.svelte    # thin router over the registry: picker → mount Scene + Hud
└─ main.ts       # entry point
openspec/        # spec-driven change history (see openspec/changes/)
```

## Local development

Requires Node 22+.

```bash
npm install      # install dependencies
npm run dev      # dev server (HMR) at http://localhost:5173
npm run check    # svelte-check + tsc (app + api)
npm run lint     # oxlint (oxc)
npm run build    # production build → dist/
npm run preview  # serve the production build locally
```

## Deployment

Static SPA + serverless `/api`, both on **Vercel** (config in
[`vercel.json`](vercel.json)) — the leaderboard is live (Upstash provisioned, see
above). **Production ships via the Vercel CLI, not git:** pushing to `main` runs
CI + semantic-release but does *not* deploy. Cut a release explicitly:

```bash
vercel          # preview deployment
vercel --prod   # production deployment (live at ramp-skate-game.vercel.app)
```

## Releases

Versioning is automated with [**semantic-release**](https://semantic-release.gitbook.io/):
every push to `main` inspects the [Conventional Commits](https://www.conventionalcommits.org/)
since the last tag, computes the next semver, updates the changelog + tag, and
publishes a GitHub Release. See [`.releaserc.json`](.releaserc.json).

| Commit prefix       | Release          |
| ------------------- | ---------------- |
| `fix:`              | patch (`x.x.+1`) |
| `feat:`             | minor (`x.+1.0`) |
| `feat!:` / `BREAKING CHANGE:` | major (`+1.0.0`) |

## Roadmap

- **2v2 real-time PvP** — head-to-head runs scored on lives, over a realtime
  transport. Designed, not yet built.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow.
