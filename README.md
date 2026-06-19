# 🛹 Ramp Skate

**Get on Ramp.** Type the trick, land the air. A keyboard-driven 3D half-pipe
skating game — a creative-producer audition piece for Ramp, built with Svelte 5
and Three.js.

---

## The 1-minute version

You auto-ride a pendulum across a half-pipe. Every time you rise toward a lip, a
**trick window** opens and a trick name rides the trail — you race to *type* it
(`kickflip`, `360`, `bigspin`) before you drop. Land it and the score + combo
climb; miss three and your run goes on the **global leaderboard**.

- **The hook is the pun.** *Get on Ramp* = drop in on the ramp / switch to Ramp.
  One earned wink — *“time is money. land both.”* — riffs on Ramp's own line.
- **It reads clean.** One gentle slow-mo beat per window (no trippy lens FX), a
  bold-but-disciplined poster palette (≈60/30/10, lime as the 10% accent), and
  type that carries hierarchy on its own.
- **Everyone can play.** Keyboard on desktop, big tap-chips + soft-keyboard on
  mobile, and a shared leaderboard built to survive any network.

Play it, then read on if you want the engineering.

## The 10-minute version

### One brain, two dumb views

The whole game is a single reactive store — [`src/lib/game/store.svelte.ts`](src/lib/game/store.svelte.ts)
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
└─ scores.ts     # serverless leaderboard (GET top-N / POST a run)
src/
├─ lib/
│  ├─ game/      # store (the brain), tricks, matcher, leaderboard client
│  ├─ scene/     # Threlte 3D: ramp, skater, neon trail, floating branding
│  └─ ui/        # HUD overlay, logo, marketing copy
├─ App.svelte    # composes the canvas + HUD, owns the physical keyboard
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
