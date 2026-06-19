# Tasks

## 1. Engine + conventions (foundation)
- [x] 1.1 Confirm `ArcadeRun` base (`run.svelte.ts`) covers phase/timer/combo/board; document the `reset()`/`step()` contract a new event implements
- [x] 1.2 Confirm registry descriptor carries `product`; picker renders product tag + double-meaning blurb for every event
- [x] 1.3 Add a reusable shot-camera helper/preset (off-axis ¾, foreground subject, framed target opening, fixed-when-target-fixed, shake-on-success) usable by every shot event — `scene/shotCamera.ts`
- [x] 1.4 Add a reusable aim-trajectory helper (guide arc + live drag preview) and a solved-launch helper, shared by shot events — `game/trajectory.ts` (`sampleParabola` + `solveLaunchSpeed` + `horizFrame`)
- [x] 1.5 Add a reusable focal-position helper (named, real, symmetric spots) for spot-based events — `game/focalSpots.ts`
- [x] 1.6 Add a reusable product-billboard texture + court/table/pitch branding placement rule (visible, never occluding subject) — `logoTexture.makeProductBillboard` + scene placement off the subject
- [x] 1.7 Verify: `npm run check` + `npm run lint` + `npm run build` green; skate plays byte-for-byte as shipped (skate source untouched, verified)

## 2. Basketball — bring to spec (three-point contest)
- [x] 2.1 Replace random spots with recognizable focal spots (free-throw, 3pt wings/corners/top) rotating each shot
- [x] 2.2 Real court geometry (key, free-throw line, 3pt arc to NBA-style proportions)
- [x] 2.3 Apply the off-axis ¾ camera preset so the arc reads as a parabola and the rim opening is visible; ball in foreground, separate from rim
- [x] 2.4 Scoring by spot value (3pt > FT), swish bonus, combo, and a money-ball
- [x] 2.5 Keep fixed hoop; verify every spot reachable (solved launch) and aim trajectory drawn
- [x] 2.6 Bill Pay signage visible, not occluding; Knicks accent court
- [x] 2.7 Verify: makes land from every spot (sim sweep PASS); manual playtest reads as a parabola (straight-on + wing); board round-trip works

## 3. Billiards — Treasury
- [x] 3.1 Fixed table + pockets; cue aim + power with cue line and bank (reflection) path drawn
- [x] 3.2 Elastic ball collisions + pocket capture; combo scoring; bank-shot bonus
- [x] 3.3 Treasury signage table-side; per-mode board; timed run-the-table contest
- [x] 3.4 Verify: angles/banks read correctly; check/lint/build green; board round-trip

## 4. Soccer — Travel
- [x] 4.1 Fixed goal + keeper; rotating recognizable kick spots; flick sets power/direction/curve with bent trajectory drawn
- [x] 4.2 Keeper difficulty escalates; goal scoring + combo + bonus kick
- [x] 4.3 Travel signage pitch-side; per-mode board; timed contest
- [x] 4.4 Verify: curve reads; check/lint/build green; board round-trip

## 5. Ping pong — Expense
- [x] 5.1 Fixed table; timed rally returns with placement and real bounce angles
- [x] 5.2 Escalating pace; rally/placement scoring + combo + smash bonus
- [x] 5.3 Expense signage table-side; per-mode board; timed contest
- [x] 5.4 Verify: timing/placement reads; check/lint/build green; board round-trip

## 6. Skate — dance-game timing gestures
- [x] 6.1 Touch: require the target trick's gesture within the window (right gesture + right time lands; wrong/expired bails)
- [x] 6.2 Bias gesture-run targets to the 8 flick-mapped hero tricks
- [x] 6.3 Desktop: keep keyboard "type the trick" mode
- [x] 6.4 Verify: gesture timing lands/bails correctly; desktop typing unchanged; check/lint/build green

## 7. Suite finish
- [x] 7.1 Picker: 5 live events, product tags, Knicks/NYC thread consistent
- [x] 7.2 Per-mode leaderboards verified — local persistence + name memory round-trip confirmed for all five modes (namespaced `rsk.lb.<mode>.v1`); production board awaits Upstash provisioning (separate infra step)
- [x] 7.3 Per-mode code-splitting done — lazy Scene/Hud + a lazy `ModeStage` (the only three.js/Canvas owner), so the picker ships ~53 kB and three.js (~723 kB) loads only on mode select
- [x] 7.4 Archived/abandoned the superseded `add-ramp-olympics` change (`openspec archive --skip-specs`)
