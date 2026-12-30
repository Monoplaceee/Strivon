// Subscriptions (served at /api/billing; vercel.json rewrites it to api/unsubscribe.js, which hands over here — Vercel Hobby allows only 12 functions).
//   GET  /api/billing?op=config                       -> { paymentsOpen, enforced }          (public)
//   GET  /api/billing?op=status      (signed in)      -> the person's plan, renewal, allowances and use
//   POST /api/billing?op=checkout    {plan, interval} -> { url }  secure payment page of the provider
//   POST /api/billing?op=portal                       -> { url }  provider page to update the card, see invoices
//   POST /api/billing?op=cancel                       -> cancels at the end of the paid period
//   POST /api/billing?op=change      {plan, interval} -> upgrade / downgrade of the running subscription
//   POST /api/billing?op=webhook     (Creem only)     -> signed payment events; the ONLY thing that grants or removes a plan
// A payment is never assumed: the plan changes only when a signed webhook says so.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { allow, send, sameOrigin, clientIp, logError } from './http.js';
import { limit } from './ratelimit.js';
import { getUser, restService, rpcService, audit, hashId } from './supa.js';
import { cfg } from './config.js';
import { PLANS, PLAN_ORDER, INTERVALS, enforcing, productId, planFromProduct, paymentsConfigured } from './plans.js';
import { getEntitlement, getUsage } from './entitlements.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SUB_ID = /^sub_[A-Za-z0-9_-]{4,80}$/, CUST_ID = /^cust_[A-Za-z0-9_-]{4,80}$/, EVT_ID = /^[A-Za-z0-9_.:-]{4,120}$/;
const DAY = 86400e3;

/* ---------- pure helpers (unit-tested) ---------- */
export function verifySignature(raw, header, secret) {
  if (!raw || !header || !secret) return false;
  const want = createHmac('sha256', secret).update(raw).digest('hex');
  const got = String(header).trim().toLowerCase();
  if (got.length !== want.length) return false;
  try { return timingSafeEqual(Buffer.from(got), Buffer.from(want)); } catch { return false; }
}

const STATUS = { active: 'active', paid: 'active', trialing: 'trialing', past_due: 'past_due', unpaid: 'unpaid', incomplete: 'unpaid', paused: 'paused', canceled: 'canceled', cancelled: 'canceled', expired: 'expired', scheduled_cancel: 'active' };
const toMs = (v) => { if (v == null || v === '') return null; if (typeof v === 'number') return v < 1e12 ? v * 1000 : v; const t = Date.parse(v); return Number.isFinite(t) ? t : null; };
const idOf = (x) => (x && typeof x === 'object' ? x.id : x) || null;

/**
 * Turns one Creem event into what we store. Returns { skip } for events that do not change a subscription.
 * Access rules: active/trialing = until the paid period ends + 2 days of slack for a late renewal event; past_due = 3 days after the period end;
 * unpaid, paused, canceled, expired = access ends now. A scheduled cancel keeps access until the period end.
 */
export function mapEvent(evt, now = Date.now()) {
  const type = String(evt && evt.eventType || ''), o = (evt && evt.object) || {};
  let sub = null;
  if (type.startsWith('subscription.')) sub = o;
  else if (type === 'checkout.completed' && o.subscription && typeof o.subscription === 'object') sub = o.subscription;
  if (!sub) return { skip: true, type };
  const suffix = type === 'checkout.completed' ? 'active' : type.slice('subscription.'.length);
  let key = suffix === 'update' ? String(sub.status || 'active').toLowerCase() : suffix;
  if (!(key in STATUS)) return { skip: true, type };
  const status = STATUS[key];
  const meta = { ...(o.metadata && typeof o.metadata === 'object' ? o.metadata : {}), ...(sub.metadata && typeof sub.metadata === 'object' ? sub.metadata : {}) };
  const periodEnd = toMs(sub.current_period_end_date);
  const productRaw = idOf(sub.product) || idOf(o.product) || null;
  let accessUntil;
  if (status === 'active' || status === 'trialing') accessUntil = (periodEnd || now + 33 * DAY) + 2 * DAY;
  else if (status === 'past_due') accessUntil = (periodEnd || now) + 3 * DAY;
  else accessUntil = now;
  return {
    skip: false, type, status,
    sub: idOf(sub) , customer: idOf(sub.customer) || idOf(o.customer),
    product: typeof productRaw === 'string' ? productRaw : null,
    userId: typeof meta.user_id === 'string' && UUID.test(meta.user_id) ? meta.user_id.toLowerCase() : null,
    periodEnd, accessUntil,
    cancel: key === 'scheduled_cancel'
  };
}

