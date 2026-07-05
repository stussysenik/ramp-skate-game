## ADDED Requirements

### Requirement: The arcade is installable as an app

The arcade SHALL provide a web app manifest and the metadata required for
home-screen installation on iOS Safari and Android Chrome, and MUST launch in a
standalone (browser-chrome-free) window covering all currently-playable games
(skate + hoops) and the shared shell/router.

#### Scenario: Install on Android Chrome
- **WHEN** a player visits the arcade in Android Chrome
- **THEN** an install affordance is offered and accepting it adds the arcade to
  the home screen, launching standalone

#### Scenario: Install on iOS Safari
- **WHEN** a player uses Safari's "Add to Home Screen"
- **THEN** the arcade launches standalone with the correct name, icon, and
  theme colour

### Requirement: The arcade plays fully offline after first load

A service worker SHALL precache the app shell and the hashed build assets so that,
after a first online load, every game and the shell MUST be fully playable with
no network. The suite's zero-asset, all-synthesised design means no runtime
download is required during play.

#### Scenario: Airplane mode
- **WHEN** the device is offline after a prior visit
- **THEN** the arcade loads and both games are fully playable, with no error or
  blank screen

#### Scenario: Updates roll cleanly
- **WHEN** a new build is deployed
- **THEN** the player is offered a refresh to the latest version and the new
  build lands after it, with no stale-asset lock-in, and no swap mid-run

### Requirement: The live leaderboard is never cached

The service worker SHALL exclude `/api/*` from caching so that leaderboard reads
and writes always hit the network. The existing offline fallback (local board)
MUST remain the behaviour when the network is unavailable.

#### Scenario: Board stays live behind the SW
- **WHEN** the SW is active and the network is available
- **THEN** `/api/scores` is fetched fresh (not served from cache) and the global
  board reflects other players

#### Scenario: Offline board fallback intact
- **WHEN** the SW is active and the network is unavailable
- **THEN** the leaderboard falls back to the local board exactly as before, with
  no error surfaced

### Requirement: Mobile release does not regress the experience

Installing or running as a PWA MUST NOT regress existing guarantees: the HUD
SHALL remain zero-overlap across both games on desktop and portrait, and the
always-accessible sound toggle SHALL continue to function (audio starting on the
first user gesture where the platform requires it).

#### Scenario: HUD integrity in standalone
- **WHEN** either game runs in the installed standalone window (desktop + portrait)
- **THEN** the HUD zones remain non-overlapping, as verified for the web build

#### Scenario: Sound toggle and gesture-gated audio
- **WHEN** a player taps the sound toggle in the installed app on iOS
- **THEN** audio starts and the toggle behaves exactly as in the browser build
