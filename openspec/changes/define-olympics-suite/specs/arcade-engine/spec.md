## ADDED Requirements

### Requirement: Shared ArcadeRun base

The app SHALL provide an abstract `ArcadeRun` base that owns the run lifecycle —
a `ready`/`playing`/`over` phase machine, a timed run clock, a combo-multiplied
score (`score`/`combo`/`best`), and the per-mode global leaderboard with name
entry — so that a new event implements only its own `reset()` (rack a run) and
`step(dt)` (advance physics).

#### Scenario: A new event reuses the base

- **WHEN** a new event subclasses `ArcadeRun` and implements `reset()` + `step(dt)`
- **THEN** it gets phase flow, the run timer, combo scoring, and a per-mode board
  without re-implementing any of them

#### Scenario: A timed run ends

- **WHEN** a run's clock reaches zero
- **THEN** the run enters `over`, the score is frozen as the pending score, and
  the name-entry / leaderboard screen opens

#### Scenario: Skate is exempt

- **WHEN** the skate event runs
- **THEN** it uses its existing bespoke store unchanged (it does NOT subclass
  `ArcadeRun`) and plays identically to the shipped game

### Requirement: Additive mode registry and shell

The app SHALL host events through a registry whose descriptor carries
`id`, `label`, `blurb`, `product`, `accent`, `Scene`, and `Hud`, mounting only
the active mode's `Scene` (in the shared `<Canvas>`) and `Hud`, such that adding
an event touches no other event.

#### Scenario: Registering an event

- **WHEN** an event descriptor with a unique `id` is added to the registry
- **THEN** it appears in the Olympics picker and is selectable with no changes to
  other events

#### Scenario: Only the active event is mounted

- **WHEN** a player selects an event
- **THEN** only that event's `Scene` and `Hud` mount and a persistent affordance
  returns to the picker

### Requirement: Competitive contest structure

Every event SHALL be a competitive contest, not free play: a run SHALL escalate
(rotating focal positions / racks / rising difficulty), SHALL include at least
one higher-stakes bonus opportunity (a "money" shot / deep cut / power moment)
worth extra, and SHALL settle onto the global per-mode leaderboard as the
competitive ladder.

#### Scenario: A run escalates and has stakes

- **WHEN** a player progresses through a run
- **THEN** the challenge rotates/escalates and a higher-value bonus opportunity
  appears, so beating a prior score requires both consistency and clutch moments

#### Scenario: The board is the competition

- **WHEN** a run ends
- **THEN** the score is ranked against the global per-mode board, giving the
  player a concrete target to beat

### Requirement: Input convention

Each event SHALL own its input. Touch input SHALL use flick gestures as the
primary verb; desktop SHALL fall back to keyboard where it fits. The skate
hardware-keyboard router SHALL remain gated to skate.

#### Scenario: Touch plays by flick

- **WHEN** a player interacts on a touch device during play
- **THEN** a flick gesture performs the event's core action (trick / shot / strike)

#### Scenario: Desktop keyboard does not leak across events

- **WHEN** a non-skate event is active
- **THEN** the skate keyboard router does not handle its keys; that event handles
  its own keyboard (menus, name entry)
