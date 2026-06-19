## ADDED Requirements

### Requirement: Per-mode leaderboard namespace

The leaderboard SHALL accept an optional sanitised `mode` identifier so each
game keeps its own board, while preserving the existing skate board.

#### Scenario: Skate board continuity

- **WHEN** a score is submitted or fetched with mode `skate` (or no mode)
- **THEN** the existing key `rsk:lb:v1` is used so live skate scores persist

#### Scenario: A new mode gets its own board

- **WHEN** a score is submitted with mode `billiards`
- **THEN** it is stored under `rsk:lb:billiards:v1`, isolated from other modes

#### Scenario: Mode id is sanitised

- **WHEN** a request supplies a `mode` with unexpected characters
- **THEN** it is constrained to `[a-z0-9-]{1,16}` before forming the key
