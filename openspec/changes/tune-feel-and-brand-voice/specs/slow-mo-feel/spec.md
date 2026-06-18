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

### Requirement: Cinematic effects stay restrained

The cinematic post-processing pass MUST stay a gentle baseline with a restrained
ramp, driven by a single slow-mo intensity value. The radial zoom-blur,
chromatic aberration, saturation lift, vignette, film grain, and letterbox bars
SHALL NOT read as "trippy" when trick windows occur back-to-back.

#### Scenario: Peak slow-mo intensity
- **WHEN** slow-mo intensity reaches its maximum
- **THEN** radial blur, chromatic aberration, saturation lift, and grain stay at
  roughly half their previous coefficients and the letterbox bars do not exceed
  3vh in height

#### Scenario: Real time
- **WHEN** no trick window is open and time-scale is at 1.0
- **THEN** the cinematic pass applies only its gentle always-on baseline (no
  visible letterbox bars, minimal vignette/grain)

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
