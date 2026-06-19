## ADDED Requirements

### Requirement: A shared swipe/flick recogniser

The arcade SHALL provide one pointer-events gesture recogniser used by every game.
It SHALL unify touch, pen, and mouse into the same gestures (press → drag →
release), and report a tap (sub-slop release), a swipe (with total delta), and a
flick velocity (from the last samples), in element-local coordinates.

#### Scenario: Same code for touch and mouse
- **WHEN** the player flicks on a touchscreen OR quick-drags with a mouse
- **THEN** both produce the same gesture with no device-specific branching

### Requirement: No soft keyboard is ever summoned

No game SHALL summon a mobile soft keyboard. On a laptop the physical keyboard is
used directly; on touch the gestures + on-screen controls are sufficient. Name
entry SHALL be optional and prefilled so a touch-only player can post a score
without a keyboard.

#### Scenario: Touch player finishes a run
- **WHEN** a run ends on a touch device
- **THEN** the name is prefilled and committing the score needs no soft keyboard

### Requirement: One action, every input

Within a game, tapping the lit control, clicking it, typing the answer, and the
game's swipe gesture SHALL all resolve the SAME windowed action under the same
fairness rules (same clock, same scoring). A wrong input SHALL be forgiving (a
shake) rather than an instant penalty.

#### Scenario: Skate — convergent inputs
- **WHEN** a trick window is open
- **THEN** tapping the lit chip, clicking it, typing the trick, or swiping up all
  land the same trick on the same window timer

#### Scenario: Wrong input
- **WHEN** the player taps the wrong chip (skate) within an open window
- **THEN** it shakes and does not land or cost progress
