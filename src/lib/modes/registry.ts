/**
 * registry.ts — the Ramp Olympics mode system.
 *
 * Each game is a self-contained module exposing a plain `GameMode` descriptor:
 * an id (which also namespaces its leaderboard), picker copy/accent, and the two
 * components the shell mounts — a Threlte `Scene` (inside the shared `<Canvas>`)
 * and an HTML `Hud` (the overlay). `App.svelte` is a thin router over this list,
 * so adding a mode is purely additive: register it here and it appears in the
 * picker without touching any other mode.
 *
 * Skate is WRAPPED, not rewritten — its descriptor simply points at the existing
 * Scene/Hud and its `store.svelte.ts` singleton is untouched, guaranteeing zero
 * regression for the shipped experience.
 */
import type { Component } from 'svelte';
import SkateScene from '../scene/Scene.svelte';
import SkateHud from '../ui/Hud.svelte';

export interface GameMode {
  /** Stable id; also the leaderboard namespace (`[a-z0-9-]{1,16}`). */
  id: string;
  /** Picker tile title. */
  label: string;
  /** One line of show-don't-tell copy under the title. */
  blurb: string;
  /** Tile accent (left edge / hover) — a CSS colour. */
  accent: string;
  /** Threlte scene, mounted inside the shared `<Canvas>`. */
  Scene: Component;
  /** HTML overlay for this mode. */
  Hud: Component;
}

export const MODES: GameMode[] = [
  {
    id: 'skate',
    label: 'Skate',
    blurb: 'ride the lip, type the trick, bank the air',
    accent: 'var(--lime)',
    Scene: SkateScene,
    Hud: SkateHud,
  },
];

/**
 * The rest of the Olympics roster — present in the picker as locked tiles so the
 * lineup reads as intentional while each mode is built (Phases 2–3). These are
 * deliberately NOT `GameMode`s: they carry no components and can't be selected.
 */
export interface UpcomingMode {
  label: string;
  blurb: string;
  accent: string;
}

export const UPCOMING: UpcomingMode[] = [
  { label: 'Billiards', blurb: 'cushion the cue, sink the run', accent: '#1f7a4d' },
  { label: 'Basketball', blurb: 'arc it deep, drain the swish', accent: '#f58426' },
  { label: 'Soccer', blurb: 'bend the free kick past the keeper', accent: '#1d6fb8' },
  { label: 'Ping Pong', blurb: 'trade the rally, take the point', accent: 'var(--pink)' },
];
