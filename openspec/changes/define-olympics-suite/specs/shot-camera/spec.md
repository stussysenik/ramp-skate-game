## ADDED Requirements

### Requirement: Off-axis three-quarter framing

Any event whose play is a projectile/aimed shot SHALL render from a three-quarter
camera offset on both elevation and the lateral axis relative to the firing
direction, so that the arc reads as a parabola rather than collapsing to a line
when viewed edge-on.

#### Scenario: A straight-on shot still reads as an arc

- **WHEN** the player takes a shot aimed straight at a centered target
- **THEN** the trajectory visibly curves on screen (its parabola is legible) and
  does NOT appear as a vertical or straight line

### Requirement: Foreground subject, framed target opening

The camera SHALL place the player-controlled subject (ball, cue, striker) in the
lower foreground and frame the target so its opening is visible (you can see into
the rim / pocket / goal), with space between subject and target so they do not
overlap in screen space.

#### Scenario: A make is visually legible

- **WHEN** a shot passes into the target
- **THEN** the entry is visible from the camera angle (the target's opening faces
  the camera enough to read the make), and the subject was clearly separate from
  the target before launch

### Requirement: Fixed camera for fixed targets, kick on success

When the target is fixed in world space, the camera SHALL remain fixed (no
drifting or chasing). A successful action SHALL trigger only a brief decaying
camera shake kick.

#### Scenario: The view stays stable

- **WHEN** the target does not move between shots
- **THEN** the camera holds a stable framing and the target does not appear to
  slide around the screen

#### Scenario: Success punches the camera

- **WHEN** the player scores
- **THEN** a short shake impulse plays and decays, then the camera returns to rest
