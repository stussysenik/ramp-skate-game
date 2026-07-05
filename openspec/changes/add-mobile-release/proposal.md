## Why

The arcade is already *playable* on a phone — touch input is shipped and the
games run in mobile Safari/Chrome — but it isn't *released* on mobile. There's
no home-screen presence, no offline guarantee a player can rely on, and nothing
that reads as "an app." For a public, shareable audition piece, "open this URL"
leaves the install/retention moment on the table.

This change ships the mobile-release path **on the existing web stack** (Svelte 5
+ Threlte + Vite, deployed on Vercel). It does **not** introduce Godot: a native
engine buys nothing for the pocket games we already have, and would be a
months-long rewrite. Godot stays reserved for the future walkable-world milestone
only (see VISION.md). Mobile release and the v2 world are independent tracks.

The suite's "zero-download, everything synthesised/drawn, always loads — even
offline" property is the foundation: a service worker turns that latent offline
capability into a guarantee, with almost nothing to cache.

## What Changes

**Milestone 1 — Installable PWA (this change):**
- Add a web app manifest: name/short_name, maskable icons, theme + background
  colour matched to the shell, `display: standalone`, sensible orientation.
- Add a service worker that precaches the app shell + hashed build assets so the
  whole arcade (skate + hoops + shell/router) loads instantly and works fully
  offline; cache versioning keyed to the build so updates roll cleanly.
- Home-screen installability verified on iOS Safari + Android Chrome.
- A quiet, dismissible install affordance (respecting `beforeinstallprompt`
  where available; an iOS "Add to Home Screen" hint otherwise).
- Hard constraint: **no regression** to the zero-overlap HUD, the leaderboard's
  offline fallback, or the always-accessible sound toggle.

**Milestone 2 — Native store presence (scoped here, deferred):**
- Wrap the same web build with Capacitor for App Store + Play Store. Documented
  as a follow-up section in design/tasks; **not implemented in this change.**

## Capabilities

### New Capabilities
- `mobile-pwa`: an installable, offline-guaranteed Progressive Web App across all
  currently-playable games and the shared shell, on the existing web stack.

### Modified Capabilities
<!-- none -->

## Impact

- New: `public/manifest.webmanifest`, app icons under `public/`, a service worker
  (`src/sw.ts` or a Vite PWA plugin config), an install-prompt UI in the shell.
- Changed: `index.html` (manifest + theme-color + apple meta tags), `App.svelte`
  / shell (mount the install affordance + SW registration), `vite.config.ts`
  (PWA/SW build wiring).
- Deps (M1): a service-worker build path — either `vite-plugin-pwa` or a small
  hand-rolled SW (decided in design).
- Deps (M2, deferred): `@capacitor/*` — not added now.
- Deploy: still static SPA + `/api` on Vercel; the SW must respect the existing
  SPA rewrite and never cache `/api/scores` (the board stays live/no-store).
- Godot: explicitly out of scope; reserved for the v2 walkable world.
