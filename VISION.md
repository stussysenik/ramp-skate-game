# Ramp Pocket Arcade — the vision

> **Lightweight finance games built on the timeless primitives — probability, timing, completion.**
> Factorio-deep in concept, pocket-light in play. A five-minute break that sells the Ramp instinct: move fast, waste nothing, win the line.

This is a creative-producer audition piece by **stüssy senik**. The thesis: the most addictive games aren't complicated — they're a clean loop built on a primitive your brain can't put down (a parabola you can *almost* sink; a beat you can *almost* land on; a rank you're *one run* from taking). Ramp's pitch maps onto those primitives exactly:

| Ramp pitch | Made playable |
|---|---|
| **The platform gets smarter with more data** | adaptive difficulty — the game *learns you* and tightens (the `level` rung, the level-up chime) |
| **Save time** | the run/shot clock; every score buys time back |
| **Save money** | the combo multiplier; a hot streak compounds |
| **Take your shot / don't leave money on the table** | "you lose 100% of the shots you don't take"; the last-shot clutch revive |

The arcade is the proof-of-concept for a paradigm: **a village of finance games, each a wink at a Ramp product.**

---

## Shipped — v1 (this repo, the web arcade)

A complete, polished, demoable arcade. One **2.5D house style** (a shared, flattened Threlte rig) so every game reads as a sibling.

- **Ramp Skate** — ride the pipe, land the trick on the beat.
- **Ramp Hoops** — flick-to-shoot 3D basketball (Messenger-instant feel): the swipe *is* the shot, power has real bite, the ball keeps coming, and the **last-shot clutch** drags you back from the buzzer.
- **Shared systems**: slug router (`/`, `/skate`, `/hoops`), procedural **sound design + a musical beat** with an on-beat double-points bonus, one always-accessible sound toggle, **always-visible per-category leaderboards** (chase the desk next to you), and **Ramp-forward branding** (wordmark, Bill Pay courtside boards) kept clean — nothing overlaps.

Stack: Svelte 5 + Threlte (Three.js), procedural WebAudio, zero game-asset downloads (everything synthesised/drawn, so it always loads — even offline).

---

## Roadmap — v2 and beyond (scoped, not yet built)

Each is its own milestone. Discipline: **ship v1 first**, then take these one at a time.

### 1. The Olympic Village — a roster of finance events
Grow from two games to a **village of pocket events**, each mapped to a Ramp product and a primitive:
- **Bill Pay → Hoops** (timing + probability) — *shipped foundation.*
- **Expense → Skate** (timing + completion) — *shipped foundation.*
- **Treasury → a stacking/balance game** (probability, risk).
- **Travel → a routing game** (timing, pathing — graph theory made playable).
- **Cards → a matching/categorisation game** (completion, set theory).

### 2. Avatar + walk-around lobby (Roblox-style)
The arcade home becomes a small **walkable village**: **create an avatar or enter as a guest**, walk between game cabinets, see other players' standings as banners. The "beat the desk next to you" tagline made literal.

### 3. Build / sandbox mode (Minecraft-style)
A creative **finance-builder**: arrange the village, place your own cabinets, decorate with Ramp products. Showcases real-time interaction + persistence.

### 4. CS / discrete-math showcase
Lean into the thesis explicitly: each game annotated as a **demonstration of a CS primitive** — probability (shot tolerance), timing (the beat window), completion (the trick word), graph theory (routing), categorisation (matching). A recruiter sees the *systems thinking* under the fun.

### Technical direction (when scope warrants)
v1 proves the loop on the **web stack** (shipped, fast, demoable). For the richer v2 (avatars, physics, a walkable world), the credible architecture is **web as the app shell + a game engine for the world** — **Godot** exported to HTML5/WASM, embedded in the shell, with the leaderboard/identity services staying web-native. *This is a deliberate v2 migration, not a v1 rewrite — the web arcade ships first and stays the front door.*

---

*"Time is money. Land both."*
