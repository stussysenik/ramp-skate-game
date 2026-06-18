## Context

The game is a single-reactive-store design: `store.svelte.ts` (Svelte 5 runes)
is the only brain; the 3D scene and the HTML HUD are pure views over it, and
tricks are pure data. Time is modelled with a `timeScale` — real frame time
always advances, but the simulation advances by `realClock * timeScale`, so
slowing `timeScale` stretches the swing, the spin, AND the trick-window
countdown together. A single `slowmo` value (0→1) drives every cinematic effect
from one dial. This architecture is sound and is intentionally left unchanged.

## Goals / Non-Goals

**Goals:**
- Make the slow-mo beat read as one legible moment, not a trip.
- Keep the core loop fair after softening dilation.
- Give the brand a voice through copy alone, kept data-driven.

**Non-Goals:**
- No refactor of the store, scene graph, or trick data model.
- No new gameplay systems, no new dependencies.
- No expansion of the brand layer into a funnel.

## Decisions

- **Tune from constants, not new code.** Every change is a coefficient or a
  copy string. The slow-mo "look" already routes through one `uIntensity`
  uniform and one `slowmo` getter, so halving the shader coefficients and
  raising the two `SLOWMO_*` constants is the whole fix. Minimal diff, maximal
  legibility.
- **Preserve the slow-mo intensity range, soften its output.** `slowmo` still
  spans 0→1 (its denominator tracks `SLOWMO_TYPING`), so the HUD/letterbox math
  needs no rewrite; the effect is calmed by lowering the shader coefficients and
  the bar multiplier instead.
- **Compensate the window for lost dilation.** Window lifetime is in
  sim-seconds; real typing time = `windowDur / timeScale`. Raising the typing
  time-scale 0.32→0.52 cuts real typing time ~38%, so `windowDur` goes
  2.15→2.4 to keep the longest trick names landable. This coupling is the one
  non-obvious computation and is documented inline.
- **One hook, one wink.** `"get on ramp"` is the CTA; `"time is money. land
  both."` is the single tagline. Both live in `COPY` so the view stays dumb.

## Risks / Trade-offs

- **Window too easy/hard:** widening to 2.4 is a feel estimate, not a measured
  value. Trade-off accepted; it is a one-number tweak if playtesting disagrees.
- **Less spectacle:** softer slow-mo trades some "wow" for repeat-play comfort —
  the explicit intent of this change.
- **Tagline taste:** a brand wink risks reading as a sell. Mitigated by keeping
  it to one small, tracked line and nothing else.
