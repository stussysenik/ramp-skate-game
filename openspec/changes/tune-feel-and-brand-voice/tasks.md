## 1. Tame the slow-motion

- [x] 1.1 Halve the cinematic shader coefficients in `cinematic.ts` (blur,
      chromatic aberration, saturation lift, grain)
- [x] 1.2 Soften `SLOWMO_WINDOW` (0.5→0.66) and `SLOWMO_TYPING` (0.32→0.52) in
      `store.svelte.ts`
- [x] 1.3 Thin the letterbox bars in `Hud.svelte` (6.2vh→3.0vh at peak)

## 2. Keep the loop fair

- [x] 2.1 Widen the trick window `2.15/speed → 2.4/speed` and document the
      sim-time / real-time coupling inline

## 3. Establish the brand voice

- [x] 3.1 Add `"get on ramp"`, `cue`, `again`, and `tagline` to `COPY` in
      `marketing.ts`; update the file header to explain the two phrases
- [x] 3.2 Wire the start CTA, run-over CTA, and tagline through `COPY` in
      `Hud.svelte`
- [x] 3.3 Add a quiet, tracked `.tagline` style in `app.css`

## 4. Verify

- [x] 4.1 `npm run check` (svelte-check + tsc) passes — 0 errors, 0 warnings
- [x] 4.2 `npm run build` produces a clean production bundle
