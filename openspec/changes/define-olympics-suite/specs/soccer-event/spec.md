## ADDED Requirements

### Requirement: Bent free kick from rotating spots

Soccer SHALL use a fixed goal and a keeper; the player takes free kicks from a
small set of recognizable spots around the box (penalty spot, free-kick
distances/angles), switching spot each attempt. The flick SHALL set power,
direction, and curve, with the bent trajectory drawn on screen per the
`game-physics` convention.

#### Scenario: The curve is shown

- **WHEN** the player aims a kick with curve
- **THEN** the bent trajectory (guide + live preview) is drawn so the player can
  bend it around the wall/keeper before releasing

#### Scenario: Spots rotate, goal is fixed

- **WHEN** the player takes consecutive kicks
- **THEN** the spot rotates among recognizable positions and the goal stays fixed

### Requirement: Keeper and scoring

A kick that beats the keeper into the net SHALL score with a combo multiplier;
the keeper SHALL get harder as the run escalates, and a higher-value bonus kick
SHALL appear.

#### Scenario: A goal scores

- **WHEN** a kick curves past the keeper into the net
- **THEN** it scores at the multiplier and the combo extends

### Requirement: Travel branding and contest

Soccer SHALL advertise Ramp Travel ("bend it past borders, expensed on landing")
with visible pitch-side signage, as a timed contest settling on the global board.

#### Scenario: Travel reads pitch-side

- **WHEN** the player is on the pitch
- **THEN** Ramp Travel signage is visible without occluding the ball, goal, or
  aim trajectory
