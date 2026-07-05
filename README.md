# ◣ Ramp Pocket Arcade

**[▶ Play it live → ramp-skate-game.vercel.app](https://ramp-skate-game.vercel.app)**
&nbsp;·&nbsp; deep-links: [`/skate`](https://ramp-skate-game.vercel.app/skate) &nbsp;·&nbsp; [`/hoops`](https://ramp-skate-game.vercel.app/hoops)

[![Ramp Pocket Arcade](docs/shots/home.png)](https://ramp-skate-game.vercel.app)

> Lightweight **finance games** built on the timeless primitives — **probability, timing, completion.**
> Factorio-deep in concept, pocket-light in play. A creative-producer audition piece for **Ramp** by stüssy senik — built with Svelte 5 + Three.js.

Two pocket games in one **2.5D house style**, where every mechanic is a wink at Ramp's pitch:

| Ramp's pitch | …made playable |
| --- | --- |
| **The platform gets smarter with more data** | adaptive difficulty — the game *learns you* and tightens (a `level` rung + a level-up chime) |
| **Save time** | the run/shot clock; every score buys time back |
| **Save money** | the combo multiplier; a hot streak compounds your score |
| **Take your shot** | *"you lose 100% of the shots you don't take"* + the last-shot clutch comeback |

---

## The 1-minute version

- **Ramp Skate** — you auto-ride a pendulum across a half-pipe; at every lip a **trick window** opens and a trick name rides the trail — *type* it (`kickflip`, `360`, `bigspin`) before you drop. Land it on the beat for double points; miss three and your run hits the board.
- **Ramp Hoops** — a 3D, Messenger-instant basketball: **the swipe *is* the shot.** Flick up toward the ramp-branded rim, power has real bite, the ball keeps coming so you get lost in it, and when the clock hits zero you get one **buzzer-beater** — sink it to stay alive.
- **One world.** Both games render on a single shallow, locked **2.5D camera rig** (poster-flat shading, parallax depth) so they read as siblings, not two apps. A slug router (`/`, `/skate`, `/hoops`) makes each deep-linkable.
- **Juice with intent.** Procedural sound + a 112 BPM **musical beat** (act *on* the pulse → 2×), one always-accessible sound toggle, and an **always-visible global leaderboard** (via Redis) so you always see who you're chasing.
- **Clean by construction.** The HUD is laid out in exclusive spatial zones — verified with a bounding-box overlap detector to be **zero-overlap** across both games × desktop + portrait.

**Where it's going:** see **[VISION.md](VISION.md)** — the finance-games paradigm, an Olympic Village of events, a walkable avatar lobby, and the Godot-in-web-shell technical direction, all scoped as v2 milestones. The next near-term step is a **mobile release on this web stack** (installable PWA first, an App/Play-Store wrap later) — specced in [`openspec/changes/add-mobile-release`](openspec/changes/add-mobile-release/). It's a separate track from Godot, which stays reserved for the v2 walkable world only.

---

## The 10-minute version (the engineering)

### One brain, dumb views

Each game is a single reactive store (Svelte 5 runes) — [`game/store.svelte.ts`](src/lib/game/store.svelte.ts) (skate) and [`bball/store.svelte.ts`](src/lib/bball/store.svelte.ts) (hoops). The 3D scene and the HTML HUD are **pure projections** of it; neither simulates anything, so they can't drift out of sync. Add a field to the store and both surfaces see it the same frame. Input is one shared, dependency-free [gesture recogniser](src/lib/input/gesture.ts) (press → drag → release → a vector), so a flick on a phone and a mouse-drag on a laptop produce the same shot.

### The shared 2.5D rig

[`scene/rig.ts`](src/lib/scene/rig.ts) + [`scene/PosterStage.svelte`](src/lib/scene/PosterStage.svelte) own the house look: a flattened low-FOV (≈34°) lens that kills deep-room convergence so depth reads as stacked parallax, plus shared poster lighting/fog/ground. Each game mounts it and only recolours two accent rim-lights — which is what makes the suite feel authored rather than assembled. How each game *flies* the camera lives in [`scene/camera.ts`](src/lib/scene/camera.ts), a **headless, engine-agnostic `CameraDirector`** (pure `{x,y,z}`, zero Three/Threlte imports): each game hands it a per-frame *Shot* and applies the returned *CameraFrame* (pos + look-at + fov + roll). New roster games get the house feel for free, and the frame contract is the seam a future Godot world consumes without a rewrite.

### Hoops: the swipe *is* the shot

Honest projectile motion in world metres. The forward power is *solved* from the rim's distance so every rack is reachable, then nudged by your flick — power has bite (a weak or wild flick sails short/long) but stays anchored near the makeable speed. The catch is an **ellipse**: honest in the lateral aim (the skill), forgiving in depth (power is hard to gauge), so a plausible-good flick drops. Re-rack is ~0.3s — the ball *keeps coming*.

### The musical beat

[`audio/sfx.svelte.ts`](src/lib/audio/sfx.svelte.ts) is a tiny procedural WebAudio engine — every cue (flick, swish, clank, level-up, the beat itself) is synthesised, so there are **zero audio downloads** and it always plays, even offline. A lookahead scheduler clocks a 4/4 groove off the AudioContext (sample-accurate); the games ask `onBeat()` the instant you act, and acting on the pulse pays double. The transport runs even when muted so the visual timing stays fair.

### The shared leaderboard (built for thousands of concurrent players)

- **Server** — [`api/scores.ts`](api/scores.ts), a Vercel function. `GET` returns the global top-N; `POST` submits a run. Storage is a single **Upstash Redis sorted set**: `ZADD` is atomic (safe under concurrent writes), `ZRANGE…REV` reads the top-N in one cheap call. Guardrails: score clamp, name sanitise, coarse per-IP rate limit. *(The client already tags every request with its `game` id — sharding the set per game, `rsk:lb:v1:<game>`, is the next step so Skate and Hoops keep separate boards.)*
- **Client** — [`leaderboard.ts`](src/lib/game/leaderboard.ts), dependency-free: per-request timeout (`AbortController`), retry with backoff + jitter, and a rule that only a trustworthy `200`+JSON board replaces the cache (a flaky 5xx or captive-portal page can't clobber a good board). If Redis is unreachable it falls back to the local board and the game never breaks.

> _Why no Effect/RxJS?_ A ~40-line AbortController + retry loop covers every network condition without shipping a runtime to thousands of laptops.

### Tech stack — and why

| Layer | Choice | Why |
| --- | --- | --- |
| UI framework | [Svelte 5](https://svelte.dev) (runes) | fine-grained reactivity → "one store, dumb views" is natural and cheap |
| 3D rendering | [Three.js](https://threejs.org) via [Threlte](https://threlte.xyz) | declarative Three in Svelte; one `useTask` drives each master loop |
| Audio | hand-rolled WebAudio | procedural SFX + beat, zero asset downloads, offline-safe |
| Build/dev | [Vite](https://vite.dev) | instant HMR; tiny static output |
| Language | TypeScript | one typed contract across game logic, scene, and the API |
| Backend | Vercel Functions + [Upstash Redis](https://upstash.com) | zero-infra serverless; a sorted set is the textbook leaderboard |
| Hosting | [Vercel](https://vercel.com) | static SPA + the `/api` function deploy together; pushes to `main` auto-deploy |

**Where the stack goes — Threlte now, Godot only for the world.** The whole pocket-game roster (Treasury → stacking, Travel → routing, Cards → matching) **stays on this Svelte 5 + Threlte web stack** — the loops are simple, the bundle is tiny, and *zero downloads / always loads, even offline* is a feature, not an accident. **Godot enters at exactly one milestone: the walkable avatar lobby + sandbox** (a real 3D world with physics and many concurrent players), and even then as an HTML5/WASM world **embedded inside this web shell — not a rewrite**. The pocket games never migrate; only the "world" does, and leaderboard/identity stay web-native throughout. Full v2 roadmap in **[VISION.md](VISION.md)**.

### Project structure

```
api/scores.ts          # serverless leaderboard (GET top-N / POST a run)
src/
├─ App.svelte          # the shell: slug → view, mounts the one sound toggle
├─ lib/
│  ├─ shell/           # arcade router + home marquee + sound toggle
│  ├─ scene/           # shared 2.5D rig + poster stage; skate's 3D world
│  ├─ skate/           # skate cartridge (Canvas + inputs)
│  ├─ bball/           # hoops cartridge: 3D scene + store + HUD
│  ├─ audio/           # procedural SFX engine + musical beat
│  ├─ input/           # shared pointer gesture recogniser
│  ├─ game/            # skate store (brain), tricks, leaderboard client
│  └─ ui/              # shared HUD primitives (LiveBoard), marketing copy
VISION.md              # the v2 roadmap / creative direction
openspec/              # spec-driven change history
```

## Local development

Requires Node 22+.

```bash
npm install      # dependencies
npm run dev      # dev server (HMR)
npm run check    # svelte-check + tsc (app + api)
npm run lint     # oxlint
npm run build    # production build → dist/
```

## Deployment

Static SPA + serverless `/api`, both on **Vercel** ([`vercel.json`](vercel.json) — note the SPA rewrite so deep links resolve). Connected to Git: **every push to `main` auto-deploys to production.** The global leaderboard activates once Upstash Redis is connected to the project (it auto-injects `KV_REST_API_URL` + `KV_REST_API_TOKEN`); until then the client uses the local board.
