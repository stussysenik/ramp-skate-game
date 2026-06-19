## ADDED Requirements

### Requirement: Timed rally returns with placement

Ping pong SHALL use a fixed table; the ball is served to the player and the
player flicks to return it, the flick setting timing and placement. Returns SHALL
follow real bounce angles off the table, drawn/telegraphed enough that placement
is a readable, satisfying geometry per the `game-physics` convention.

#### Scenario: A timed return continues the rally

- **WHEN** the player flicks to return within the timing window with valid
  placement
- **THEN** the ball clears the net to the opponent's side and the rally continues

#### Scenario: Mistimed or out-of-bounds ends the rally

- **WHEN** the player mistimes the return or places it off the table
- **THEN** the rally ends and the combo breaks

### Requirement: Escalating speed and scoring

Rally length and placement SHALL score with a combo multiplier; the rally pace
SHALL escalate over the run, and a higher-value put-away/smash opportunity SHALL
appear.

#### Scenario: A smash pays more

- **WHEN** a put-away/smash opportunity is converted
- **THEN** it banks a higher-value bonus and the combo extends

### Requirement: Expense branding and contest

Ping pong SHALL advertise Ramp Expense ("trade the rally, catch every point")
with visible table-side signage, as a timed contest settling on the global board.

#### Scenario: Expense reads table-side

- **WHEN** the player is at the table
- **THEN** Ramp Expense signage is visible without occluding the ball, table, or
  paddle
