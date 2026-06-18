## ADDED Requirements

### Requirement: "Get on Ramp" is the hook

The start screen SHALL present `"get on ramp"` as the hero call-to-action — the
central pun that reads both as a skate cue (drop in on the ramp) and a Ramp cue
(switch to Ramp). The actionable mechanic (`"press enter"`) SHALL appear as a
quieter sub-line beneath it. All copy MUST be sourced from `marketing.ts` so the
brand voice is data-driven, never hard-coded in the view.

#### Scenario: Start screen
- **WHEN** the game is in the `ready` phase
- **THEN** the hero CTA reads "get on ramp" with "press enter" beneath it, both
  read from `COPY` in `marketing.ts`

#### Scenario: Run-over screen
- **WHEN** the game is in the `over` phase
- **THEN** the replay CTA reads "drop back in" with "press enter" beneath it

### Requirement: One earned brand wink, kept quiet

The brand layer SHALL surface exactly one tagline that speaks to Ramp's
priorities (time, money, speed) — `"time is money. land both."`, a riff on
Ramp's own "Time is money. Save both." It MUST be visually restrained (small,
tracked, accent-tinted) and MUST NOT escalate the piece into a sales funnel:
no shop, no "book a demo", no repeated CTAs.

#### Scenario: Tagline placement
- **WHEN** the start screen renders
- **THEN** the tagline "time is money. land both." appears once, quietly, beneath
  the explainer line

#### Scenario: Restraint
- **WHEN** the brand layer is reviewed
- **THEN** Ramp appears as the vibe (mark, palette, the one wink, an understated
  maker credit) and not as a pitch
