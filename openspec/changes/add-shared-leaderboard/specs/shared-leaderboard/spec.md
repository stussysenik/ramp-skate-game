## ADDED Requirements

### Requirement: Scores are shared across players

The leaderboard SHALL persist runs to a shared server-side store so that any
player's submitted score MUST be visible to every other player. Reads SHALL
return the global top-N ordered by score, highest first.

#### Scenario: A run is visible to others
- **WHEN** player A submits a qualifying score
- **THEN** player B, on a different device, sees that score on the global board
  after their next fetch

#### Scenario: Concurrent submits are safe
- **WHEN** many players submit at the same instant
- **THEN** all valid scores are recorded without corrupting the board (atomic
  sorted-set writes)

### Requirement: Submissions are guarded

The server SHALL clamp scores to a sane ceiling, sanitise names to a safe
character set and length, and apply a coarse per-IP rate limit. Invalid
submissions MUST be rejected without affecting the board.

#### Scenario: Absurd score
- **WHEN** a score far above any achievable value is submitted
- **THEN** it is clamped (or rejected) and cannot dominate the board

#### Scenario: Rate-limited client
- **WHEN** one IP submits faster than the allowed rate
- **THEN** further submissions in the window are rejected with 429

### Requirement: The client survives any network

The client SHALL time-bound every request, retry transient failures with
backoff, and MUST NOT replace a good cached board with anything other than a
trustworthy success response. If the remote is unreachable the game SHALL fall
back to the local board and continue to function.

#### Scenario: Flaky or offline network
- **WHEN** a request times out, errors, or returns a non-JSON page
- **THEN** the cached/local board is kept and the game keeps working

#### Scenario: Not yet provisioned
- **WHEN** the Redis store has no credentials (server returns 503)
- **THEN** the client uses the local board silently, with no error surfaced
