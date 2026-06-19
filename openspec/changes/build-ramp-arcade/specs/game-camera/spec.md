## ADDED Requirements

### Requirement: Every game has an opinionated, disciplined camera

Each game SHALL present a deliberate, authored viewpoint that holds the action
legibly and composed. The camera MUST be disciplined: it holds a stable framing,
leads the action only a little, and RESERVES pronounced motion for the payoff beat
(a land / a made basket). It MUST NOT drift or oscillate when nothing is happening.

#### Scenario: Idle frame is still
- **WHEN** play is ongoing but no payoff is happening
- **THEN** the camera holds a steady composed framing (no idle sway, pan, or bank)

#### Scenario: Payoff beat
- **WHEN** the player lands a trick or makes a basket
- **THEN** the camera plays one small, fast-decaying accent (a kick / punch-in) and
  settles straight back to the calm framing

#### Scenario: Reduced motion
- **WHEN** the OS requests reduced motion
- **THEN** the payoff accent is suppressed and the framing stays static

### Requirement: Skate camera is calm (supersedes the old chase-cam)

The skate camera SHALL hold the bowl and drift only gently toward the skater. It
MUST NOT apply the previous constant idle sine-sway, heading chase, or banking
roll. FOV breath SHALL stay within ~1°, and the landing kick amplitude SHALL be a
fraction of the prior shake.

#### Scenario: Skating across the pipe
- **WHEN** the skater swings lip to lip
- **THEN** the frame stays composed and readable (trick word + chips always legible),
  with no nausea-inducing camera motion

### Requirement: Hoops has a virtual camera, not a static canvas

The 2D court SHALL be drawn through a virtual camera (a viewport transform), not a
fixed 1:1 canvas. It SHALL frame the ball→hoop relationship, lead gently toward the
shot's apex, and apply a restrained "make-cam" (a small punch-in, a brief hold, a
slow settle) on a made basket. It MUST NOT pan continuously.

#### Scenario: A shot is in flight
- **WHEN** the ball arcs toward the hoop
- **THEN** the framing keeps both the ball and the hoop comfortably in view with at
  most a gentle lead, never a jittery follow

#### Scenario: A basket is made
- **WHEN** the ball drops through the rim
- **THEN** the make-cam punches in slightly, holds for a beat, then eases back —
  the only strong camera move in the game
