## 1. Server

- [x] 1.1 `api/scores.ts`: GET top-N + POST submit, Upstash Redis sorted set
- [x] 1.2 Guardrails: score clamp, name sanitise, per-IP rate limit
- [x] 1.3 Return 503 when Redis env is absent (graceful, no crash)
- [x] 1.4 Type-check `api/**` via tsconfig.node.json

## 2. Client

- [x] 2.1 `leaderboard.ts`: timeout + retry/backoff + jitter
- [x] 2.2 Only a trustworthy 200+JSON board replaces the cache
- [x] 2.3 `fetchBoard` / `submitScore`, dependency-free

## 3. Store wiring

- [x] 3.1 Refresh global board on load + on run-over
- [x] 3.2 Commit optimistically locally, then adopt the server's top-N

## 4. Verify

- [x] 4.1 `npm run check` + `npm run lint` clean
- [x] 4.2 In-browser smoke test: graceful offline fallback, optimistic commit
- [ ] 4.3 End-to-end against provisioned Upstash (blocked on Vercel provisioning)