/* ---------- Creem API ---------- */
const creemBase = () => (process.env.CREEM_ENV === 'live' ? 'https://api.creem.io' : 'https://test-api.creem.io');
async function creem(path, body) {
  const r = await fetch(creemBase() + path, { method: 'POST', headers: { 'x-api-key': process.env.CREEM_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
  let j = null; try { j = await r.json(); } catch { /* no body */ }
  if (!r.ok) { logError('billing/creem', new Error(`${path.replace(/[A-Za-z0-9_-]{10,}/g, ':id')} -> ${r.status}`)); return { ok: false, status: r.status, data: null }; }
  return { ok: true, status: r.status, data: j };
}
const safeUrl = (u) => { try { const x = new URL(String(u)); return x.protocol === 'https:' && /(^|\.)creem\.io$/.test(x.hostname) ? x.toString() : null; } catch { return null; } };

/* ---------- webhook ---------- */
async function record(evt, userId, outcome) {
  try { await restService('billing_events', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ provider: 'creem', event_id: String(evt.id), event_type: String(evt.eventType || '').slice(0, 60), user_id: userId || null, outcome }) }); } catch { /* the plan change above is what matters */ }
}

/** A card dispute (chargeback): access stops at once, because the money may be taken back. The owner decides in the Creem dashboard what happens next. */
async function disputed(evt, res) {
  const o = (evt && evt.object) || {};
  const sub = idOf(o.subscription) || (o.checkout && idOf(o.checkout.subscription)) || null;
  let row = null;
  if (sub && SUB_ID.test(String(sub))) {
    const r = await restService(`subscriptions?provider_subscription_id=eq.${encodeURIComponent(sub)}&select=user_id,plan,billing_interval,provider_customer_id&limit=1`);
    if (r.ok) row = (await r.json())[0] || null;
  }
  if (!row) { logError('billing/review', new Error('dispute for a subscription we cannot match: check the Creem dashboard')); await record(evt, null, 'needs_review'); return send(res, 200, { ok: true }); }
  const at = toMs(evt.created_at) || Date.now();
  const r = await restService('rpc/billing_apply', { method: 'POST', body: JSON.stringify({ p_user: row.user_id, p_plan: row.plan, p_interval: row.billing_interval, p_status: 'unpaid', p_customer: row.provider_customer_id || null,
    p_sub: String(sub), p_period_end: null, p_access_until: new Date().toISOString(), p_cancel: false, p_event_at: new Date(at).toISOString() }) });
  if (!r.ok && r.status !== 409) throw new Error('dispute apply ' + r.status);
  logError('billing/review', new Error('dispute opened: access stopped, check the Creem dashboard'));
  await audit(hashId(row.user_id), 'billing_dispute', { sub: String(sub).slice(0, 40) });
  await record(evt, row.user_id, 'dispute_revoked');
  return send(res, 200, { ok: true });
}

