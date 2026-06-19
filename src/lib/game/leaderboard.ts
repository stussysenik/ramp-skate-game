/**
 * leaderboard.ts — the client half of the shared leaderboard.
 *
 * Talks to `/api/scores` (see api/scores.ts) but is built to NEVER block or
 * break the game, because this ships to thousands of people on every kind of
 * connection:
 *
 *   · every request has a hard timeout (AbortController) so a stalled radio
 *     can't hang the UI;
 *   · transient failures (network blip, 429, 5xx) retry with backoff + jitter;
 *   · any unrecoverable failure resolves to `null` — the caller then falls back
 *     to the locally-cached board, so the board always shows *something*.
 *
 * No Effect/RxJS here on purpose: a ~40-line AbortController + retry loop covers
 * every network condition we care about without shipping a runtime to 3000
 * laptops. The whole module is dependency-free.
 */
import type { Score } from './store.svelte';

const API = '/api/scores';
const TIMEOUT_MS = 6000;
const MAX_RETRIES = 2; // 3 attempts total

interface BoardResponse {
  board?: Score[];
  error?: string;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Exponential backoff with jitter: ~250ms, ~500ms (+ up to 250ms jitter). */
const backoff = (attempt: number) => sleep(250 * 2 ** attempt + Math.random() * 250);

function isValidBoard(b: unknown): b is Score[] {
  return (
    Array.isArray(b) &&
    b.every((r) => r && typeof r.name === 'string' && typeof r.score === 'number')
  );
}

/**
 * Per-mode board key. Every event keeps its own board; `skate` keeps the
 * original URL (and server key) so the live board is preserved untouched.
 */
function urlFor(mode: string): string {
  return mode === 'skate' ? API : `${API}?mode=${encodeURIComponent(mode)}`;
}

async function request(
  method: 'GET' | 'POST',
  mode: string,
  body?: unknown,
): Promise<Score[] | null> {
  const url = urlFor(mode);
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const init: RequestInit = { method, signal: ctrl.signal };
      if (body !== undefined) {
        init.headers = { 'content-type': 'application/json' };
        init.body = JSON.stringify(body);
      }
      const res = await fetch(url, init);
      clearTimeout(timer);

      // 503 = not provisioned yet, 404 = local dev: both are "no remote", give up quietly.
      if (res.status === 503 || res.status === 404) return null;

      const data = (await res.json().catch(() => null)) as BoardResponse | null;

      // Only a trustworthy 200 + JSON board replaces the cache. A non-JSON 200
      // (e.g. a dev SPA-fallback page) returns null so we never clobber a good
      // board with garbage. An empty array IS valid (a genuinely empty board).
      if (res.ok) {
        if (!data) return null;
        return isValidBoard(data.board) ? data.board : [];
      }

      // Retryable server-side hiccups.
      if ((res.status === 429 || res.status >= 500) && attempt < MAX_RETRIES) {
        await backoff(attempt);
        continue;
      }
      // Any other non-OK (or exhausted retries): keep the cached board.
      return null;
    } catch {
      // Network error or timeout/abort — retry, then give up.
      clearTimeout(timer);
      if (attempt < MAX_RETRIES) {
        await backoff(attempt);
        continue;
      }
      return null;
    }
  }
  return null;
}

/** Fetch a mode's global top-N. Returns `null` if the remote is unreachable/disabled. */
export function fetchBoard(mode = 'skate'): Promise<Score[] | null> {
  return request('GET', mode);
}

/** Submit a run to a mode's board; resolves with the fresh global top-N, or `null` on failure. */
export function submitScore(name: string, score: number, mode = 'skate'): Promise<Score[] | null> {
  return request('POST', mode, { name, score });
}
