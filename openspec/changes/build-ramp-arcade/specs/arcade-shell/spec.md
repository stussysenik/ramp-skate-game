## ADDED Requirements

### Requirement: One URL slug per game

The arcade SHALL map exactly one URL slug to each game: `/` is the arcade home,
`/skate` is Ramp Skate, `/hoops` is Ramp Hoops. Navigating to a slug SHALL mount
that game and only that game; leaving SHALL unmount it. Adding a game SHALL be a
matter of registering one new slug, not editing existing games.

#### Scenario: Open a game by slug
- **WHEN** the user navigates to `/hoops`
- **THEN** Ramp Hoops mounts as the only game on screen and the skate game is not mounted

#### Scenario: Deep link / refresh
- **WHEN** the user reloads the page on `/skate`
- **THEN** the SPA rewrite serves `index.html` and the router restores Ramp Skate
  (not a 404 and not the home screen)

#### Scenario: Back navigation
- **WHEN** the user presses the browser back button after entering a game
- **THEN** a `popstate` returns them to the previous slug (e.g. the home `/`)
  without a full reload

### Requirement: The shell routes and frames but never reaches into a game

The shell SHALL own only navigation (slug ⇄ view), the home marquee, and the
shared journey chrome (back-to-arcade, transition). It MUST NOT read or mutate any
game's store, so each game is reasoned about and changed in isolation.

#### Scenario: A game is self-contained
- **WHEN** a game's behaviour is changed under its own folder
- **THEN** no shell code needs editing, and no other game is affected

### Requirement: The home marquee is a composed picker

The home (`/`) SHALL present every registered game as a card in its signature
colour, centred as one composed frame, each card linking to that game's slug.

#### Scenario: Pick a game
- **WHEN** the user activates a game card on the home screen
- **THEN** the router navigates to that game's slug and the game mounts
