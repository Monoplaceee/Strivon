// Sends the two e-mails that anyone can trigger without being signed in: the sign-up confirmation and the password reset.
//   POST /api/auth/session   { action: 'signup' | 'recover', email, ... }   (served by api/auth/session.js, which hands over to this file;
//   it lives in _lib so it does not count as an extra serverless function: the free Vercel plan allows only 12)
// Why this exists: the browser used to call Supabase directly, and a 30-second "wait" in the page can be skipped by anyone
// (clear storage, another browser, a script). These limits live on the server, are keyed by the e-mail address AND the
// network address, and fail CLOSED: if the counter cannot be reached, no e-mail is sent.
import { createHash } from 'node:crypto';
import { allow, send, sameOrigin, clientIp, logError } from './http.js';
import { limit } from './ratelimit.js';
import { accessLevel } from './early.js';
import { restService } from './supa.js';

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const DOB = /^\d{4}-\d{2}-\d{2}$/;

export async function allowed(req, action, email) {
  const who = createHash('sha256').update(email).digest('hex').slice(0, 24), ip = clientIp(req), S = { strict: true };
  const big = action === 'signup';
  if (!(await limit(req, `mail-${action}-gap`, 1, 60, { ...S, who }))) return 60;                 // one e-mail per address per minute
  if (!(await limit(req, `mail-${action}-hr`, 3, 3600, { ...S, who }))) return 3600;              // three an hour per address
  if (!(await limit(req, `mail-${action}-day`, big ? 5 : 6, 86400, { ...S, who }))) return 86400; // and a daily ceiling
  if (!(await limit(req, `mail-ip-hr`, 10, 3600, { ...S, who: ip }))) return 3600;                // per network address, both kinds together
  if (!(await limit(req, `mail-ip-day`, 30, 86400, { ...S, who: ip }))) return 86400;
  return 0;
}

export async function mailHandler(req, res) {
  if (!allow(req, res, ['POST'])) return;
  if (!sameOrigin(req, res)) return;
  const base = (process.env.SUPABASE_URL || '').replace(/\/$/, ''), anon = process.env.SUPABASE_ANON_KEY;
  if (!base || !anon) return send(res, 503, { error: 'E-mail is not set up on this server yet.' });
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }
  if (!b || typeof b !== 'object') return send(res, 400, { error: 'Bad request.' });
  const action = b.action, email = String(b.email || '').trim().toLowerCase();
  if ((action !== 'signup' && action !== 'recover') || email.length > 254 || !EMAIL.test(email)) return send(res, 400, { error: 'Enter a valid email address.' });
  const origin = new URL(req.headers.origin).origin;
  try {
    const wait = await allowed(req, action, email);
    if (wait) { res.setHeader('Retry-After', String(wait)); return send(res, 429, { error: wait >= 3600 ? 'Too many emails were requested. Please try again in about an hour.' : 'Please wait a minute before asking for another email.', retryAfter: wait }); }
    let url, payload;
    if (action === 'signup') {
      const pw = b.password, d = b.data || {};
      if (typeof pw !== 'string' || pw.length < 8 || pw.length > 128) return send(res, 400, { error: 'Your password does not meet all the requirements yet.' });
      if (!DOB.test(String(d.birth_date || '')) || d.terms_accepted !== 'true') return send(res, 400, { error: 'Please complete every field and accept the Terms.' });
      if (d.policies_accepted !== 'true' || d.health_ack !== 'true' || d.health_consent !== 'true') return send(res, 400, { error: 'You must accept every required policy and consent to create an account.' });
      const level = await accessLevel(String(req.headers.cookie || ''));
      let gate = level === 'full' ? (process.env.SIGNUP_GATE || '') : level === 'waitlist' ? (process.env.SIGNUP_GATE_WL || '') : '';
      if (level === 'waitlist') {                      // a waitlist pass only works for the approved email address itself
        const ok = await restService(`waitlist?email=eq.${encodeURIComponent(email)}&approved_at=not.is.null&select=id&limit=1`);
        const rows = ok.ok ? await ok.json() : [];
        if (!rows.length) return send(res, 403, { error: 'This email address has not been approved for early access. Use the email you applied with.' });
      }
      if (!gate) return send(res, 503, { error: 'Sign-up is not available right now.' });
      url = `${base}/auth/v1/signup?redirect_to=${encodeURIComponent(origin + '/login.html')}`;
      payload = { email, password: pw, data: { birth_date: d.birth_date, terms_accepted: 'true', policies_accepted: 'true', health_ack: 'true', health_consent: 'true', marketing_opt_in: d.marketing_opt_in === 'true' ? 'true' : 'false', display_name: String(d.display_name || '').slice(0, 20), legal_version: String(d.legal_version || '').slice(0, 20), gate } };
    } else {
      url = `${base}/auth/v1/recover?redirect_to=${encodeURIComponent(origin + '/reset.html')}`;
      payload = { email };
    }
    const r = await fetch(url, { method: 'POST', headers: { apikey: anon, 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(50000) });
    if (r.ok) {
      if (action === 'signup') {                       // Supabase answers a repeat sign-up with a look-alike user that has no identities and sends no e-mail
        let j = null; try { j = await r.json(); } catch { /* empty */ }
        const u = j && (j.user || j);
        if (u && Array.isArray(u.identities) && u.identities.length === 0) return send(res, 409, { error: 'This email already has an account.', exists: true });
      }
      return send(res, 200, { ok: true });
    }
    if (r.status === 429) return send(res, 429, { error: 'Too many emails were sent just now. Please try again in about an hour.', retryAfter: 3600 });
    if (action === 'recover') return send(res, 200, { ok: true });                  // same answer whether or not the account exists
    let m = ''; try { const j = await r.json(); m = String(j.msg || j.error_description || j.message || ''); } catch { /* empty */ }
    if (r.status >= 500) { logError('auth/mail-upstream', new Error('supabase ' + r.status + ' ' + m.slice(0, 120))); return send(res, 502, { error: 'Our email service is slow right now, so your confirmation email may be late. Please wait two minutes, then try again.', slow: true }); }
    return send(res, 400, { error: m.slice(0, 200) || 'Something went wrong.' });
  } catch (e) { logError('auth/mail', e); if (e && (e.name === 'TimeoutError' || e.name === 'AbortError')) return send(res, 504, { error: 'Our email service is slow right now, so your confirmation email may be late. Please wait two minutes, then try again.', slow: true }); return send(res, 502, { error: 'Something went wrong. Please try again.' }); }
}
