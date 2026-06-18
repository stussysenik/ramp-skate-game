## Why

The leaderboard was `localStorage`-only — every player saw only their own
device's scores, so "global high scores" was an illusion. For a public release
where the whole company competes, the board must be **shared** across players
and survive every network condition (~3000 people, captive portals, flaky Wi-Fi).

## What Changes

- Add a Vercel serverless function `api/scores.ts`: `GET` the global top-N,
  `POST` a run. Backed by a single Upstash Redis sorted set (`ZADD` is atomic
  under concurrent writes; `ZRANGE…REV` is a one-call top-N).
- Light, honest guardrails: clamp absurd scores, sanitise names, coarse per-IP
  rate limit.
- Add a dependency-free client `leaderboard.ts`: per-request timeout, retry with
  backoff+jitter, and a rule that only a trustworthy `200`+JSON board replaces
  the cache.
- Wire the store to pull the global board on load + on run-over, and to commit
  optimistically before adopting the server's authoritative top-N.
- Degrade gracefully: if Redis isn't provisioned (`503`) or unreachable, the
  game falls back to the local board and never breaks.

## Capabilities

### New Capabilities
- `shared-leaderboard`: a global, concurrency-safe high-score board with a
  resilient client and a localStorage fallback.

### Modified Capabilities
<!-- none -->

## Impact

- New: `api/scores.ts`, `src/lib/game/leaderboard.ts`.
- Changed: `src/lib/game/store.svelte.ts` (refresh on load/over; commit submits).
- Deps: `@upstash/redis` (runtime), `@vercel/node` (types).
- Provisioning: connect Upstash Redis on Vercel → injects `KV_REST_API_URL/TOKEN`.
- `tsconfig.node.json` now also type-checks `api/**`.
