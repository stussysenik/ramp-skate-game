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

/** A lazy component loader — each mode's Scene/Hud is a dynamic import, so the
 *  heavy Threlte/three scene code is code-split into its own chunk and only
 *  fetched when that mode is selected. The picker itself loads three-free. */
type Loader = () => Promise<{ default: Component }>;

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
  /** Lazy Threlte scene, mounted inside the shared `<Canvas>` once loaded. */
  Scene: Loader;
  /** Lazy HTML overlay for this mode. */
  Hud: Loader;
}

export const MODES: GameMode[] = [
  {
    id: 'skate',
    label: 'Skate',
    blurb: 'ride the lip, flick the trick, bank the air',
    product: 'time is money',
    accent: 'var(--lime)',
    Scene: () => import('../scene/Scene.svelte'),
    Hud: () => import('../ui/Hud.svelte'),
  },
  {
    id: 'basketball',
    label: 'Basketball',
    blurb: 'nothing but net — every bill paid clean',
    product: 'ramp bill pay',
    accent: '#f58426',
    Scene: () => import('../scene/BasketballScene.svelte'),
    Hud: () => import('../ui/BasketballHud.svelte'),
  },
  {
    id: 'billiards',
    label: 'Billiards',
    blurb: 'read the angle, bank the shot, stack the yield',
    product: 'ramp treasury',
    accent: '#1f7a4d',
    Scene: () => import('../scene/BilliardsScene.svelte'),
    Hud: () => import('../ui/BilliardsHud.svelte'),
  },
  {
    id: 'soccer',
    label: 'Soccer',
    blurb: 'bend it past borders, expensed on landing',
    product: 'ramp travel',
    accent: '#1d6fb8',
    Scene: () => import('../scene/SoccerScene.svelte'),
    Hud: () => import('../ui/SoccerHud.svelte'),
  },
  {
    id: 'pingpong',
    label: 'Ping Pong',
    blurb: 'trade the rally, catch every point',
    product: 'ramp expense',
    accent: 'var(--pink)',
    Scene: () => import('../scene/PingPongScene.svelte'),
    Hud: () => import('../ui/PingPongHud.svelte'),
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
