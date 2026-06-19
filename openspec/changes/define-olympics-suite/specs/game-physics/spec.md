## ADDED Requirements

### Requirement: Physical objects stay fixed

Objects that should feel physical (hoop, pocket, net, rails, goal) SHALL remain
fixed in world space during a run. Difficulty SHALL come from varying the
player's position/spot or timing, NEVER by translating or gliding a physical
object across the world.

#### Scenario: The hoop does not fly

- **WHEN** play advances from one attempt to the next
- **THEN** physical targets stay bolted in place; any variation comes from a new
  player spot/angle or timing, not from the target sliding around

### Requirement: Solved launch reachability

Launch speed SHALL be solved from the target's distance so every spot/angle is
reachable; player input SHALL modulate power around the ideal (under = short,
over = long) and aim laterally. No reachable target SHALL be impossible at every
input.

#### Scenario: Every spot is makeable

- **WHEN** the player is at any valid spot with perfect power and aim
- **THEN** the shot passes through the target (no spot is unreachable)

#### Scenario: Power still matters

- **WHEN** the player flicks much weaker or stronger than ideal
- **THEN** the shot falls short or sails long and misses

### Requirement: Visible aim trajectory

While aiming, the event SHALL draw the shot geometry: a guide arc showing the
perfect solution into the target plus a live preview of the current drag. Aim
SHALL be drag-to-set, release-to-fire.

#### Scenario: The arc is shown before release

- **WHEN** the player presses and drags to aim
- **THEN** a guide arc to the target and a live preview arc for the current drag
  are visible, and releasing fires along the previewed arc

### Requirement: Recognizable focal positions, real geometry

Where an event varies the player's position, it SHALL use a small set of
discrete, recognizable, real-world focal positions with clean symmetric geometry
(e.g. basketball's free-throw line, three-point wings/corners/top-of-key) — NOT
arbitrary or "weird-plane" positions. The court/table/pitch SHALL use real,
mathematically satisfying proportions and angles, to a Supercell-grade polish bar.

#### Scenario: Positions are real and named

- **WHEN** the player's position changes between attempts
- **THEN** it snaps to a recognizable focal spot (e.g. a three-point wing or the
  free-throw line) with clean geometry, not an arbitrary offset

#### Scenario: Geometry reads as correct

- **WHEN** a player familiar with the real sport views an arena
- **THEN** the court/table/pitch proportions and angles look correct and
  intentional (not skewed or improvised)

### Requirement: Forgiving tolerances with a skill window

Make tolerances (target radius, timing window) SHALL be generous enough to feel
good on first touch while still rewarding precision — a clear over/under/mis-aim
SHALL miss.

#### Scenario: First-touch makeable, sloppy still misses

- **WHEN** a new player makes a roughly-correct attempt
- **THEN** it scores; **AND WHEN** the attempt is clearly off in power or aim
- **THEN** it misses
