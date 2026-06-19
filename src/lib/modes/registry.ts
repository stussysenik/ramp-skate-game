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
import BasketballScene from '../scene/BasketballScene.svelte';
import BasketballHud from '../ui/BasketballHud.svelte';
import BilliardsScene from '../scene/BilliardsScene.svelte';
import BilliardsHud from '../ui/BilliardsHud.svelte';
import SoccerScene from '../scene/SoccerScene.svelte';
import SoccerHud from '../ui/SoccerHud.svelte';
import PingPongScene from '../scene/PingPongScene.svelte';
import PingPongHud from '../ui/PingPongHud.svelte';

export interface GameMode {
  /** Stable id; also the leaderboard namespace (`[a-z0-9-]{1,16}`). */
  id: string;
  /** Picker tile title. */
  label: string;
  /** One line of show-don't-tell copy under the title. */
  blurb: string;
  /** The Ramp product this event advertises (small tile tag). */
  product: string;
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
    blurb: 'ride the lip, flick the trick, bank the air',
    product: 'time is money',
    accent: 'var(--lime)',
    Scene: SkateScene,
    Hud: SkateHud,
  },
  {
    id: 'basketball',
    label: 'Basketball',
    blurb: 'nothing but net — every bill paid clean',
    product: 'ramp bill pay',
    accent: '#f58426',
    Scene: BasketballScene,
    Hud: BasketballHud,
  },
  {
    id: 'billiards',
    label: 'Billiards',
    blurb: 'read the angle, bank the shot, stack the yield',
    product: 'ramp treasury',
    accent: '#1f7a4d',
    Scene: BilliardsScene,
    Hud: BilliardsHud,
  },
  {
    id: 'soccer',
    label: 'Soccer',
    blurb: 'bend it past borders, expensed on landing',
    product: 'ramp travel',
    accent: '#1d6fb8',
    Scene: SoccerScene,
    Hud: SoccerHud,
  },
  {
    id: 'pingpong',
    label: 'Ping Pong',
    blurb: 'trade the rally, catch every point',
    product: 'ramp expense',
    accent: 'var(--pink)',
    Scene: PingPongScene,
    Hud: PingPongHud,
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
  product: string;
  accent: string;
}

export const UPCOMING: UpcomingMode[] = [];
