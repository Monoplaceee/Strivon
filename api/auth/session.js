// Turns a Supabase access token into an HttpOnly cookie, so the Edge middleware can protect pages
// (the browser's localStorage is invisible to the server). POST = set, DELETE = clear.
import { allow, sameOrigin, send, setSessionCookie, clearSessionCookie, logError } from '../_lib/http.js';
import { limit } from '../_lib/ratelimit.js';
import { getUser, tokenExpiry } from '../_lib/supa.js';
import { mailHandler } from '../_lib/mail.js';

export default async function handler(req, res) {
  if (!allow(req, res, ['POST', 'DELETE'])) return;
  if (!sameOrigin(req, res)) return;
  { let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }
    if (req.method === 'POST' && b && (b.action === 'signup' || b.action === 'recover')) { req.body = b; return mailHandler(req, res); } }   // sign-up / reset e-mails (own, stricter limits)
  if (!(await limit(req, 'session', 60, 60))) return send(res, 429, { error: 'Too many requests' });
  try {
    if (req.method === 'DELETE') { clearSessionCookie(res); return send(res, 200, { ok: true }); }
    const token = req.body && typeof req.body.access_token === 'string' ? req.body.access_token : '';
    const user = await getUser(token);
    if (!user) { clearSessionCookie(res); return send(res, 401, { error: 'Invalid session' }); }
    const left = tokenExpiry(token) - Math.floor(Date.now() / 1000);
    const rtRaw = req.body && typeof req.body.refresh_token === 'string' ? req.body.refresh_token : '';
    const rt = /^[A-Za-z0-9_-]{6,200}$/.test(rtRaw) ? { value: rtRaw, persistent: req.body.keep !== false } : null;
    setSessionCookie(res, token, Math.min(Math.max(left, 60), 3600), rt);
    return send(res, 200, { ok: true });
  } catch (e) { logError('auth/session', e); return send(res, 500, { error: 'Server error' }); }
}
