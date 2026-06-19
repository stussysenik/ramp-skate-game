## ADDED Requirements

### Requirement: Skate timing-gesture mode (touch)

On touch devices, skate SHALL play as a timing/rhythm game: when a trick window
opens it names a target trick (shown with its flick glyph), and the player must
perform that trick's gesture within the window. The correct gesture in time SHALL
land the trick; a wrong gesture or an expired window SHALL bail.

#### Scenario: Right gesture, right time

- **WHEN** the trick window is open and the player flicks the target trick's
  gesture
- **THEN** the trick lands, scores at the combo multiplier, and the combo climbs

#### Scenario: Wrong gesture or too late

- **WHEN** the player flicks the wrong gesture, or the window expires with no
  correct gesture
- **THEN** the attempt does not land; an expired window bails and breaks the combo

#### Scenario: Gesture targets are performable

- **WHEN** a target is chosen for a gesture (touch) run
- **THEN** it is drawn from the flick-mapped hero tricks, so the target is always
  performable by a gesture

### Requirement: Skate keyboard mode (desktop)

On desktop, skate SHALL keep the "type the trick name" keyboard loop as its
primary input.

#### Scenario: Typing lands the trick

- **WHEN** the trick window is open and the player types the target trick's name
- **THEN** progress matches per character and completing the name lands the trick

### Requirement: Skate advertises the platform

The skate event SHALL carry the platform brand line ("time is money, land both")
rather than a single product, as the suite's anchor.

#### Scenario: Skate brand voice

- **WHEN** a player is in the skate event
- **THEN** the Ramp platform line is present and the trick accents use the
  Knicks-coded heat ladder
