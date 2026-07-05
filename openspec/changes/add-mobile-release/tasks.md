## 1. Manifest + install metadata

- [ ] 1.1 Add `public/manifest.webmanifest`: name/short_name, theme + background
      colour (matched to the shell), `display: standalone`, orientation, start_url
- [ ] 1.2 Generate maskable app icons (192/512 + maskable) under `public/`
- [ ] 1.3 Wire `index.html`: manifest link, `theme-color`, apple-touch-icon +
      `apple-mobile-web-app-*` meta for iOS standalone

## 2. Service worker (offline guarantee)

- [ ] 2.1 Add the SW build path (`vite-plugin-pwa`/Workbox, or hand-rolled) and
      register it from the shell
- [ ] 2.2 Precache the app shell + hashed build assets (skate + hoops + shell)
- [ ] 2.3 Exclude `/api/*` from the SW — the leaderboard stays network-only
- [ ] 2.4 Build-keyed cache versioning + "refresh for the latest" prompt
      (never swap mid-run)

## 3. Install affordance

- [ ] 3.1 Android/Chrome: capture `beforeinstallprompt`, show a quiet custom
      install button
- [ ] 3.2 iOS Safari: show a small dismissible "Add to Home Screen" hint
- [ ] 3.3 Dismissal is remembered; never nags; respects reduced-motion

## 4. No-regression guardrails

- [ ] 4.1 HUD stays zero-overlap in standalone (desktop + portrait), re-verified
- [ ] 4.2 Leaderboard offline fallback still works behind the SW (board not cached)
- [ ] 4.3 Sound toggle still always-accessible; audio starts on first gesture (iOS)

## 5. Verify

- [ ] 5.1 `npm run check` + `npm run lint` clean
- [ ] 5.2 Installs to home screen + launches standalone on iOS Safari + Android
      Chrome
- [ ] 5.3 Airplane-mode smoke test: both games fully playable offline after first load
- [ ] 5.4 Redeploy → update prompt appears and a fresh build lands (no stale pin)
- [ ] 5.5 Lighthouse PWA / installability audit passes

## 6. Milestone 2 — native store wrap (DEFERRED, do not start here)

- [ ] 6.1 (later) Capacitor wrap of the same web build → App Store + Play Store
