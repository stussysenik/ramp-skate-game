/**
 * arcade.svelte.ts — the shell brain. Its ONE job is routing: it maps a URL slug
 * to a view and back, so each game lives at its own address.
 *
 *   /        → home (the marquee + picker)
 *   /skate   → Ramp Skate
 *   /hoops   → Ramp Hoops
 *
 * One slug = one game = one self-contained game UI. The shell never reaches into a
 * game's state; it only decides which slug is on screen and pushes History so deep
 * links and the back button work. SPA rewrites (vercel.json) send every path to
 * index.html, so refreshing on /hoops restores the game rather than 404ing.
 */

import { sfx } from '../audio/sfx.svelte';

export type GameId = 'skate' | 'hoops';
export type ArcadeView = 'home' | GameId;

export interface GameMeta {
  id: GameId; //      also the slug
  title: string; //   the marquee name
  tag: string; //     one-line hook
  accent: string; //  the game's signature colour (drives its card + chrome)
  ink: string; //     readable text colour on the accent
}

/** The roster — order here is the order on the home marquee. */
export const GAMES: GameMeta[] = [
  {
    id: 'skate',
    title: 'Ramp Skate',
    tag: 'ride the pipe · land the trick',
    accent: '#d6fb51',
    ink: '#14131a',
  },
  {
    id: 'hoops',
    title: 'Ramp Hoops',
    tag: 'flick the shot · drain the net',
    accent: '#f58426',
    ink: '#14131a',
  },
];

// Deploy-base aware: works at `/` locally and under any base on a sub-path host.
const BASE = (import.meta.env.BASE_URL || '/').replace(/\/+$/, ''); // '' or '/foo'
const VIEWS = new Set<ArcadeView>(['home', 'skate', 'hoops']);

function viewFromPath(): ArcadeView {
  if (typeof location === 'undefined') return 'home';
  let p = location.pathname;
  if (BASE && p.startsWith(BASE)) p = p.slice(BASE.length);
  p = p.replace(/^\/+|\/+$/g, '');
  return VIEWS.has(p as ArcadeView) && p !== 'home' ? (p as ArcadeView) : 'home';
}

function pathForView(view: ArcadeView): string {
  const slug = view === 'home' ? '' : view;
  return `${BASE}/${slug}`.replace(/\/+$/, '') || '/';
}

class Arcade {
  view = $state<ArcadeView>(viewFromPath());

  constructor() {
    if (typeof window !== 'undefined') {
      // Keep the view in step with the browser's back/forward.
      window.addEventListener('popstate', () => {
        this.view = viewFromPath();
      });
    }
  }

  private navigate(view: ArcadeView) {
    if (view === this.view) return;
    sfx.stopBeat(); // leaving a game kills its groove
    this.view = view;
    if (typeof history !== 'undefined') {
      history.pushState({ view }, '', pathForView(view));
    }
  }

  /** Enter a game (pushes its slug). */
  play(id: GameId) {
    this.navigate(id);
  }

  /** Return to the home marquee. */
  home() {
    this.navigate('home');
  }
}

export const arcade = new Arcade();
