## ADDED Requirements

### Requirement: Each event advertises a Ramp product

Every event SHALL be themed around exactly one Ramp product and surface it both
on its picker tile (as a product tag) and as in-world signage. The mapping SHALL
be: skate → the platform ("time is money"), basketball → Bill Pay, billiards →
Treasury, soccer → Travel, ping pong → Expense.

#### Scenario: The product reads on the tile

- **WHEN** a player views the Olympics picker
- **THEN** each event tile shows its Ramp product tag and a double-meaning blurb
  tying the sport to that product

#### Scenario: The product reads in the arena

- **WHEN** a player is in an event
- **THEN** that event's Ramp product appears as prominent in-world signage

### Requirement: Signage is visible but never occluding

In-world product signage SHALL be prominently visible (large, legible, e.g.
center-court / table-side / pitch-side) and SHALL NOT occlude the active play
subject or the target.

#### Scenario: Branding does not block play

- **WHEN** the player is aiming or shooting
- **THEN** the product signage is clearly visible AND does not cover the subject,
  the target, or the aim trajectory

### Requirement: Knicks/NYC accent thread

A Knicks/NYC accent thread (royal blue → orange heat ladder) SHALL run across all
arenas, with Ramp lime as the brand mark. No real Knicks trademarks/logos SHALL
be used — color homage only.

#### Scenario: Consistent accent across events

- **WHEN** comparing any two events
- **THEN** both use the blue→orange accent ladder with Ramp lime as the brand
  mark, and neither embeds real Knicks IP
