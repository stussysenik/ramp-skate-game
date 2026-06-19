/**
 * api/scores.ts — the shared leaderboard backend (Vercel serverless function).
 *
 * One endpoint, two verbs:
 *   GET  /api/scores              → the global top-N runs, highest first
 *   POST /api/scores {name,score} → submit a run, returns the fresh top-N
 *
 * Storage is one Redis sorted set per mode on Upstash — ZADD is atomic, so
 * thousands of concurrent submits never corrupt a board, and ZRANGE…REV gives
 * the top-N in one cheap call. The display name is encoded into each member
 * alongside a nonce, so two players named "max" both keep their own entries.
 *
 * Each Ramp Olympics event keeps its own board via an optional `mode` param
 * (GET query / POST body), sanitised to `[a-z0-9-]{1,16}`. `skate` keeps the
 * original key (`rsk:lb:v1`) so the existing live board is preserved untouched;
 * any other mode lands under `rsk:lb:<mode>:v1`.
 *
 * Guardrails are deliberately light (this is a fun, public, viral board, not a
 * bank): clamp absurd scores, sanitise names, and a coarse per-IP rate limit.
 *
 * If Redis isn't provisioned yet (no env vars), every call returns 503 and the
 * client silently falls back to its local board — the game never breaks.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Redis } from '@upstash/redis';

const TOP_N = 20; //                 rows returned to clients
const BOARD_CAP = 200; //            keep at most this many runs server-side
const MAX_SCORE = 5_000_000; //      anything above is clamped (sanity ceiling)
const NAME_MAX = 12;
const RATE_MAX = 40; //              submits allowed per IP per window
const RATE_WINDOW = 60; //           seconds
const SEP = String.fromCharCode(1); // name + SEP + nonce member encoding (0x01 can't appear in a sanitised name)

export interface ScoreRow {
  name: string;
  score: number;
}

/** Build a Redis client from whichever env naming the Upstash/Vercel integration injected, or null if unconfigured. */
function getRedis(): Redis | null {
  const url =
    process.env.KV_REST_API_URL ??
    process.env.UPSTASH_REDIS_REST_URL ??
    process.env.REDIS_URL;
  const token =
    process.env.KV_REST_API_TOKEN ??
    process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

/** Sanitise the mode id and map it to its sorted-set key. `skate` keeps the original key. */
function keyForMode(raw: unknown): string {
  const mode =
    typeof raw === 'string'
      ? raw.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 16)
      : '';
  return !mode || mode === 'skate' ? 'rsk:lb:v1' : `rsk:lb:${mode}:v1`;
}

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return 'anon';
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '')
    .trim()
    .slice(0, NAME_MAX);
  return clean || 'anon';
}

function clampScore(raw: unknown): number | null {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.min(Math.floor(n), MAX_SCORE);
}

/** Parse a `withScores` ZRANGE reply (flat [member, score, …]) into rows. */
function parseBoard(flat: (string | number)[]): ScoreRow[] {
  const rows: ScoreRow[] = [];
  for (let i = 0; i < flat.length; i += 2) {
    const member = String(flat[i]);
    const score = Number(flat[i + 1]);
    rows.push({ name: member.split(SEP)[0] || 'anon', score });
  }
  return rows;
}

async function topN(redis: Redis, key: string): Promise<ScoreRow[]> {
  const flat = (await redis.zrange(key, 0, TOP_N - 1, {
    rev: true,
    withScores: true,
  })) as (string | number)[];
  return parseBoard(flat);
}

function clientIp(req: VercelRequest): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string') return fwd.split(',')[0].trim();
  if (Array.isArray(fwd)) return fwd[0];
  return req.socket?.remoteAddress ?? 'unknown';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  const redis = getRedis();
  if (!redis) {
    res.status(503).json({ error: 'leaderboard not provisioned', board: [] });
    return;
  }

  try {
    if (req.method === 'GET') {
      const key = keyForMode(req.query?.mode);
      res.status(200).json({ board: await topN(redis, key) });
      return;
    }

    if (req.method === 'POST') {
      // Coarse per-IP rate limit (shared across modes): INCR a windowed counter, expire it once.
      const rlKey = `rsk:rl:${clientIp(req)}`;
      const hits = await redis.incr(rlKey);
      if (hits === 1) await redis.expire(rlKey, RATE_WINDOW);

      const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) ?? {};
      // mode arrives via query (client default) or body, sanitised either way.
      const key = keyForMode(req.query?.mode ?? body.mode);

      if (hits > RATE_MAX) {
        res.status(429).json({ error: 'slow down', board: await topN(redis, key) });
        return;
      }

      const name = sanitizeName(body.name);
      const score = clampScore(body.score);
      if (score === null) {
        res.status(400).json({ error: 'invalid score', board: await topN(redis, key) });
        return;
      }

      const nonce = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      await redis.zadd(key, { score, member: `${name}${SEP}${nonce}` });
      // Trim to the top BOARD_CAP so the set can't grow unbounded.
      await redis.zremrangebyrank(key, 0, -(BOARD_CAP + 1));

      res.status(200).json({ board: await topN(redis, key) });
      return;
    }

    res.setHeader('Allow', 'GET, POST');
    res.status(405).json({ error: 'method not allowed' });
  } catch {
    // Never leak internals; let the client fall back to its local board.
    res.status(500).json({ error: 'leaderboard unavailable', board: [] });
  }
}