async function webhook(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  const secret = process.env.CREEM_WEBHOOK_SECRET;
  if (!secret) return send(res, 503, { error: 'Payments are not set up.' });
  const raw = req.rawBody || (typeof req.body === 'string' ? req.body : (req.body ? JSON.stringify(req.body) : ''));
  if (raw.length > 512_000) return send(res, 413, { error: 'Too large' });              // real events are a few KB; refuse before doing any work
  if (!verifySignature(raw, req.headers['creem-signature'], secret)) {
    // Never reveal why. Keep a trace of the first bad attempt per address and hour, and slow floods down.
    if (await limit(req, 'bill-badsig-log', 1, 3600)) await audit('system', 'billing_bad_signature', { ip: hashId(clientIp(req)) });
    await limit(req, 'bill-badsig', 20, 3600);
    return send(res, 401, { error: 'Bad signature' });
  }
  let evt = null; try { evt = JSON.parse(raw); } catch { evt = null; }
  if (!evt || typeof evt !== 'object' || !EVT_ID.test(String(evt.id || ''))) return send(res, 400, { error: 'Bad event' });
  try {
    const seen = await restService(`billing_events?provider=eq.creem&event_id=eq.${encodeURIComponent(evt.id)}&select=event_id&limit=1`);
    if (!seen.ok) throw new Error('events lookup ' + seen.status);
    if ((await seen.json()).length) return send(res, 200, { ok: true, duplicate: true });

    const type = String(evt.eventType || '');
    if (type === 'dispute.created') return disputed(evt, res);
    if (type === 'refund.created') { logError('billing/review', new Error(type + ' needs a look in the Creem dashboard')); await record(evt, null, 'needs_review'); return send(res, 200, { ok: true }); }
    const m = mapEvent(evt);
    if (m.skip) { await record(evt, null, 'ignored'); return send(res, 200, { ok: true }); }
    const plan = planFromProduct(m.product);
    if (!plan) { logError('billing/webhook', new Error('unknown product')); await record(evt, m.userId, 'unknown_product'); return send(res, 200, { ok: true }); }

    let userId = null;
    if (m.sub && SUB_ID.test(m.sub)) {                       // a subscription we already know belongs to the person we stored it for
      const r = await restService(`subscriptions?provider_subscription_id=eq.${encodeURIComponent(m.sub)}&select=user_id&limit=1`);
      if (r.ok) { const rows = await r.json(); if (rows[0]) userId = rows[0].user_id; }
    }
    userId = userId || m.userId;
    if (!userId) { logError('billing/webhook', new Error('event for an unknown person; the provider will retry')); return send(res, 409, { error: 'Unknown subscriber yet' }); }

    const at = toMs(evt.created_at) || Date.now();
    const r = await restService('rpc/billing_apply', { method: 'POST', body: JSON.stringify({
      p_user: userId, p_plan: plan.plan, p_interval: plan.interval, p_status: m.status, p_customer: m.customer && CUST_ID.test(m.customer) ? m.customer : null,
      p_sub: m.sub && SUB_ID.test(m.sub) ? m.sub : null, p_period_end: m.periodEnd ? new Date(m.periodEnd).toISOString() : null,
      p_access_until: new Date(m.accessUntil).toISOString(), p_cancel: m.cancel, p_event_at: new Date(at).toISOString() }) });
    if (r.status === 409) { await record(evt, userId, 'rejected'); return send(res, 200, { ok: true }); }
    if (!r.ok) throw new Error('apply ' + r.status);
    const changed = (await r.json()) === true;
    await record(evt, userId, changed ? 'applied' : 'stale');
    return send(res, 200, { ok: true });
  } catch (e) { logError('billing/webhook', e); return send(res, 500, { error: 'Try again' }); }
}

/* ---------- signed-in actions ---------- */
/** Billing only trusts the Authorization header that our own page script sends. The login cookie is deliberately NOT accepted here,
 *  so a forged cross-site request (which carries cookies but cannot add this header) can never start, change or cancel a payment. */
function headerToken(req) { const h = String(req.headers.authorization || ''); return /^Bearer\s+/i.test(h) ? h.replace(/^Bearer\s+/i, '').trim() : ''; }
async function who(req, res) {
  const user = await getUser(headerToken(req));
  if (!user) { send(res, 401, { error: 'Please sign in again.' }); return null; }
  return user;
}
const bodyOf = (req) => { let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } } return b && typeof b === 'object' ? b : {}; };
const closed = (res) => send(res, 503, { error: 'Payments are not open yet. Please check back soon.', code: 'payments_off' });

async function status(req, res) {
  const user = await who(req, res); if (!user) return;
  const ent = await getEntitlement(user.id), used = await getUsage(user.id);
  const plan = ent.plan && PLANS[ent.plan] ? ent.plan : null;
  return send(res, 200, {
    enforced: enforcing(), paymentsOpen: paymentsConfigured(), plan, planName: plan ? PLANS[plan].name : null, status: ent.status || 'none', interval: ent.interval || null,
    periodEnd: ent.currentPeriodEnd || null, cancelAtPeriodEnd: !!ent.cancelAtPeriodEnd,
    manageable: ent.provider === 'creem' && !!ent.customerId, limits: plan ? PLANS[plan].limits : { generate: 0, assist: 0, photo: 0 }, used: { generate: used.generate || 0, assist: used.assist || 0, photo: used.photo || 0 }
  });
}

async function checkout(req, res) {
  if (!paymentsConfigured()) return closed(res);
  const user = await who(req, res); if (!user) return;
  const b = bodyOf(req);
  if (!PLANS[b.plan] || !INTERVALS.includes(b.interval)) return send(res, 400, { error: 'Choose a plan and a billing period.' });
  if (!(await limit(req, 'bill-co', 10, 3600, { who: user.id }))) return send(res, 429, { error: 'Too many attempts. Please try again later.' });
  const ent = await getEntitlement(user.id);
  if (ent.plan && ent.provider === 'creem') return send(res, 409, { error: 'You already have a subscription. Change or manage it from your account.', code: 'has_subscription' });
  if (!user.email) return send(res, 400, { error: 'Your account needs an email address.' });
  if (!(user.email_confirmed_at || user.confirmed_at)) return send(res, 403, { error: 'Please confirm your email address first. Check your inbox for the link we sent.', code: 'verify_email' });
  const site = cfg.siteUrl || `https://${req.headers['x-forwarded-host'] || req.headers.host}`;
  const r = await creem('/v1/checkouts', { product_id: productId(b.plan, b.interval), request_id: `${user.id}:${Date.now()}`.slice(0, 120), customer: { email: user.email },
    success_url: `${site}/account.html?billing=success`, metadata: { user_id: user.id, plan: b.plan, interval: b.interval } });
  const url = r.ok && r.data ? safeUrl(r.data.checkout_url) : null;
  if (!url) return send(res, 502, { error: 'We could not open the payment page. You were not charged. Please try again.' });
  return send(res, 200, { url });
}

