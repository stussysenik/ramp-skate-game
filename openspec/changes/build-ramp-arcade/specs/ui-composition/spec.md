## ADDED Requirements

### Requirement: Three-layer separation per game

Each game's code SHALL separate into three layers with single responsibilities: a
**cartridge** (`*Game.svelte`) that owns inputs and drives the frame loop; a
**store** that holds all state, simulation, and economy; and **view** components
(HUD/screens) that are pure projections of the store. Stores MUST NOT touch the DOM
or render; views MUST NOT simulate or route input; cartridges MUST NOT contain game
rules or layout math.

#### Scenario: Add a stat to the HUD
- **WHEN** a new displayed value is added
- **THEN** it is added to the store and read by the view, with no simulation moved
  into the view and no layout logic moved into the store

#### Scenario: Locating a bug
- **WHEN** a rendering bug appears
- **THEN** it is found in a view component, not tangled inside the store or cartridge

### Requirement: Shared primitives are used, not copied

Cross-game UI (board rows, stat pills, the ready/over card, the back-to-arcade
chrome) and cross-game logic (gesture recogniser, leaderboard client, design
tokens) SHALL live in a shared layer. A widget needed by two games SHALL graduate
into the shared layer rather than being re-implemented per game.

#### Scenario: Both games show a leaderboard
- **WHEN** the skate and hoops run-over boards are rendered
- **THEN** they use the same shared board/row presentation, differing only by data
  and accent

### Requirement: Every screen is a composed, centred frame

Every screen (home, ready, playing, over) SHALL read as one deliberate composition
— centred, balanced, with the same card / type / shadow language across games — not
independently-placed elements. Composition SHALL hold across viewport sizes and in
portrait.

#### Scenario: Moving between games
- **WHEN** the player goes home → a game → the other game
- **THEN** the framing language stays consistent so it reads as one world continuing

#### Scenario: Narrow / portrait viewport
- **WHEN** the screen is portrait or narrow
- **THEN** each screen stays centred and composed with no overflow or stranded elements
