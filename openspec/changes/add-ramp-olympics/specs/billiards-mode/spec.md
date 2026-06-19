## ADDED Requirements

### Requirement: Cinematic billiards mode

The app SHALL provide a billiards mode with deterministic 2D physics rendered in
Three.js: elastic ball-to-ball collisions, cushion reflection, and pocket
capture, at 60fps with no glitchy FX.

#### Scenario: Potting a ball scores

- **WHEN** a struck ball enters a pocket
- **THEN** it is removed, the player scores, and a slow-mo beat punctuates the pot

#### Scenario: Aim and power

- **WHEN** the player sets an aim direction and releases the power meter
- **THEN** the cue ball launches along the aim with impulse proportional to power

### Requirement: Reference module layout

Billiards SHALL be structured as `physics.ts` (pure) + reactive store + Threlte
`Scene` + `Hud`, serving as the copyable template for the fan-out sports.

#### Scenario: A fan-out mode reuses the template

- **WHEN** a later sport is built
- **THEN** it follows the same module layout against the `GameMode` contract
