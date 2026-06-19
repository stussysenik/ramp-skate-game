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
  /** The Ramp product this event advertises (small tile tag). */
  product: string;
  /** Single glyph shown in the tile's colour chip — instant recognition. */
  glyph: string;
  /** Tile accent — a CSS colour. One coherent OKLCH family (see below): each
   *  mode keeps its identity hue at a shared lightness/chroma so the lineup
   *  reads as a designed set, not five unrelated colours. */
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
    product: 'time is money',
    glyph: '🛹',
    accent: 'oklch(66% 0.17 132)',
    Scene: () => import('../scene/Scene.svelte'),
    Hud: () => import('../ui/Hud.svelte'),
  },
  {
    id: 'basketball',
    label: 'Basketball',
    product: 'ramp bill pay',
    glyph: '🏀',
    accent: 'oklch(66% 0.17 52)',
    Scene: () => import('../scene/BasketballScene.svelte'),
    Hud: () => import('../ui/BasketballHud.svelte'),
  },
  {
    id: 'billiards',
    label: 'Billiards',
    product: 'ramp treasury',
    glyph: '🎱',
    accent: 'oklch(62% 0.12 168)',
    Scene: () => import('../scene/BilliardsScene.svelte'),
    Hud: () => import('../ui/BilliardsHud.svelte'),
  },
  {
    id: 'soccer',
    label: 'Soccer',
    product: 'ramp travel',
    glyph: '⚽',
    accent: 'oklch(58% 0.15 250)',
    Scene: () => import('../scene/SoccerScene.svelte'),
    Hud: () => import('../ui/SoccerHud.svelte'),
  },
  {
    id: 'pingpong',
    label: 'Ping Pong',
    product: 'ramp expense',
    glyph: '🏓',
    accent: 'oklch(64% 0.20 354)',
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
  product: string;
  glyph: string;
  accent: string;
}

export const UPCOMING: UpcomingMode[] = [];
