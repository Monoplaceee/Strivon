// Fixed-window rate limiter on Upstash Redis (REST), no dependencies.
//   limit(req, 'delete', 3, 3600)  => at most 3 calls per hour per IP for this route
// If Upstash is not configured: strict routes fail CLOSED (return false) in production, relaxed routes fail open.
import { clientIp } from './http.js';

export async function limit(req, name, max, windowSec, { strict = false, who = '' } = {}) {
  const url = process.env.UPSTASH_REDIS_REST_URL, token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return dbLimit(req, name, max, windowSec, who, strict);   // no Upstash: use the Supabase counter instead
  const key = `rl:${name}:${who || clientIp(req)}:${Math.floor(Date.now() / 1000 / windowSec)}`;
  try {
    const r = await fetch(`${url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([['INCR', key], ['EXPIRE', key, String(windowSec + 5)]]),
      signal: AbortSignal.timeout(2000)
    });
    const out = await r.json();
    const n = Number(out && out[0] && out[0].result);
    if (!Number.isFinite(n)) return !strict;
    return n <= max;
  } catch {
    return !strict;
  }
}

/** Best-effort in-memory limiter (per warm serverless instance). Used only as a floor when Upstash is not configured. */
const mem = new Map();
export function memLimit(name, who, max, windowSec) {
  const now = Date.now(), k = `${name}:${who}`, e = mem.get(k);
  if (mem.size > 5000) for (const [kk, v] of mem) if (v.t < now) mem.delete(kk);
  if (!e || e.t < now) { mem.set(k, { n: 1, t: now + windowSec * 1000 }); return true; }
  e.n += 1; return e.n <= max;
}

/** Persistent limiter backed by the Supabase function rl_hit() (service key only). Works with no extra service. */
async function dbLimit(req, name, max, windowSec, who, strict) {
  const base = (process.env.SUPABASE_URL || '').replace(/\/$/, ''), key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) return !(strict && process.env.VERCEL_ENV === 'production');
  try {
    const r = await fetch(`${base}/rest/v1/rpc/rl_hit`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_key: `${name}:${who || clientIp(req)}`.slice(0, 190), p_max: max, p_window: windowSec }),
      signal: AbortSignal.timeout(2500)
    });
    if (!r.ok) return !strict;
    return (await r.json()) === true;
  } catch { return !strict; }
}
