# Ramp Olympics

Five 30-second Three.js arcade events sit behind one picker and one leaderboard each.

**Reviewed 2026-11-27** · 2026-06-18 → 2026-06-28 · 28 commits

- **What it is** — A Svelte 5 / Threlte suite of skate, basketball, billiards, soccer and ping-pong events with a global board per event.
- **Focus** — A Ramp audition piece where every event isolates one timing mechanic and one product pun.
- **Learning outcome** — Register a new event as a descriptor plus two lazy components and it appears without touching the other four.
- **Innovation** — The shared run spine wraps skate's original store rather than rewriting it, so the deepest, already-live game cannot regress.
- **Build** — 10 days, 28 commits

## Screenshots / evidence

No captured visual surface — the repo commits no screenshots; the games run against a live Upstash-backed board.

## Run

```bash
npm install      # install dependencies
npm run dev      # dev server (HMR) at http://localhost:5173
npm run check    # svelte-check + tsc (app + api)
npm run lint     # oxlint (oxc)
npm run build    # production build → dist/
npm run preview  # serve the production build locally
```

## Details

- Skate models slow-mo as `timeScale`: real clock advances, simulation advances by `realClock * timeScale`, and trick windows are measured in sim-seconds.
- The leaderboard client uses AbortController, backoff with jitter, and only lets a trustworthy 200 + JSON board replace a cached one.
