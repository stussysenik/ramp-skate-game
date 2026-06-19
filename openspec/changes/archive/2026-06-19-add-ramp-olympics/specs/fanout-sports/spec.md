## ADDED Requirements

### Requirement: Basketball mode (NBA-themed)

The app SHALL provide a basketball mode with arc-shot physics and swish feedback,
themed with NBA-style accents, reporting to its own leaderboard.

#### Scenario: A made shot scores

- **WHEN** a shot's arc passes through the hoop
- **THEN** the player scores with swish feedback and the board updates

### Requirement: Soccer mode (FIFA World Cup-themed)

The app SHALL provide a soccer mode (free-kick framing with curve and a keeper),
themed with World Cup-style accents, reporting to its own leaderboard.

#### Scenario: A goal scores

- **WHEN** a kick curves past the keeper into the net
- **THEN** the player scores and the board updates

### Requirement: Ping pong mode

The app SHALL provide a ping pong rally mode reporting to its own leaderboard.

#### Scenario: A rally continues

- **WHEN** the player returns the ball within bounds
- **THEN** the rally count increases and play continues

### Requirement: Consistent chrome and independence

Each fan-out sport SHALL use the shared `GameMode` chrome and be independently
buildable (parallel-friendly).

#### Scenario: Built in isolation

- **WHEN** one sport is built in an isolated worktree
- **THEN** it integrates via the registry without touching other modes
