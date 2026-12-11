// Brings a login back after the browser lost its own saved copy (Safari clears page storage). Uses the HttpOnly renewal
// cookie, asks Supabase for a fresh session and hands it to the page. Same-origin only; the cookie is SameSite=Strict.
import { allow, sameOrigin, send, getCookie, setSessionCookie, clearSessionCookie, RT_COOKIE, logError } from '../_lib/http.js';
import { limit } from '../_lib/ratelimit.js';
import { cfg } from '../_lib/config.js';
import { tokenExpiry } from '../_lib/supa.js';

export default async function handler(req, res) {
  if (!allow(req, res, ['POST'])) return;
  if (!sameOrigin(req, res)) return;
  if (!(await limit(req, 'resume', 30, 3600))) return send(res, 429, { error: 'Too many requests' });
  const raw = getCookie(req, RT_COOKIE);
  const m = /^([ps])\.([A-Za-z0-9_-]{6,200})$/.exec(raw);
  if (!m) return send(res, 401, { error: 'No saved login' });
  try {
    const r = await fetch(`${cfg.url}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST', headers: { apikey: cfg.anon, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: m[2] }), signal: AbortSignal.timeout(6000)
    });
    const d = r.ok ? await r.json().catch(() => null) : null;
    if (!d || !d.access_token || !d.refresh_token) {
      if (r.status === 400 || r.status === 401 || r.status === 403) clearSessionCookie(res);   // dead token: forget it
      return send(res, 401, { error: 'Please sign in again.' });
    }
    const persistent = m[1] === 'p';
    const left = tokenExpiry(d.access_token) - Math.floor(Date.now() / 1000);
    setSessionCookie(res, d.access_token, Math.min(Math.max(left, 60), 3600), { value: d.refresh_token, persistent });
    return send(res, 200, { access_token: d.access_token, refresh_token: d.refresh_token, expires_in: d.expires_in || 3600, user: d.user, persistent });
  } catch (e) { logError('auth/resume', e); return send(res, 500, { error: 'Server error' }); }
}
