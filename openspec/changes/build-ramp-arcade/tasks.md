## 1. Arcade shell — route per game (`/`, `/skate`, `/hoops`)

- [x] 1.1 Arcade store with a `view` and `play/home` (state-based first pass)
- [x] 1.2 `Home.svelte` composed marquee + game-card picker
- [x] 1.3 `App.svelte` switches view; back-to-arcade chrome per game
- [x] 1.4 Promote `view` to a real **slug router**: `/`, `/skate`, `/hoops`
- [x] 1.5 Read `location.pathname` + listen to `popstate`; navigate via `pushState`
- [x] 1.6 Deep-link + refresh works on `/skate` + `/hoops` (verified in dev; SPA rewrite present)
- [x] 1.7 Base-path-safe slug join (works under any deploy base)

## 2. UI separation at the right level

- [x] 2.1 Per-game `*Game.svelte` cartridge owns inputs + frame loop
- [x] 2.2 Stores hold all state; HUDs are pure views
- [x] 2.3 Shared gesture recogniser + leaderboard client (no copies)
- [ ] 2.4 Extract shared HUD primitives (board rows, stat pills, ready/over card)
      into shared components used by both games
- [ ] 2.5 Audit each component for a single responsibility (no layout math in stores,
      no state in views)

## 3. Opinionated, disciplined cameras

- [x] 3.1 Skate: remove idle sway/bank; calm hold + small landing kick
- [x] 3.2 Hoops: add a virtual camera (viewport transform) framing ball→hoop
- [x] 3.3 Hoops: gentle lead toward the shot apex (no constant pan)
- [x] 3.4 Hoops: restrained make-cam (small punch-in + brief hold + slow settle)
- [x] 3.5 Respect `prefers-reduced-motion` (no camera punch when set)

## 4. Hoops game

- [x] 4.1 Swipe-to-shoot parabola physics (height-scaled gravity)
- [x] 4.2 Live aim arc preview that uses the same clamp as the shot
- [x] 4.3 Make / swish / clank detection + scoring + combo
- [x] 4.4 30s shot clock; makes buy time; over on zero
- [x] 4.5 NY-Knicks court + backboard badge branding
- [ ] 4.6 Re-tune to the "good format" feel: shot tolerance, gravity, net swish FX

## 5. Touch input (no keyboard required)

- [x] 5.1 Shared pointer-events gesture recogniser (tap / swipe / flick)
- [x] 5.2 Skate: swipe-up lands the lit trick; tap/click the chip; type the name
- [x] 5.3 Hoops: swipe to shoot
- [x] 5.4 Remove all soft-keyboard summoning; name entry optional + prefilled

## 6. Adaptive difficulty

- [x] 6.1 Skate: `skill` from reaction + streak → pace, window, tier; `level` HUD
- [x] 6.2 Hoops: `skill` → hoop drift + rim tolerance; `level` HUD
- [x] 6.3 Jittered timing so the beat is unpredictable

## 7. Pocket / portrait + verify

- [ ] 7.1 Verify both games one-handed in portrait; fix layout breaks
- [x] 7.2 `npm run check` + `npm run lint` clean
- [x] 7.3 In-browser smoke: skate tap/flick/wrong-tap; hoops swipe make + aim arc
- [ ] 7.4 Ship: commit + Vercel deploy; confirm `/skate` + `/hoops` deep links live
