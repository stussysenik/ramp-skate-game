# Design — Ramp Olympics suite engine

## Context

Two events are live (skate, basketball). The suite must reach five events at a
consistent, audition-grade bar. The risk is divergence: each event re-deriving
camera framing, physics feel, and branding from scratch. This doc records the
decisions so the remaining events inherit them.

## Goals / Non-goals

- **Goal:** one shared engine + three cross-cutting conventions (camera,
  physics, branding) that every event obeys, so adding an event is small.
- **Goal:** preserve the shipped skate experience byte-for-byte (no regression).
- **Non-goal:** real-time PvP, accounts, persistence beyond the existing
  Upstash-backed per-mode board.

## Engine: `ArcadeRun` base

Skate's `store.svelte.ts` is bespoke and stays untouched. Every *other* event
extends an abstract `ArcadeRun` (`run.svelte.ts`) that owns the boilerplate:
`phase` (ready/playing/over), a `timeLeft` run clock, `score`/`combo`/`best`
with a combo multiplier, and the global per-mode leaderboard (board load/refresh,
name entry, optimistic commit, name memory). Subclasses implement only:

- `reset()` — rack a fresh run's world
- `step(dt)` — advance physics one real-time tick

The base calls `step()` every frame and ends the run when `timeLeft` hits zero.
This is why a new event is ~one physics file + one scene + one HUD.

Rationale: skate proved the loop; copying its phase/leaderboard logic four times
would rot. Extracting a base for the *new* events (not retrofitting skate) gets
reuse without risking the shipped game.

## Shot-camera convention (the "it's not a parabola" fix)

A projectile arc lives in the vertical plane containing the firing direction. If
the camera sits *on that plane's axis* (e.g. directly behind a straight-on
shot), the plane is viewed edge-on and the parabola projects to a vertical line
— it stops reading as an arc. Two rules follow:

1. **Off-axis ¾ framing.** The camera is offset on elevation *and* laterally
   (e.g. `position ≈ (±6, 6–7, 15–17)`), looking at the play volume. The lateral
   offset is what reveals arc curvature; the elevation reveals the target's
   opening (you see *into* the rim/pocket so a make is legible).
2. **Foreground subject, framed target.** The thing you control (ball, cue) sits
   in the lower foreground; the target is framed with court/table space between
   them, so subject and target never overlap in screen space.

When the target is fixed in world space, the camera is fixed too (no drift);
success adds only a short decaying shake kick (shared with skate's feel).

## Game-physics convention

- **Physical objects stay put.** Anything that should feel bolted down (hoop,
  pocket, net, table rail) never moves in world space. Difficulty comes from
  moving the *player's* position/spot or from timing — never by sliding a
  physical object around (which reads as broken). Basketball learned this:
  spot-shooting (you move, the hoop doesn't) replaced a gliding hoop.
- **Solved launch.** The forward launch speed is solved from the target distance
  so every spot/angle is reachable; the player's input modulates power around the
  ideal (under = short, over = long) and aims laterally. No "dead zones" where a
  target can't be reached at any input.
- **Visible aim trajectory (geometry on screen).** While aiming, render the math:
  a faint **guide** arc (the perfect solution into the target) plus a brighter
  **live preview** of the current drag. Drag-to-aim, release-to-fire. This is the
  "bring geometry and math into the games" requirement, made literal.
- **Forgiving, with a skill window.** Tolerances (rim/pocket radius, timing
  window) are generous enough to feel good on first touch, but a real
  over/under/mis-aim still misses.

## Event-branding convention

Each event advertises one Ramp product — the branding *is* the campaign:

| Event | Ramp product | Hook |
|---|---|---|
| Skate | the platform — *time is money* | "ride the lip, flick the trick, bank the air" |
| Basketball | **Bill Pay** | "nothing but net — every bill paid clean" |
| Billiards | **Treasury** | "read the angle, bank the shot, stack the yield" |
| Soccer | **Travel** | "bend it past borders, expensed on landing" |
| Ping Pong | **Expense** | "trade the rally, catch every point" |

The product appears on the picker tile and as **prominent** in-world signage
(center-court / table-side / pitch-side boards) — visible, not hidden, but never
occluding the active subject. A Knicks/NYC accent thread (royal blue → orange,
the existing trick heat ladder) runs across every arena; Ramp lime stays the
brand mark. No real Knicks IP — color homage only.

## Input convention

Touch is the primary surface: a **flick** is the universal verb (swipe to do a
trick / shoot / strike). Desktop falls back to **keyboard** where it fits (skate
typing; menu Enter/Space). Each mode owns its own input handler; skate's
hardware-keyboard router stays gated to skate.

## Skate as a dance/rhythm game (touch)

Today skate's flick lands any trick directly. The intended feel is a *timing*
game: when the trick window opens it names a target trick (with its flick
glyph); you must perform **that** gesture **within the window**. Right
gesture + right time = land; wrong gesture or an expired window = bail. Desktop
keeps "type the trick name" (keyboard mode). Gesture-targeted runs draw targets
from the 8 flick-mapped hero tricks so every target is performable by gesture.

## Risks / trade-offs

- Extracting `ArcadeRun` adds an abstraction; justified at ≥3 events, and skate
  is exempt so the shipped game is never at risk.
- Drawing the aim guide risks feeling like hand-holding; mitigated by making the
  guide faint/animated and the live preview the bright element, and by keeping a
  genuine miss window.
- Heavy in-world branding risks clutter; mitigated by the "visible but never
  occluding the subject" rule and the existing clean/Airbnb aesthetic.
