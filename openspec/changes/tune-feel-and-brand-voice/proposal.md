## Why

The slow-motion beat that opens on every trick window was over-directed — deep
0.32× bullet-time stacked with heavy radial blur, chromatic aberration, a
saturation lift, grain, and 6vh letterbox bars. Played back-to-back it read as
"trippy" rather than as a single, legible dramatic moment, which undercuts the
core loop's job: give the player room to read and type the trick.

This piece is also a creative-producer audition for Ramp. The brand layer was
present but voiceless. Establishing the right copy — **"get on ramp"** — turns
the central pun (drop in on the ramp / switch to Ramp) into the hook, and lets
one earned line speak to what Ramp's team cares about (time, money, speed)
without turning a craft demo into a billboard.

## What Changes

- Remove the cinematic lens-FX layer entirely — chromatic aberration ("diffraction"),
  radial zoom-blur, saturation lift, grain, and letterbox bars — plus a
  duplicate `<Postprocessing/>` mount that was stacking two EffectComposers and
  causing the smeared/glitched motion. The scene now renders crisp.
- Soften time-dilation from 0.5/0.32 to 0.66/0.52 (window / typing) — one clean
  hang, not deep bullet-time — expressed only through time + a faint FOV breath.
- Widen the trick window from `2.15/speed` → `2.4/speed` sim-seconds to restore
  the real reading/typing time lost when slow-mo was softened (window time is
  measured in sim-seconds, so less dilation = less wall-clock time per window).
- Establish brand voice: `"get on ramp"` becomes the start-screen hero CTA, and
  a single tracked wink — `"time is money. land both."` (a riff on Ramp's
  "Time is money. Save both.") — sits quietly under the explainer.

## Capabilities

### New Capabilities
- `slow-mo-feel`: the time-dilation + cinematic-effect beat that opens on each
  trick window, and the contract that keeps the trick window fair as dilation
  changes.
- `brand-voice`: the copy layer — the "get on ramp" hook and the restrained
  Ramp-aware tagline, kept data-driven in `marketing.ts`.

### Modified Capabilities
<!-- No pre-existing specs in openspec/specs/; nothing to modify. -->

## Impact

- `src/lib/scene/cinematic.ts` — shader effect coefficients.
- `src/lib/game/store.svelte.ts` — `SLOWMO_WINDOW`, `SLOWMO_TYPING`, `windowDur`.
- `src/lib/ui/Hud.svelte` — letterbox bar height, CTA + tagline wiring.
- `src/lib/ui/marketing.ts` — copy source of truth.
- `src/app.css` — `.tagline` style.
- No dependency, API, or build changes. Static SPA; verified by `npm run check`
  + `npm run build`.
