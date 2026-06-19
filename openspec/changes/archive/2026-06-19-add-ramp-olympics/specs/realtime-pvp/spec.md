## ADDED Requirements

### Requirement: Real-time transport

2v2 PvP SHALL run over a persistent realtime transport with an authoritative
server tick, since Vercel serverless functions cannot hold live connections.

#### Scenario: Authoritative state

- **WHEN** clients send intents during a match
- **THEN** the server simulates the tick and broadcasts authoritative state to all
- **AND** clients reconcile local prediction against that state

### Requirement: Room join and 2v2 match

2v2 PvP SHALL let players join-or-create a room via a shareable code and play a
4-player match scored on lives.

#### Scenario: Two clients join one room

- **WHEN** a second client opens the shared room code
- **THEN** both clients see each other and the match can begin

#### Scenario: Match ends on lives

- **WHEN** a side loses its last life
- **THEN** the match ends and the result is recorded

### Requirement: Gated behind single-player modes

Real-time PvP SHALL NOT begin until the foundation and single-player modes ship.

#### Scenario: Phase ordering

- **WHEN** Phase 4 work is considered
- **THEN** Phases 1–3 are verified shipped first (it introduces new infra)
