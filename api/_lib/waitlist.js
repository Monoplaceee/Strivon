// Early-access waitlist (public, no login). Served at /api/waitlist (vercel.json rewrites it to api/unsubscribe.js, which hands over here:
// Vercel Hobby allows only 12 functions, so this shares one).
//   POST /api/waitlist {action:'apply', name, email, plan, consent:true}  -> saves the application and emails a confirm link
//   GET  /api/waitlist?token=...   -> page with one button (so mail scanners cannot confirm by accident)
//   POST /api/waitlist?token=...   -> confirms the email address
//   GET/POST /api/waitlist?unsub=UUID -> unsubscribe and delete the application
//   POST /api/waitlist {action:'launch'} with "Authorization: Bearer CRON_SECRET" -> sends the launch email to confirmed people (max 40 per call)
// Applications live in public.waitlist, which only this server can reach (RLS on, no policies).
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { allow, send, sameOrigin, clientIp, logError, bearer } from './http.js';
import { limit } from './ratelimit.js';
import { restService, rpcService, getUser, isAdmin } from './supa.js';
import { PLANS, smtpReady, siteUrl, confirmEmail, launchEmail, welcomeEmail, approvedEmail, sendMail } from './waitlist-mail.js';
import { planPage } from './plan-page.js';
import { WL_COOKIE, wlToken } from './early.js';

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TOKEN = /^[0-9a-f]{64}$/;
const sha = (s) => createHash('sha256').update(s).digest('hex');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const page = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} | STRIVON</title><link rel="stylesheet" href="/css/plans.css"></head><body class="pl pl-msg"><main class="msg"><a class="msg-brand" href="/">STRIVON</a><h1>${esc(title)}</h1>${body}</main></body></html>`;

async function find(filter) {
  const r = await restService(`waitlist?${filter}&select=id,email,name,plan,confirmed_at,approved_at,token_expires_at,last_mail_at,unsub_token,plan_token,consent_launch_email&limit=1`);
  if (!r.ok) throw new Error('db ' + r.status);
  const rows = await r.json();
  return rows[0] || null;
}

async function apply(req, res, b) {
  const name = String(b.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);
  const email = String(b.email || '').trim().toLowerCase();
  const plan = String(b.plan || '');
  if (!name) return send(res, 400, { error: 'Please enter your name.' });
  if (email.length > 254 || !EMAIL.test(email)) return send(res, 400, { error: 'Enter a valid email address.' });
  if (!PLANS[plan]) return send(res, 400, { error: 'Please choose a plan.' });
  if (b.consent !== true) return send(res, 400, { error: 'Please tick the box to agree to get emails about your early access.' });
  if (!smtpReady()) return send(res, 503, { error: 'Applications are not open just yet. Please try again soon.' });
  const who = sha(email).slice(0, 24), S = { strict: true };
  if (!(await limit(req, 'wl-gap', 1, 120, { ...S, who }))) return send(res, 429, { error: 'We just emailed you. Please check your inbox (and spam) and wait two minutes before trying again.' });
  if (!(await limit(req, 'wl-day', 5, 86400, { ...S, who }))) return send(res, 429, { error: 'Too many tries for this email today. Please try again tomorrow.' });
  if (!(await limit(req, 'wl-ip', 10, 3600, { ...S, who: clientIp(req) }))) return send(res, 429, { error: 'Too many applications from this network. Please try again later.' });
  const existing = await find(`email=eq.${encodeURIComponent(email)}`);
  if (existing && existing.confirmed_at) return send(res, 200, { ok: true, status: 'already' });
  const token = randomBytes(32).toString('hex');
  const row = { name, plan, consent_launch_email: true, consent_at: new Date().toISOString(), token_hash: sha(token), token_expires_at: new Date(Date.now() + 48 * 3600e3).toISOString(), last_mail_at: new Date().toISOString() };
  const w = existing
    ? await restService(`waitlist?id=eq.${existing.id}`, { method: 'PATCH', body: JSON.stringify(row) })
    : await restService('waitlist', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ email, ...row }) });
  if (!w.ok) throw new Error('save ' + w.status);
  const unsub = (existing || await find(`email=eq.${encodeURIComponent(email)}`)).unsub_token;
  const S2 = siteUrl(), unsubUrl = `${S2}/api/waitlist?unsub=${unsub}`;
  try { await sendMail(email, confirmEmail({ name, plan, confirmUrl: `${S2}/api/waitlist?token=${token}`, unsubUrl }), unsubUrl); }
  catch (e) { logError('waitlist/mail', { message: String(e && e.code || e && e.responseCode || 'send failed') }); return send(res, 502, { error: 'We could not send the confirmation email just now. Please try again in a few minutes.' }); }
  return send(res, 200, { ok: true, status: 'sent' });
}

async function confirm(req, res, token) {
  if (!TOKEN.test(token)) return send(res, 400, page('Link not valid', '<p>This confirmation link is not valid. You can apply again on <a href="/">strivon.site</a>.</p>'));
  if (req.method === 'GET') return send(res, 200, page('Confirm your spot', `<p>Press the button to confirm your email and join the STRIVON early-access list.</p><form method="post" action="/api/waitlist?token=${token}"><button class="btn" type="submit">Confirm my spot</button></form>`));
  const row = await find(`token_hash=eq.${sha(token)}`);
  if (!row || !row.token_expires_at || new Date(row.token_expires_at) < new Date()) return send(res, 400, page('Link expired', '<p>This link has expired or was already used. Apply again on <a href="/">strivon.site</a> and we will send a new one.</p>'));
  const p = PLANS[row.plan];
  const full = await find(`id=eq.${row.id}`);
  const u = await restService(`waitlist?id=eq.${row.id}`, { method: 'PATCH', body: JSON.stringify({ confirmed_at: new Date().toISOString(), token_hash: null, token_expires_at: null }) });
  if (!u.ok) throw new Error('confirm ' + u.status);
  const planUrl = `${siteUrl()}/api/waitlist?myplan=${full.plan_token}`, unsubUrl = `${siteUrl()}/api/waitlist?unsub=${full.unsub_token}`;
  try { if (smtpReady()) await sendMail(full.email, welcomeEmail({ name: row.name, plan: row.plan, planUrl, unsubUrl }), unsubUrl); } catch { /* the page below still shows the link */ }
  return send(res, 200, page('You are on the list', `<p>Thank you, ${esc(row.name)}. Your email is confirmed.</p><p>Your plan: <strong>${esc(p.name)}</strong>. <a href="/api/waitlist?myplan=${full.plan_token}">Open your plan</a>. We also emailed you the link.</p><p>As an early-access member you get a <strong>founding-member discount</strong> when paid features launch, and early access on release day. We will email you when STRIVON opens.</p><p><a class="btn" href="/">Back to STRIVON</a></p>`));
}

async function unsub(req, res, id) {
  if (!UUID.test(id)) return send(res, 400, page('Link not valid', '<p>This link is not valid.</p>'));
  if (req.method === 'GET') return send(res, 200, page('Unsubscribe', `<p>Remove your email from the STRIVON early-access list? Your application will be deleted.</p><form method="post" action="/api/waitlist?unsub=${id}"><button class="btn" type="submit">Unsubscribe and delete</button></form>`));
  await restService(`waitlist?unsub_token=eq.${id}`, { method: 'DELETE' });
  const json = /json/.test(req.headers.accept || '') && !/html/.test(req.headers.accept || '');
  return json ? send(res, 200, { ok: true }) : send(res, 200, page('You are unsubscribed', '<p>Your email was removed from the early-access list and your application was deleted.</p>'));
}

async function myplan(req, res, id) {
  if (!UUID.test(id)) return send(res, 400, page('Link not valid', '<p>This link is not valid.</p>'));
  const row = await find(`plan_token=eq.${id}`);
  if (!row || !row.confirmed_at) return send(res, 404, page('Plan not found', '<p>We could not find this plan. Apply for early access and confirm your email on <a href="/">strivon.site</a>.</p>'));
  return send(res, 200, planPage(row.plan, row.name), { 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' });
}

async function access(req, res, id) {
  if (!UUID.test(id)) return send(res, 400, page('Link not valid', '<p>This link is not valid.</p>'));
  const row = await find(`plan_token=eq.${id}`);
  if (!row || !row.confirmed_at || !row.approved_at) return send(res, 403, page('Not approved yet', '<p>Your early access has not been approved yet. We will email you as soon as it is.</p>'));
  if (req.method === 'GET') return send(res, 200, page('Open STRIVON', `<p>Hi ${esc(row.name)}. Press the button, then create your account with <strong>${esc(row.email)}</strong>.</p><form method="post" action="/api/waitlist?access=${id}"><button class="btn" type="submit">Open STRIVON</button></form>`));
  const secret = (process.env.EARLY_ACCESS_CODE || '').toUpperCase();
  if (!secret) return send(res, 503, page('Not available', '<p>Early access is not available right now.</p>'));
  res.setHeader('Set-Cookie', `${WL_COOKIE}=${await wlToken(secret)}; Path=/; Max-Age=${60 * 60 * 24 * 90}; HttpOnly; Secure; SameSite=Lax`);
  res.setHeader('Location', '/signup.html');
  return send(res, 303, '');
}

function secretOk(req) {
  const secret = process.env.CRON_SECRET || '', got = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  return !!secret && timingSafeEqual(Buffer.from(sha(got)), Buffer.from(sha(secret)));
}

// The owner may use either the CRON_SECRET or their own signed-in admin session (the admin panel does the latter).
async function ownerOk(req) {
  if (secretOk(req)) return true;
  const t = bearer(req); if (!t) return false;
  return !!(await getUser(t)) && (await isAdmin(t));
}

// GET /api/waitlist?list=1 (owner): every application with its status, plus the early-access accounts and when their week ends.
async function list(req, res) {
  if (!(await limit(req, 'wl-admin', 120, 60))) return send(res, 429, { error: 'Too many requests' });
  if (!(await ownerOk(req))) return send(res, 404, { error: 'Not found' });
  const r = await restService('waitlist?select=id,email,name,plan,consent_launch_email,confirmed_at,approved_at,launch_notified_at,created_at&order=created_at.desc&limit=500');
  if (!r.ok) throw new Error('list ' + r.status);
  const apps = await r.json(); const t = await rpcService('admin_trials');
  const trials = {}; for (const x of (t.ok && Array.isArray(t.data) ? t.data : [])) trials[String(x.email).toLowerCase()] = x;
  return send(res, 200, { applications: apps.map((a) => ({ id: a.id, email: a.email, name: a.name, plan: a.plan, consent: !!a.consent_launch_email, at: Date.parse(a.created_at), confirmedAt: a.confirmed_at ? Date.parse(a.confirmed_at) : null, approvedAt: a.approved_at ? Date.parse(a.approved_at) : null, notifiedAt: a.launch_notified_at ? Date.parse(a.launch_notified_at) : null, account: trials[String(a.email).toLowerCase()] ? { endsAt: Date.parse(trials[String(a.email).toLowerCase()].trial_ends_at), blocked: !!trials[String(a.email).toLowerCase()].blocked, joinedAt: Date.parse(trials[String(a.email).toLowerCase()].created_at) } : null })), smtp: smtpReady() });
}

// POST {action:'activate'|'extend'|'end', email, days?} (owner): activate = paid, full member; extend = more days; end = block now.
async function trial(req, res, b) {
  if (!(await limit(req, 'wl-admin', 120, 60))) return send(res, 429, { error: 'Too many requests' });
  if (!(await ownerOk(req))) return send(res, 404, { error: 'Not found' });
  const email = String(b.email || '').trim().toLowerCase(); if (!EMAIL.test(email)) return send(res, 400, { error: 'That email is not valid.' });
  const r = await rpcService('set_trial', { p_email: email, p_mode: b.action, p_days: Math.min(Math.max(parseInt(b.days, 10) || 7, 1), 60) });
  if (!r.ok) throw new Error('set_trial');
  if (!r.data) return send(res, 404, { error: 'No early-access account with that email.' });
  return send(res, 200, { ok: true });
}

// POST {action:'approve', count?: n (default 20), emails?: [..]} with the secret: approves the oldest confirmed applications and emails their access link.
async function approve(req, res, b) {
  if (!(await ownerOk(req))) return send(res, 401, { error: 'Unauthorized' });
  if (!smtpReady()) return send(res, 503, { error: 'Email is not set up.' });
  const n = Math.min(Math.max(parseInt(b.count, 10) || 20, 1), 40);
  const only = Array.isArray(b.emails) ? b.emails.slice(0, 40).map((e) => String(e).toLowerCase()).filter((e) => EMAIL.test(e)) : null;
  const filter = only ? `email=in.(${only.map((e) => '"' + e.replace(/"/g, '') + '"').join(',')})&` : '';
  const r = await restService(`waitlist?${filter}confirmed_at=not.is.null&approved_at=is.null&order=confirmed_at.asc&select=id,email,name,plan,unsub_token,plan_token&limit=${n}`);
  if (!r.ok) throw new Error('list ' + r.status);
  const rows = await r.json(); let sent = 0, failed = 0;
  for (const w of rows) {
    const S2 = siteUrl(), unsubUrl = `${S2}/api/waitlist?unsub=${w.unsub_token}`;
    try { await sendMail(w.email, approvedEmail({ name: w.name, plan: w.plan, accessUrl: `${S2}/api/waitlist?access=${w.plan_token}`, planUrl: `${S2}/api/waitlist?myplan=${w.plan_token}`, unsubUrl }), unsubUrl); await restService(`waitlist?id=eq.${w.id}`, { method: 'PATCH', body: JSON.stringify({ approved_at: new Date().toISOString() }) }); sent++; }
    catch { failed++; }
  }
  return send(res, 200, { ok: true, approved: sent, failed });
}

async function launch(req, res) {
  if (!secretOk(req)) return send(res, 401, { error: 'Unauthorized' });
  if (!smtpReady()) return send(res, 503, { error: 'Email is not set up.' });
  const r = await restService('waitlist?confirmed_at=not.is.null&consent_launch_email=eq.true&launch_notified_at=is.null&select=id,email,name,plan,unsub_token&limit=40');
  if (!r.ok) throw new Error('list ' + r.status);
  const rows = await r.json(); let sent = 0, failed = 0;
  for (const w of rows) {
    const unsubUrl = `${siteUrl()}/api/waitlist?unsub=${w.unsub_token}`;
    try { await sendMail(w.email, launchEmail({ name: w.name, plan: w.plan, unsubUrl }), unsubUrl); await restService(`waitlist?id=eq.${w.id}`, { method: 'PATCH', body: JSON.stringify({ launch_notified_at: new Date().toISOString() }) }); sent++; }
    catch { failed++; }
  }
  return send(res, 200, { ok: true, sent, failed, more: rows.length === 40 });
}

export async function waitlistHandler(req, res) {
  if (!allow(req, res, ['GET', 'POST'])) return;
  const q = req.query || {};
  try {
    if (q.token) return await confirm(req, res, String(q.token));
    if (q.unsub) return await unsub(req, res, String(q.unsub));
    if (q.myplan) return await myplan(req, res, String(q.myplan));
    if (q.access) return await access(req, res, String(q.access));
    if (q.list && req.method === 'GET') return await list(req, res);
    if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
    let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }
    if (!b || typeof b !== 'object') return send(res, 400, { error: 'Bad request.' });
    if (b.action === 'launch') return await launch(req, res);
    if (b.action === 'approve') return await approve(req, res, b);
    if (['activate', 'extend', 'end'].includes(b.action)) return await trial(req, res, b);
    if (!sameOrigin(req, res)) return;
    if (b.action === 'apply') return await apply(req, res, b);
    return send(res, 400, { error: 'Bad request.' });
  } catch (e) { logError('waitlist', e); return send(res, 500, { error: 'Something went wrong. Please try again.' }); }
}
