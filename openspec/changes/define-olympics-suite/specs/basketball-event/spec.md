## ADDED Requirements

### Requirement: Fixed hoop, three-point-contest spot shooting

Basketball SHALL use a single fixed, physical hoop and move the *shooter* between
recognizable court spots in a three-point-contest structure — the free-throw
line and the three-point wings, corners, and top of the key — switching spot
each attempt. The hoop SHALL never move.

#### Scenario: Shooter rotates the arc

- **WHEN** the player takes consecutive shots
- **THEN** the shooting spot moves among real court positions (free-throw line,
  three-point wings/corners/top), and the hoop stays fixed

#### Scenario: Real court geometry

- **WHEN** viewing the court
- **THEN** the key, free-throw line, and three-point arc use correct, satisfying
  NBA-style proportions

### Requirement: Drag-to-aim arc with visible trajectory

The player SHALL aim by dragging (setting the shot's power and lateral aim) with
the arc trajectory drawn on screen, and release to shoot, per the `game-physics`
and `shot-camera` conventions. Launch SHALL be solved from the spot's distance so
every spot is reachable.

#### Scenario: Aim and release

- **WHEN** the player drags from a spot
- **THEN** a guide arc to the rim and a live preview of the current drag are
  shown; releasing fires the previewed arc

### Requirement: Scoring, swish bonus, and money ball

A made shot SHALL score with a combo multiplier; a clean swish (nothing but net)
SHALL bank a bonus and extend the combo; the contest SHALL include a higher-value
"money ball" shot. Deeper/three-point spots SHALL be worth more than the
free-throw line.

#### Scenario: Swish pays more

- **WHEN** a shot goes in without touching the rim
- **THEN** it scores a swish bonus and the combo climbs

#### Scenario: Money ball

- **WHEN** the money-ball opportunity appears and is made
- **THEN** it banks extra points

### Requirement: Bill Pay branding

Basketball SHALL advertise Ramp Bill Pay ("nothing but net — every bill paid
clean") with visible in-arena signage per the `event-branding` convention.

#### Scenario: Bill Pay reads in-arena

- **WHEN** the player is on the court
- **THEN** Ramp Bill Pay signage is prominently visible without occluding the
  ball, hoop, or aim arc
