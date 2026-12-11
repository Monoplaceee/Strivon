// Small helpers shared by every API route.
import { cfg } from './config.js';

export const COOKIE = 'fa_at';

export function send(res, status, body, extraHeaders = {}) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [k, v] of Object.entries(extraHeaders)) res.setHeader(k, v);
  if (typeof body === 'string') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(status).send(body);
  }
  return res.status(status).json(body);
}

export function allow(req, res, methods) {
  if (!methods.includes(req.method)) {
    res.setHeader('Allow', methods.join(', '));
    send(res, 405, { error: 'Method not allowed' });
    return false;
  }
  return true;
}

/** Blocks cross-site POST/DELETE (CSRF). Cookies are SameSite=Strict as well; this is the second lock. */
export function sameOrigin(req, res) {
  if (req.method === 'GET' || req.method === 'HEAD') return true;
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  let ok = false;
  if (origin) {
    try {
      const o = new URL(origin);
      ok = o.host === host || (cfg.siteUrl && o.origin === cfg.siteUrl);
    } catch { ok = false; }
  }
  if (!ok) { send(res, 403, { error: 'Forbidden' }); return false; }
  return true;
}

export function getCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return '';
}

export function bearer(req) {
  const h = req.headers.authorization || '';
  if (/^Bearer\s+/i.test(h)) return h.replace(/^Bearer\s+/i, '').trim();
  return getCookie(req, COOKIE);
}

export const RT_COOKIE = 'fa_rt';
const attrs = '; Path=/; HttpOnly; Secure; SameSite=Strict';
/** fa_at = the short-lived access token (read by the Edge middleware). fa_rt = the long-lived login renewal token, so a
 *  login survives Safari clearing the page's own storage. rt = { value, persistent }. */
export function setSessionCookie(res, token, maxAge, rt) {
  const list = [`${COOKIE}=${encodeURIComponent(token)}${attrs}; Max-Age=${Math.max(0, Math.floor(maxAge))}`];
  if (rt && rt.value) list.push(`${RT_COOKIE}=${encodeURIComponent((rt.persistent ? 'p.' : 's.') + rt.value)}${attrs}${rt.persistent ? `; Max-Age=${30 * 86400}` : ''}`);
  res.setHeader('Set-Cookie', list);
}
export function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', [`${COOKIE}=${attrs}; Max-Age=0`, `${RT_COOKIE}=${attrs}; Max-Age=0`]);
}

export function clientIp(req) {
  // On Vercel the platform sets x-forwarded-for, so the first value is the real client address.
  return String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || 'unknown').split(',')[0].trim();
}

/** Never logs request bodies, passwords or tokens. */
export function logError(where, err) {
  console.error(`[${where}]`, err && err.message ? err.message : 'error');
}