async function portal(req, res) {
  if (!paymentsConfigured()) return closed(res);
  const user = await who(req, res); if (!user) return;
  const ent = await getEntitlement(user.id);
  if (ent.provider !== 'creem' || !CUST_ID.test(String(ent.customerId || ''))) return send(res, 404, { error: 'No subscription to manage.' });
  const r = await creem('/v1/customers/billing', { customer_id: ent.customerId });
  const url = r.ok && r.data ? safeUrl(r.data.customer_portal_link) : null;
  return url ? send(res, 200, { url }) : send(res, 502, { error: 'We could not open the billing page. Please try again.' });
}

async function cancel(req, res) {
  if (!paymentsConfigured()) return closed(res);
  const user = await who(req, res); if (!user) return;
  const ent = await getEntitlement(user.id);
  if (ent.provider !== 'creem' || !SUB_ID.test(String(ent.subscriptionId || '')) || !ent.plan) return send(res, 404, { error: 'No active subscription to cancel.' });
  const r = await creem(`/v1/subscriptions/${ent.subscriptionId}/cancel`, { mode: 'scheduled', onExecute: 'cancel' });
  return r.ok ? send(res, 200, { ok: true, message: 'Cancellation requested. Your plan stays active until the end of the period you paid for. This page updates once the payment provider confirms.' }) : send(res, 502, { error: 'We could not cancel just now. Nothing was changed. Please try again.' });
}

async function change(req, res) {
  if (!paymentsConfigured()) return closed(res);
  const user = await who(req, res); if (!user) return;
  const b = bodyOf(req);
  if (!PLANS[b.plan] || !INTERVALS.includes(b.interval)) return send(res, 400, { error: 'Choose a plan and a billing period.' });
  const ent = await getEntitlement(user.id);
  if (ent.provider !== 'creem' || !SUB_ID.test(String(ent.subscriptionId || '')) || !ent.plan) return send(res, 404, { error: 'No active subscription to change.' });
  if (ent.planOnRecord === b.plan && ent.interval === b.interval) return send(res, 400, { error: 'You are already on that plan.' });
  if (!(await limit(req, 'bill-ch', 10, 3600, { who: user.id }))) return send(res, 429, { error: 'Too many attempts. Please try again later.' });
  const up = PLAN_ORDER.indexOf(b.plan) > PLAN_ORDER.indexOf(ent.planOnRecord);
  const r = await creem(`/v1/subscriptions/${ent.subscriptionId}/upgrade`, { product_id: productId(b.plan, b.interval), update_behavior: up ? 'proration-charge-immediately' : 'proration-none' });
  return r.ok ? send(res, 200, { ok: true, message: up ? 'Upgrade requested. You pay the difference for the rest of this period. Your plan updates once the payment is confirmed.' : 'Change requested. It takes effect at your next renewal.' }) : send(res, 502, { error: 'We could not change your plan. Nothing was changed. Please try again.' });
}

export async function billingHandler(req, res) {
  const op = String((req.query && req.query.op) || '');
  try {
    if (op === 'webhook') return await webhook(req, res);
    if (op === 'config') { if (!allow(req, res, ['GET'])) return; return send(res, 200, { paymentsOpen: paymentsConfigured(), enforced: enforcing() }); }
    if (op === 'status') { if (!allow(req, res, ['GET'])) return; if (!(await limit(req, 'bill-st', 120, 3600, { who: clientIp(req) }))) return send(res, 429, { error: 'Too many requests' }); return await status(req, res); }
    if (['checkout', 'portal', 'cancel', 'change'].includes(op)) {
      if (!allow(req, res, ['POST'])) return;
      if (!sameOrigin(req, res)) return;
      return await ({ checkout, portal, cancel, change })[op](req, res);
    }
    return send(res, 404, { error: 'Not found' });
  } catch (e) { logError('billing', e); return send(res, 500, { error: 'Something went wrong. Please try again.' }); }
}
