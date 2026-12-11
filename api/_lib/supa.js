// Minimal Supabase REST helpers (no SDK, no extra dependencies).
import { cfg } from './config.js';
import { createHash } from 'node:crypto';

const T = () => ({ signal: AbortSignal.timeout(6000) });

/** Validates an access token with Supabase Auth and returns the user, or null. */
export async function getUser(token) {
  if (!token || token.length > 4096) return null;
  try {
    const r = await fetch(`${cfg.url}/auth/v1/user`, { headers: { apikey: cfg.anon, Authorization: `Bearer ${token}` }, ...T() });
    if (!r.ok) return null;
    const u = await r.json();
    return u && u.id ? u : null;
  } catch { return null; }
}

/** Calls a database function AS THE USER (their token), so RLS and is_admin() see the real caller. */
export async function rpcAsUser(token, fn, args = {}) {
  const r = await fetch(`${cfg.url}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: cfg.anon, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args), ...T()
  });
  if (!r.ok) return { ok: false, status: r.status, data: null };
  return { ok: true, status: r.status, data: await r.json() };
}

export async function isAdmin(token) {
  try { const r = await rpcAsUser(token, 'is_admin'); return r.ok && r.data === true; } catch { return false; }
}

/** Headers for service-level calls. New-style secret keys (sb_secret_...) are not JWTs and go in `apikey` only; legacy service_role JWTs also go in Authorization. */
function svcHeaders() {
  const h = { apikey: cfg.service };
  if (!String(cfg.service).startsWith('sb_secret_')) h.Authorization = `Bearer ${cfg.service}`;
  return h;
}

/** Service-role call to PostgREST. SERVER ONLY. */
export async function restService(path, init = {}) {
  return fetch(`${cfg.url}/rest/v1/${path}`, {
    ...init,
    headers: { ...svcHeaders(), 'Content-Type': 'application/json', ...(init.headers || {}) },
    ...T()
  });
}

export async function rpcService(fn, args = {}) {
  const r = await restService(`rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) });
  if (!r.ok) return { ok: false, data: null };
  const text = await r.text();                       // functions that return nothing answer with an empty body
  try { return { ok: true, data: text ? JSON.parse(text) : null }; } catch { return { ok: true, data: null }; }
}

/** Confirms a password without creating a session we keep. The password is only forwarded to Supabase, never logged. */
export async function verifyPassword(email, password) {
  const r = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: { apikey: cfg.anon, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }), ...T()
  });
  return r.ok;
}

export async function deleteAuthUser(id) {
  const r = await fetch(`${cfg.url}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE', headers: svcHeaders(), ...T()
  });
  return r.ok;
}

export function hashId(id) { return createHash('sha256').update(cfg.pepper + ':' + id).digest('hex').slice(0, 32); }

export async function audit(actorHash, action, detail = {}) {
  try { await restService('audit_log', { method: 'POST', body: JSON.stringify({ actor_hash: actorHash, action, detail }), headers: { Prefer: 'return=minimal' } }); } catch { /* audit is best effort */ }
}

export function tokenExpiry(token) {
  try { const p = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()); return Number(p.exp) || 0; } catch { return 0; }
}
