## ADDED Requirements

### Requirement: Game mode contract

The app SHALL define a `GameMode` contract (`id`, `label`, `blurb`, `accent`,
`Scene`, `Hud`) so that each game is a self-contained module hosted under one
shared chrome.

#### Scenario: A mode is registered

- **WHEN** a new mode module is added to the registry with a unique `id`
- **THEN** it appears in the Ramp Olympics picker without changes to other modes

### Requirement: Olympics mode picker and router

The app SHALL open on a "Ramp Olympics" picker and mount only the active mode's
`Scene` (inside the shared `<Canvas>`) and `Hud`.

#### Scenario: Selecting a mode

- **WHEN** a player selects a mode tile
- **THEN** that mode's scene and HUD mount and every other mode stays unmounted
- **AND** a persistent affordance returns the player to the picker

#### Scenario: Skate is unchanged

- **WHEN** the skate mode is selected
- **THEN** it plays identically to the standalone game (no internal changes)
