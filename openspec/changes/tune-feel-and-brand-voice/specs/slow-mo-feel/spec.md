## ADDED Requirements

### Requirement: Slow-motion opens as a single legible beat

The game SHALL dilate time when a trick window is open so the player can read
and type the target, but the dilation MUST be a gentle hang rather than deep
bullet-time. The simulation time-scale SHALL ease toward 0.66 while a window is
open and 0.52 once the player has committed a keystroke, snapping into slow-mo
faster than it eases out.

#### Scenario: Window opens
- **WHEN** a trick window opens and no key has been typed
- **THEN** the simulation time-scale eases toward 0.66 (a gentle hang, not a stop)

#### Scenario: Player commits a keystroke
- **WHEN** the player types at least one correct character in an open window
- **THEN** the time-scale eases toward 0.52 to grant a touch more reading room

#### Scenario: Window resolves
- **WHEN** the window closes (landed, missed, or expired)
- **THEN** the time-scale eases back toward 1.0 more slowly than it entered slow-mo

### Requirement: Slow-mo carries no lens FX (clean render)

The slow-mo beat MUST NOT apply any lens-style post-processing — no chromatic
aberration ("diffraction"), no radial zoom-blur, no saturation lift, no film
grain, and no letterbox bars. The 3D scene SHALL render crisp at all times; the
slow-mo is expressed only through time-dilation plus a subtle camera-FOV breath.

#### Scenario: A trick window opens
- **WHEN** a trick window opens and time dilates
- **THEN** the scene stays sharp (no blur/aberration/grain/letterbox) and the
  only visible change is the slowed motion and a faint FOV breath

#### Scenario: No duplicated render pipeline
- **WHEN** the scene mounts
- **THEN** exactly one render path drives the frame (no stacked EffectComposers)
  so motion can never read as smeared or glitched

### Requirement: The trick window stays fair as dilation changes

The trick window duration SHALL be widened whenever slow-mo is softened, so the
player's real reading/typing time is preserved. Because the window's lifetime is
measured in simulation-seconds, the real wall-clock time to type equals
window-duration divided by the time-scale; less dilation MUST be compensated by
a longer window.

#### Scenario: Softer slow-mo preserves typing time
- **WHEN** the typing time-scale is raised from 0.32 to 0.52 (less dilation)
- **THEN** the window duration is widened from `2.15/speed` to `2.4/speed`
  sim-seconds so a player can still finish the longest trick names
