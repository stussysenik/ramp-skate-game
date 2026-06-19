## ADDED Requirements

### Requirement: Swipe-to-shoot parabola

Ramp Hoops SHALL launch the ball from a drag gesture: the drag vector (ball →
release point) sets the launch direction and power, and the ball SHALL follow a
real parabola under a constant gravity. Gravity and the speed band SHALL scale
with the court height so the arc feels identical in portrait or landscape. The
launch speed SHALL be clamped so a make is always physically reachable and a wild
fling cannot break the arc. Only an upward-intent drag SHALL fire.

#### Scenario: A normal flick
- **WHEN** the player drags up from the ball and releases
- **THEN** the ball launches along the drag direction and arcs under gravity

#### Scenario: A downward or trivial drag
- **WHEN** the drag is downward or barely moves
- **THEN** no shot fires and the ball stays ready

### Requirement: The aim preview matches the shot

While the player is dragging, the game SHALL draw the predicted arc using the SAME
clamped launch the shot will use, so the preview never lies.

#### Scenario: Aiming
- **WHEN** the player is mid-drag
- **THEN** a dotted predicted parabola is drawn from the ball that matches where the
  ball will actually travel on release

### Requirement: Make, swish, and clank resolution

A shot SHALL count as a make only when the ball crosses the rim line descending and
within the rim's make tolerance; a dead-centre crossing SHALL count as a swish
(bonus). A near-but-outside crossing SHALL clank (bounce, no score). A make SHALL
add points (swish worth more) times the combo, raise the combo, and add time; a
missed shot SHALL reset the combo.

#### Scenario: Clean make
- **WHEN** the descending ball passes through the rim within tolerance
- **THEN** points scale by the combo, the combo increments, and time is added

#### Scenario: Swish
- **WHEN** the ball passes dead-centre through the rim
- **THEN** it scores the swish bonus (extra points + extra time)

#### Scenario: Miss
- **WHEN** the ball falls past the floor without a make
- **THEN** the combo resets and the next ball respawns ready

### Requirement: Shot clock is the constraint

The run SHALL be governed by a shot clock starting at 30 seconds; each make adds
time. When the clock reaches zero the run ends and the score posts to the hoops
leaderboard.

#### Scenario: Clock runs out
- **WHEN** the shot clock hits zero
- **THEN** the run ends and the run-over board (with the live run spliced in) shows

### Requirement: NY-Knicks branding

The court SHALL be presented in a New-York basketball identity (royal blue / orange
/ ink), with a Knicks-homage badge on the backboard. The hoops leaderboard SHALL be
separate from the skate board (`game` = `hoops`).
