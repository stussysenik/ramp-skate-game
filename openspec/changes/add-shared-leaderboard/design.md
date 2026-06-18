## Context

The game is a static SPA on Vercel with a single reactive store. The board was
`localStorage`-only. We need a shared board for a public, company-wide release
without standing up infrastructure or adding heavy client runtimes.

## Goals / Non-Goals

**Goals:**
- One shared board, safe under high concurrency.
- A client that never blocks or breaks the game on bad networks.
- Zero-friction local dev + graceful pre-provision state.

**Non-Goals:**
- Server-validated/replayed runs (anti-cheat beyond light guardrails).
- Realtime push/subscriptions (the 2v2 mode will need that, later).
- An ORM or query layer — a sorted set is the whole data model.

## Decisions

- **Upstash Redis sorted set.** `ZADD`/`ZRANGE…REV` is the textbook leaderboard:
  atomic, O(log n), one-call top-N. Member = `name + 0x01 + nonce` so duplicate
  names keep distinct entries; the set is trimmed to a cap to stay bounded.
- **No Effect/RxJS.** A ~40-line `AbortController` + retry loop covers timeouts,
  retries, and offline. Shipping a functional-effects runtime to thousands of
  laptops isn't worth it for two endpoints.
- **Cache integrity rule.** Only a `200` with a valid JSON board replaces the
  cache; a non-JSON 200 (captive portal / dev SPA fallback) or a 5xx returns
  `null` so a good board is never clobbered with garbage.
- **Optimistic commit.** The run shows on the board instantly; the server's
  authoritative top-N is adopted when it replies.

## Risks / Trade-offs

- **Forgeable scores:** light guardrails only; accepted for a fun viral board.
- **Provisioning step:** the board is local-only until Upstash is connected on
  Vercel — documented, and the 503 path keeps the game working until then.
