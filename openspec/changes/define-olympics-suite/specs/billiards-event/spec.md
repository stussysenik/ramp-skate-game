## ADDED Requirements

### Requirement: Cue aiming with visible angle and bank geometry

Billiards SHALL use a fixed table with fixed pockets; the player aims the cue
with power, and the aim SHALL draw the shot geometry — the cue line and its bank
(reflection) path off the rails — so the angles are visible and
mathematically satisfying, per the `game-physics` convention.

#### Scenario: The bank line is shown

- **WHEN** the player aims toward a rail
- **THEN** the reflected bank path is drawn so the player can line up the angle
  before striking

#### Scenario: Pockets are fixed

- **WHEN** play advances
- **THEN** the table and pockets stay fixed; difficulty comes from the rack/ball
  layout and the shot required, not from moving the table

### Requirement: Elastic collisions and pocket capture

Balls SHALL collide elastically (real angle/momentum transfer) and SHALL be
captured when they reach a pocket, scoring with a combo multiplier.

#### Scenario: A potted ball scores

- **WHEN** a struck ball (directly or off a bank) enters a pocket
- **THEN** it is captured, scores at the multiplier, and the combo extends

### Requirement: Treasury branding and contest

Billiards SHALL advertise Ramp Treasury ("read the angle, bank the shot, stack
the yield") with visible table-side signage, and SHALL be a timed run-the-table
contest with a higher-value bank/combo bonus, settling on the global board.

#### Scenario: Treasury reads table-side

- **WHEN** the player is at the table
- **THEN** Ramp Treasury signage is visible without occluding the cue, balls, or
  aim lines

#### Scenario: Bank shot pays more

- **WHEN** a ball is potted off a bank (not a direct shot)
- **THEN** it banks a higher-value bonus than a straight pot
