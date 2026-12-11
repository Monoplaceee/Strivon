// Vercel Routing Middleware (runs on the Edge BEFORE any page or API route is served).
//
//  /admin/**, /api/admin/**  -> only the ONE admin account gets through. Everybody else (logged out, normal user,
//                               expired session, errors, timeouts) gets the same 404 page a missing URL would show,
//                               so the panel's existence is not even revealed.
//  /account/**, /app/        -> must be signed in, otherwise redirect to /login.html
//  EARLY ACCESS (coming soon): the app, sign-in pages and the paid AI routes also need the strivon_ea cookie, which
//                               only /api/early-access hands out after the secret code. No cookie -> landing page.
//
// The decision is made by Supabase itself: we call the database function is_admin() with the VISITOR'S OWN token.
// PostgREST validates the token's signature and expiry, and the function checks the single row in admin_users.
// Nothing here trusts anything the browser can edit (no localStorage flags, no user_metadata, no query strings).
import { next, rewrite } from '@vercel/functions';
import { EA_COOKIE, EA_MAX_AGE, eaToken, sameStr } from './api/_lib/early.js';

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const ANON = process.env.SUPABASE_ANON_KEY || '';
const COOKIE = 'fa_at';

function cookie(req, name) {
  for (const part of (req.headers.get('cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) { try { return decodeURIComponent(part.slice(i + 1).trim()); } catch { return ''; } }
  }
  return '';
}

async function supa(path, token, init = {}) {
  return fetch(`${SUPABASE_URL}${path}`, {
    ...init,
    headers: { apikey: ANON, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
    signal: AbortSignal.timeout(2500)
  });
}

export async function checkAdmin(token) {
  if (!token || !SUPABASE_URL || !ANON) return false;           // misconfiguration => closed
  try {
    const r = await supa('/rest/v1/rpc/is_admin', token, { method: 'POST', body: '{}' });
    return r.ok && (await r.json()) === true;
  } catch { return false; }                                     // timeout / network => closed
}

export async function checkUser(token) {
  if (!token || !SUPABASE_URL || !ANON) return false;
  try { const r = await supa('/auth/v1/user', token); return r.ok; } catch { return false; }
}

async function notFound(req) {
  let html = '<!doctype html><title>404</title><h1>404 Not found</h1>';
  try { const r = await fetch(new URL('/404.html', req.url)); if (r.ok) html = await r.text(); } catch { /* fallback page above */ }
  return new Response(html, {
    status: 404,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' }
  });
}

const EA_PAGES = /^\/(app(\/(?!icons\/).*)?|login\.html|signup\.html|forgot\.html|reset\.html|account(\.html|\/.*)?)$/;
const EA_API = /^\/api\/(ai|food-photo)(\.js)?$/;

export async function hasEarlyAccess(req) {
  const secret = process.env.EARLY_ACCESS_CODE || '';
  const got = cookie(req, EA_COOKIE);
  if (!secret || !got) return false;                                     // no code configured => closed
  try { return sameStr(got, await eaToken(secret.toUpperCase())); } catch { return false; }
}

const jres = (status, body, extra = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...extra } });

// Per-IP limit on code guesses, using the same Supabase counter (rl_hit) as the API routes. Fails closed.
async function eaLimit(req) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!SUPABASE_URL || !key) return process.env.VERCEL_ENV !== 'production';
  const ip = String(req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown').split(',')[0].trim();
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/rl_hit`, {
      method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_key: `early:${ip}`.slice(0, 190), p_max: 8, p_window: 900 }), signal: AbortSignal.timeout(2500)
    });
    return r.ok && (await r.json()) === true;
  } catch { return false; }
}

// POST /api/early-access {code}: answered here (no separate serverless function). The code is only in EARLY_ACCESS_CODE.
export async function earlyAccess(req) {
  if (req.method !== 'POST') return jres(405, { error: 'Method not allowed' }, { allow: 'POST' });
  const origin = req.headers.get('origin');
  let same = false; try { same = !!origin && new URL(origin).host === new URL(req.url).host; } catch { same = false; }
  if (!same) return jres(403, { error: 'Forbidden' });
  if (!(await eaLimit(req))) return jres(429, { error: 'Too many tries' });
  const secret = (process.env.EARLY_ACCESS_CODE || '').toUpperCase();
  let code = '';
  try { const b = await req.json(); code = String((b && b.code) || '').trim().slice(0, 64).toUpperCase(); } catch { code = ''; }
  if (!secret || !code || !sameStr(code, secret)) return jres(403, { error: 'Invalid code' });
  return jres(200, { ok: true }, { 'set-cookie': `${EA_COOKIE}=${await eaToken(secret)}; Path=/; Max-Age=${EA_MAX_AGE}; HttpOnly; Secure; SameSite=Lax` });
}

// The OLD FORGE AI addresses no longer serve the app: every page shows /ended.html ("coming soon, contact the owner").
// Only assets that page needs, plus the e-mail unsubscribe link, still work. Other hosts (new domain, previews) are untouched.
const LEGACY_HOSTS = new Set(['forgeai.us.mw', 'www.forgeai.us.mw', 'forge-ai.us.mw']);
const LEGACY_OK = /^\/(ended\.html|css\/|img\/|app\/icons\/|api\/unsubscribe|favicon|robots\.txt)/;
export function legacy(req, url) {
  if (!LEGACY_HOSTS.has(url.hostname) || LEGACY_OK.test(url.pathname)) return null;
  if (url.pathname.startsWith('/api/')) return jres(410, { error: 'This app has ended. Contact the owner.' });
  return rewrite(new URL('/ended.html', req.url), { headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
}

export default async function middleware(req) {
  const url = new URL(req.url);
  const path = url.pathname;
  const old = legacy(req, url);
  if (old) return old;
  const token = cookie(req, COOKIE);

  if (path === '/api/early-access') return earlyAccess(req);

  if ((EA_PAGES.test(path) || EA_API.test(path)) && !(await hasEarlyAccess(req))) {
    if (EA_API.test(path)) return new Response(JSON.stringify({ error: 'Early access only' }), { status: 403, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    return Response.redirect(new URL('/?access=1#early-access', req.url), 302);
  }

  if (path === '/admin' || path.startsWith('/admin/') || path === '/api/admin' || path.startsWith('/api/admin/')) {
    if (await checkAdmin(token)) return next({ headers: { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' } });
    return notFound(req);
  }

  if (path === '/account' || path.startsWith('/account/') || path === '/account.html') {
    if (await checkUser(token)) return next({ headers: { 'cache-control': 'private, no-store' } });
    const to = new URL('/login.html', req.url);
    to.searchParams.set('next', '/account.html');
    return Response.redirect(to, 302);
  }
  if (path === '/app' || path === '/app/' || path === '/app/index.html') {   // the workout app itself: signed-in users only
    if (await checkUser(token)) return next({ headers: { 'cache-control': 'private, no-store' } });
    const to = new URL('/login.html', req.url);
    to.searchParams.set('next', '/app/');
    return Response.redirect(to, 302);
  }
  return next();
}

export const config = {
  matcher: ['/api/early-access', '/app/:path*', '/login.html', '/signup.html', '/forgot.html', '/reset.html', '/api/ai', '/api/food-photo', '/admin', '/admin/:path*', '/api/admin/:path*', '/account', '/account/:path*', '/account.html', '/app', '/app/', '/app/index.html', '/((?!_vercel/).*)']  // last entry: every path, so the old host can be switched to the ended page
};
