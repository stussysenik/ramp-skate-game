/**
 * marketing.ts — the campaign layer.
 *
 * The pitch: *Ramp is the card founders get hooked on.* The game is the hook;
 * this file is where play turns into a call-to-action. Each "power-up" in the
 * in-game shop is really a Ramp value prop, and every CTA points at a real
 * external destination (demo, sign-up, careers).
 */

export const LINKS = {
  demo: 'https://ramp.com/demo',
  card: 'https://ramp.com',
  careers: 'https://jobs.ashbyhq.com/ramp/c48fddbc-6063-4cae-8bfc-cf17642f11ae',
};

export const CAMPAIGN = {
  hook: 'Get hooked on Ramp.',
  sub: 'The corporate card founders ride every day.',
};

export interface ShopItem {
  icon: string;
  title: string;
  blurb: string;
  /** Reads like a price tag; it's the joke — Ramp is free to start. */
  price: string;
  cta: string;
  href: string;
  color: string;
}

export const SHOP: ShopItem[] = [
  {
    icon: '✈️',
    title: 'Unlimited Air',
    blurb: 'Issue unlimited virtual cards, instantly.',
    price: 'FREE',
    cta: 'Claim',
    href: LINKS.card,
    color: '#14e0e0',
  },
  {
    icon: '⚡',
    title: 'Combo Multiplier',
    blurb: 'Earn up to 2% cashback on every swipe.',
    price: 'FREE',
    cta: 'Claim',
    href: LINKS.card,
    color: '#ffd400',
  },
  {
    icon: '🤖',
    title: 'Auto-Pilot',
    blurb: 'Bill pay, expenses & accounting — automated.',
    price: 'FREE',
    cta: 'Claim',
    href: LINKS.card,
    color: '#ff7a1a',
  },
  {
    icon: '🚀',
    title: 'Founder Mode',
    blurb: 'Corporate cards built for fast-moving startups.',
    price: 'DEMO',
    cta: 'Book',
    href: LINKS.demo,
    color: '#ff2d87',
  },
  {
    icon: '🛡️',
    title: 'No-Bail Insurance',
    blurb: 'Real-time controls that block overspend.',
    price: 'FREE',
    cta: 'Claim',
    href: LINKS.card,
    color: '#9b6bff',
  },
];
