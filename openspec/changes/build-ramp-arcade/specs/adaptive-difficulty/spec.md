## ADDED Requirements

### Requirement: Difficulty learns the player

Each game SHALL maintain a live `skill` estimate in `[0,1]` that rises from how the
player performs and falls when they fail. The estimate SHALL blend a TIME-BASED
signal (how quickly the player resolved the action — e.g. window/clock remaining)
with a SUCCESSION signal (the current streak / combo), and SHALL drop on a miss. It
SHALL reset at the start of each run so every run starts approachable and ramps.

#### Scenario: Fast, streaky play raises skill
- **WHEN** the player resolves actions quickly and keeps a streak
- **THEN** `skill` eases upward

#### Scenario: A miss eases it back
- **WHEN** the player misses
- **THEN** `skill` drops and the difficulty relaxes toward approachable

### Requirement: Skill drives difficulty and stays unpredictable

`skill` SHALL drive each game's difficulty knobs (skate: pace, window tightness,
trick-tier ceiling; hoops: hoop drift speed/range, rim tolerance). Action timing
SHALL be jittered so the exact beat is never predictable, and tightening SHALL
respect a floor so the hardest legitimate action stays achievable.

#### Scenario: A dialled-in player gets a harder shot
- **WHEN** `skill` is high
- **THEN** the challenge increases (tighter window / a moving hoop) but never past
  the fairness floor

#### Scenario: Unpredictable beat
- **WHEN** consecutive challenges open
- **THEN** their exact timing/position varies (jitter) so it can't be memorised

### Requirement: The climb is shown as a level

The learned difficulty SHALL be surfaced to the player as a `level` 1–5 on the HUD
so the ramp is felt, not hidden.

#### Scenario: Level rises with skill
- **WHEN** `skill` crosses each fifth of its range
- **THEN** the HUD `level` increments
