## Context

The arcade is a static SPA on Vercel (Vite build → `dist/`, plus the `/api`
serverless function for the leaderboard). It already ships **zero game assets** —
every visual is drawn, every sound synthesised — and a slug router serves `/`,
`/skate`, `/hoops` via an SPA rewrite. That means the offline story is almost
free: there's a tiny, finite set of build artifacts and nothing streamed at
runtime. What's missing is the manifest + service worker that make the browser
treat it as an installable, offline-guaranteed app.

This is deliberately the **web-stack** mobile path. Godot is not involved and is
reserved for the future walkable-world milestone only.

## Goals / Non-Goals

**Goals (Milestone 1):**
- Installable to the home screen on iOS Safari + Android Chrome, launching
  standalone (no browser chrome).
- Fully playable offline after first load — both games + the shell.
- Updates roll cleanly when a new build deploys (no stale-asset lock-in).
- Zero regression to the HUD layout, leaderboard fallback, or sound toggle.

**Non-Goals:**
- Native store listings / Capacitor — scoped below but deferred to Milestone 2.
- Push notifications, background sync, or any new server capability.
- Caching the live leaderboard — `/api/scores` must stay network-only.
- Any Godot / native-engine work — out of scope entirely.

## Decisions

- **Service worker via `vite-plugin-pwa` (Workbox), not hand-rolled.** It wires
  precaching of the exact hashed build manifest automatically, handles SW
  lifecycle/versioning, and injects the registration — far less footgun than a
  hand-written SW for a finite asset set. A hand-rolled SW is the fallback if we
  want zero new build deps; the precache-the-build-manifest behaviour is the
  requirement either way.
- **Precache the app shell + hashed assets; network-only for `/api`.** The build
  output is small and finite, so `precache` (cache-first) gives instant offline
  load. `/api/scores` is explicitly excluded from the SW (no caching) so the
  board stays live and the existing `no-store` + local-fallback behaviour is
  untouched.
- **`display: standalone`, locked-ish orientation.** The HUD is authored for
  desktop + portrait with a verified zero-overlap; standalone launch preserves
  that. Orientation hint matches how each game actually plays.
- **Update model: prompt, don't auto-swap mid-run.** On a new SW, surface a quiet
  "refresh for the latest" affordance rather than reloading under a player's
  hands — a swap mid-run would break the session the leaderboard cares about.
- **Install affordance is quiet + platform-aware.** Capture `beforeinstallprompt`
  on Android/Chrome for a custom button; on iOS (no prompt API) show a small,
  dismissible "Add to Home Screen" hint. Never nag; dismissable and remembered.

## Risks / Trade-offs

- **iOS PWA limits.** No `beforeinstallprompt`, stricter SW storage eviction, and
  WebAudio needs a user gesture to start. Mitigation: manual A2HS hint; the audio
  toggle already gates sound behind a tap, so the gesture requirement is met.
- **Stale assets.** A misconfigured SW can pin an old build. Mitigation: Workbox
  precache keyed to the build hash + the prompt-to-update flow; verify an update
  actually lands after a redeploy.
- **Accidentally caching the board.** If the SW caught `/api`, the leaderboard
  would freeze. Mitigation: explicit `/api` exclusion is a tested requirement.
- **New build dependency** (`vite-plugin-pwa`). Trade-off accepted for a correct
  precache manifest; the hand-rolled SW fallback exists if we reject the dep.

## Milestone 2 — Native store presence (deferred, not implemented here)

When the PWA is proven, wrap the **same** `dist/` web build with **Capacitor**
to produce App Store + Play Store apps — no rewrite, one codebase. Scope when
picked up: add `@capacitor/core` + platform projects, native splash/icons, a
thin native shell, store metadata/screenshots, and the Apple ($99/yr) + Play
developer accounts. Explicitly **out of scope for this change** — listed so the
path is on record, not so it's built now.
