import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { fakeReq, fakeRes, mockFetch, json } from './helpers.js';
Object.assign(process.env, { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'svc', AUDIT_PEPPER: 'p', GEMINI_API_KEY: 'k' });
delete process.env.UPSTASH_REDIS_REST_URL;
const P = (await import('../api/_lib/plans.js'));
const B = (await import('../api/_lib/billing.js'));
const ai = (await import('../api/ai.js')).default, photo = (await import('../api/food-photo.js')).default;
const UID = '11111111-1111-4111-8111-111111111111';
const setProducts = () => { for (const p of P.PLAN_ORDER) for (const i of P.INTERVALS) process.env[`CREEM_PRODUCT_${p.toUpperCase()}_${i.toUpperCase()}`] = `prod_${p}_${i}`; process.env.CREEM_API_KEY = 'ck'; process.env.CREEM_WEBHOOK_SECRET = 'whsec'; };
const clearPay = () => { for (const p of P.PLAN_ORDER) for (const i of P.INTERVALS) delete process.env[`CREEM_PRODUCT_${p.toUpperCase()}_${i.toUpperCase()}`]; delete process.env.CREEM_API_KEY; delete process.env.CREEM_WEBHOOK_SECRET; };
const sign = (raw, secret = 'whsec') => createHmac('sha256', secret).update(raw).digest('hex');

test('there are exactly three paid plans and none is free', () => {
  assert.deepEqual(P.PLAN_ORDER, ['starter', 'pro', 'elite']);
  for (const k of P.PLAN_ORDER) { assert.ok(P.PLANS[k].month > 0 && P.PLANS[k].year > 0); assert.ok(P.PLANS[k].year < P.PLANS[k].month * 12); }
  assert.deepEqual(P.PLANS.starter.limits, { generate: 0, assist: 0, photo: 0 });
  assert.ok(P.PLANS.elite.limits.generate > P.PLANS.pro.limits.generate && P.PLANS.elite.limits.assist > P.PLANS.pro.limits.assist && P.PLANS.elite.limits.photo > P.PLANS.pro.limits.photo);
});

test('webhook signature: only the exact HMAC of the exact bytes passes', () => {
  const raw = '{"id":"evt_1"}', good = sign(raw);
  assert.equal(B.verifySignature(raw, good, 'whsec'), true);
  assert.equal(B.verifySignature(raw + ' ', good, 'whsec'), false);
  assert.equal(B.verifySignature(raw, good.slice(0, -1) + (good.endsWith('a') ? 'b' : 'a'), 'whsec'), false);
  assert.equal(B.verifySignature(raw, good, 'other'), false);
  assert.equal(B.verifySignature(raw, '', 'whsec'), false);
  assert.equal(B.verifySignature('', good, 'whsec'), false);
});

const END = Date.UTC(2027, 0, 15);
const subEvt = (eventType, extra = {}) => ({ id: 'evt_' + eventType, eventType, created_at: Date.UTC(2026, 11, 27), object: { id: 'sub_abc123', status: 'active', product: { id: 'prod_pro_month' }, customer: { id: 'cust_abc123' }, current_period_end_date: new Date(END).toISOString(), metadata: { user_id: UID }, ...extra } });
test('mapEvent: access rules per event', () => {
  const now = Date.UTC(2026, 11, 27), a = B.mapEvent(subEvt('subscription.active'), now);
  assert.equal(a.status, 'active'); assert.equal(a.accessUntil, END + 2 * 86400e3); assert.equal(a.cancel, false); assert.equal(a.userId, UID); assert.equal(a.sub, 'sub_abc123'); assert.equal(a.product, 'prod_pro_month');
  const sc = B.mapEvent(subEvt('subscription.scheduled_cancel'), now); assert.equal(sc.status, 'active'); assert.equal(sc.cancel, true); assert.ok(sc.accessUntil > END);
  for (const t of ['canceled', 'expired', 'unpaid', 'paused']) { const m = B.mapEvent(subEvt('subscription.' + t), now); assert.equal(m.accessUntil, now, t); assert.ok(m.status !== 'active'); }
  assert.equal(B.mapEvent(subEvt('subscription.past_due'), now).accessUntil, END + 3 * 86400e3);
  const up = B.mapEvent(subEvt('subscription.update', { status: 'paused' }), now); assert.equal(up.status, 'paused'); assert.equal(up.accessUntil, now);
  const co = B.mapEvent({ id: 'evt_c', eventType: 'checkout.completed', object: { metadata: { user_id: UID }, product: { id: 'prod_pro_month' }, subscription: { id: 'sub_abc123', status: 'active', customer: 'cust_abc123', current_period_end_date: new Date(END).toISOString() } } }, now);
  assert.equal(co.status, 'active'); assert.equal(co.userId, UID); assert.equal(co.customer, 'cust_abc123');
  assert.equal(B.mapEvent({ id: 'x', eventType: 'refund.created', object: {} }).skip, true);
  assert.equal(B.mapEvent(subEvt('subscription.active', { metadata: { user_id: 'not-a-uuid' } }), now).userId, null);
});

async function hook(evt, { signature, raw, applied = true, known = null, dup = false } = {}) {
  setProducts();
  const body = raw || JSON.stringify(evt);
  const calls = mockFetch([
    (u) => u.includes('billing_events?provider') ? json(dup ? [{ event_id: 'x' }] : []) : undefined,
    (u) => u.includes('subscriptions?provider_subscription_id') ? json(known ? [{ user_id: known }] : []) : undefined,
    (u) => u.includes('/rpc/billing_apply') ? json(applied) : undefined,
    (u, i) => u.endsWith('/billing_events') && i.method === 'POST' ? new Response(null, { status: 201 }) : undefined
  ]);
  const res = fakeRes();
  await B.billingHandler(Object.assign(fakeReq({ method: 'POST', headers: { 'creem-signature': signature === undefined ? sign(body) : signature }, body: evt, query: { op: 'webhook' } }), { rawBody: body }), res);
  return { res, calls };
}
test('webhook: an unsigned or wrongly signed event changes nothing', async () => {
  const { res, calls } = await hook(subEvt('subscription.active'), { signature: 'deadbeef' });
  assert.equal(res.statusCode, 401); assert.ok(!calls.some((c) => c.url.includes('billing_apply')));
});
test('webhook: a signed event grants exactly the plan of the PRODUCT (not what the browser claimed)', async () => {
  const e = subEvt('subscription.active', { metadata: { user_id: UID, plan: 'elite' } });
  const { res, calls } = await hook(e);
  assert.equal(res.statusCode, 200);
  const apply = calls.find((c) => c.url.includes('billing_apply')); const b = JSON.parse(apply.init.body);
  assert.equal(b.p_plan, 'pro'); assert.equal(b.p_interval, 'month'); assert.equal(b.p_user, UID); assert.equal(b.p_status, 'active');
});
test('webhook: a duplicate delivery is acknowledged and not applied twice', async () => {
  const { res, calls } = await hook(subEvt('subscription.active'), { dup: true });
  assert.equal(res.statusCode, 200); assert.equal(res.body.duplicate, true); assert.ok(!calls.some((c) => c.url.includes('billing_apply')));
});
test('webhook: an unknown product is logged, never turned into a plan', async () => {
  const { res, calls } = await hook(subEvt('subscription.active', { product: { id: 'prod_nope' } }));
  assert.equal(res.statusCode, 200); assert.ok(!calls.some((c) => c.url.includes('billing_apply')));
});
test('webhook: an event for someone we cannot identify is retried by the provider (409), not dropped', async () => {
  const { res } = await hook(subEvt('subscription.active', { metadata: {} }));
  assert.equal(res.statusCode, 409);
});
test('webhook: a later event for a known subscription uses the stored owner even without metadata', async () => {
  const { res, calls } = await hook(subEvt('subscription.canceled', { metadata: {} }), { known: UID });
  assert.equal(res.statusCode, 200); const b = JSON.parse(calls.find((c) => c.url.includes('billing_apply')).init.body);
  assert.equal(b.p_user, UID); assert.equal(b.p_status, 'canceled');
});

test('checkout says payments are not open (and contacts nobody) until the provider is configured', async () => {
  clearPay();
  const calls = mockFetch([(u) => u.includes('/auth/v1/user') ? json({ id: UID, email: 'a@b.co', email_confirmed_at: '2026-01-01T00:00:00Z' }) : undefined]);
  const res = fakeRes(); await B.billingHandler(fakeReq({ method: 'POST', headers: { origin: 'https://app.test', authorization: 'Bearer t' }, body: { plan: 'pro', interval: 'month' }, query: { op: 'checkout' } }), res);
  assert.equal(res.statusCode, 503); assert.equal(res.body.code, 'payments_off'); assert.equal(calls.length, 0);
});
test('checkout: creates a provider session bound to the signed-in user, and only returns a creem.io address', async () => {
  setProducts();
  let sent = null;
  mockFetch([(u) => u.includes('/auth/v1/user') ? json({ id: UID, email: 'a@b.co', email_confirmed_at: '2026-01-01T00:00:00Z' }) : undefined,
    (u) => u.includes('/rpc/entitlement') ? json({ plan: null, status: 'none' }) : undefined,
    (u, i) => { if (u.includes('/v1/checkouts')) { sent = { u, body: JSON.parse(i.body), key: i.headers['x-api-key'] }; return json({ checkout_url: 'https://checkout.creem.io/abc' }); } }]);
  const res = fakeRes(); await B.billingHandler(fakeReq({ method: 'POST', headers: { origin: 'https://app.test', authorization: 'Bearer t' }, body: { plan: 'elite', interval: 'year' }, query: { op: 'checkout' } }), res);
  assert.equal(res.statusCode, 200); assert.equal(res.body.url, 'https://checkout.creem.io/abc');
  assert.equal(sent.body.product_id, 'prod_elite_year'); assert.equal(sent.body.metadata.user_id, UID); assert.equal(sent.body.customer.email, 'a@b.co'); assert.equal(sent.key, 'ck');
  mockFetch([(u) => u.includes('/auth/v1/user') ? json({ id: UID, email: 'a@b.co', email_confirmed_at: '2026-01-01T00:00:00Z' }) : undefined, (u) => u.includes('/rpc/entitlement') ? json({ plan: null }) : undefined, (u) => u.includes('/v1/checkouts') ? json({ checkout_url: 'https://evil.example/pay' }) : undefined]);
  const r2 = fakeRes(); await B.billingHandler(fakeReq({ method: 'POST', headers: { origin: 'https://app.test', authorization: 'Bearer t' }, body: { plan: 'pro', interval: 'month' }, query: { op: 'checkout' } }), r2);
  assert.equal(r2.statusCode, 502);
  clearPay();
});
test('checkout: refuses unknown plans, other sites, and people who already subscribe', async () => {
  setProducts();
  const base = { headers: { origin: 'https://app.test', authorization: 'Bearer t' }, query: { op: 'checkout' } };
  mockFetch([(u) => u.includes('/auth/v1/user') ? json({ id: UID, email: 'a@b.co', email_confirmed_at: '2026-01-01T00:00:00Z' }) : undefined, (u) => u.includes('/rpc/entitlement') ? json({ plan: 'pro', provider: 'creem' }) : undefined]);
  let r = fakeRes(); await B.billingHandler(fakeReq({ ...base, method: 'POST', body: { plan: 'free', interval: 'month' } }), r); assert.equal(r.statusCode, 400);
  r = fakeRes(); await B.billingHandler(fakeReq({ ...base, method: 'POST', body: { plan: 'pro', interval: 'month' } }), r); assert.equal(r.statusCode, 409);
  r = fakeRes(); await B.billingHandler(fakeReq({ method: 'POST', headers: { origin: 'https://evil.test', authorization: 'Bearer t' }, query: { op: 'checkout' }, body: { plan: 'pro', interval: 'month' } }), r); assert.equal(r.statusCode, 403);
  clearPay();
});

/* ---------- server-side limits on the AI routes ---------- */
const aiReq = () => fakeReq({ method: 'POST', headers: { origin: 'https://app.test', host: 'app.test', authorization: 'Bearer t', 'x-forwarded-for': '9.9.9.9' }, body: { input: 'hi' } });
function aiWorld(ent, { consume = 1, google = 200 } = {}) {
  let refunds = 0;
  const calls = mockFetch([(u) => u.includes('/auth/v1/user') ? json({ id: UID, app_metadata: {} }) : undefined,
    (u) => u.includes('/rpc/entitlement') ? json(ent) : undefined,
    (u) => u.includes('/rpc/ai_consume') ? json(consume) : undefined,
    (u) => { if (u.includes('/rpc/ai_refund')) { refunds++; return new Response('', { status: 204 }); } },
    (u) => u.includes('generativelanguage') ? (google === 200 ? json({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }) : new Response('{}', { status: google })) : undefined]);
  return { calls, refunds: () => refunds };
}
test('AI with billing OFF behaves as before (no plan needed, nothing counted)', async () => {
  delete process.env.BILLING_ENFORCE;
  const w = aiWorld({ plan: null }); const res = fakeRes(); await ai(aiReq(), res);
  assert.equal(res.statusCode, 200); assert.ok(!w.calls.some((c) => c.url.includes('ai_consume')));
});
test('AI with billing ON: no plan and Starter are refused before Google is contacted', async () => {
  process.env.BILLING_ENFORCE = '1';
  for (const ent of [{ plan: null, status: 'none' }, { plan: 'starter' }]) {
    const w = aiWorld(ent); const res = fakeRes(); await ai(aiReq(), res);
    assert.equal(res.statusCode, 403); assert.equal(res.body.code, 'plan_required'); assert.ok(!w.calls.some((c) => c.url.includes('generativelanguage')));
  }
  delete process.env.BILLING_ENFORCE;
});
test('AI with billing ON: Pro works, uses the Pro limit, and a used-up allowance stops with 429', async () => {
  process.env.BILLING_ENFORCE = '1';
  let w = aiWorld({ plan: 'pro' }); let res = fakeRes(); await ai(aiReq(), res);
  assert.equal(res.statusCode, 200);
  const c = w.calls.find((x) => x.url.includes('ai_consume')); const b = JSON.parse(c.init.body); assert.equal(b.p_limit, 100); assert.equal(b.p_kind, 'assist'); assert.equal(b.p_user, UID);
  w = aiWorld({ plan: 'pro' }, { consume: -1 }); res = fakeRes(); await ai(aiReq(), res);
  assert.equal(res.statusCode, 429); assert.equal(res.body.code, 'quota'); assert.ok(!w.calls.some((x) => x.url.includes('generativelanguage')));
  delete process.env.BILLING_ENFORCE;
});
test('AI with billing ON: plan builds (JSON) count against the build allowance; Elite has the bigger one', async () => {
  process.env.BILLING_ENFORCE = '1';
  const w = aiWorld({ plan: 'elite' }); const res = fakeRes();
  await ai(fakeReq({ method: 'POST', headers: aiReq().headers, body: { input: 'hi', json: true } }), res);
  const b = JSON.parse(w.calls.find((x) => x.url.includes('ai_consume')).init.body); assert.equal(b.p_kind, 'generate'); assert.equal(b.p_limit, 50);
  delete process.env.BILLING_ENFORCE;
});
test('AI with billing ON: a failure on the AI side gives the use back', async () => {
  process.env.BILLING_ENFORCE = '1';
  const w = aiWorld({ plan: 'pro' }, { google: 500 }); const res = fakeRes(); await ai(aiReq(), res);
  assert.equal(res.statusCode, 502); assert.equal(w.refunds(), 1);
  delete process.env.BILLING_ENFORCE;
});
test('food photo with billing ON: Starter is refused', async () => {
  process.env.BILLING_ENFORCE = '1';
  const w = aiWorld({ plan: 'starter' });
  const img = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(400, 1)]).toString('base64');
  const res = fakeRes(); await photo(fakeReq({ method: 'POST', headers: aiReq().headers, body: { image: img } }), res);
  assert.equal(res.statusCode, 403); assert.equal(res.body.code, 'plan_required'); assert.ok(!w.calls.some((x) => x.url.includes('generativelanguage')));
  delete process.env.BILLING_ENFORCE;
});

/* ---------- payment hardening ---------- */
const userRoute = (extra = {}) => (u) => u.includes('/auth/v1/user') ? json({ id: UID, email: 'a@b.co', email_confirmed_at: '2026-01-01T00:00:00Z', ...extra }) : undefined;
test('billing actions ignore the login cookie: a forged cross-site request cannot start, change or cancel a payment', async () => {
  setProducts();
  const calls = mockFetch([userRoute(), (u) => u.includes('/rpc/entitlement') ? json({ plan: null }) : undefined, (u) => u.includes('/v1/checkouts') ? json({ checkout_url: 'https://checkout.creem.io/x' }) : undefined]);
  for (const op of ['checkout', 'portal', 'cancel', 'change']) {
    const res = fakeRes();
    await B.billingHandler(fakeReq({ method: 'POST', headers: { origin: 'https://app.test', cookie: 'fa_at=stolen-or-ridden' }, body: { plan: 'pro', interval: 'month' }, query: { op } }), res);
    assert.equal(res.statusCode, 401, op);
  }
  assert.ok(!calls.some((c) => c.url.includes('creem.io')));
  clearPay();
});
test('checkout needs a confirmed email address', async () => {
  setProducts();
  const calls = mockFetch([userRoute({ email_confirmed_at: null, confirmed_at: null }), (u) => u.includes('/rpc/entitlement') ? json({ plan: null }) : undefined]);
  const res = fakeRes();
  await B.billingHandler(fakeReq({ method: 'POST', headers: { origin: 'https://app.test', authorization: 'Bearer t' }, body: { plan: 'pro', interval: 'month' }, query: { op: 'checkout' } }), res);
  assert.equal(res.statusCode, 403); assert.equal(res.body.code, 'verify_email'); assert.ok(!calls.some((c) => c.url.includes('/v1/checkouts')));
  clearPay();
});
test('webhook: an oversized body is refused before any work is done', async () => {
  const { res, calls } = await hook(null, { raw: '{"id":"evt_big","pad":"' + 'a'.repeat(600_000) + '"}', signature: 'x' });
  assert.equal(res.statusCode, 413); assert.equal(calls.length, 0);
});
test('webhook: a bad signature is traced once per hour per address and never reveals why', async () => {
  const { res, calls } = await hook(subEvt('subscription.active'), { signature: 'nope' });
  assert.equal(res.statusCode, 401); assert.equal(res.body.error, 'Bad signature');
  assert.ok(!calls.some((c) => c.url.includes('billing_apply')));
});
test('webhook: a card dispute stops access at once for the person who owns that subscription', async () => {
  const evt = { id: 'evt_dispute1', eventType: 'dispute.created', created_at: Date.UTC(2026, 11, 28), object: { id: 'disp_1', subscription: { id: 'sub_abc123' } } };
  setProducts();
  const body = JSON.stringify(evt);
  const calls = mockFetch([
    (u) => u.includes('billing_events?provider') ? json([]) : undefined,
    (u) => u.includes('subscriptions?provider_subscription_id') ? json([{ user_id: UID, plan: 'pro', billing_interval: 'month', provider_customer_id: 'cust_abc123' }]) : undefined,
    (u) => u.includes('/rpc/billing_apply') ? json(true) : undefined,
    (u, i) => i && i.method === 'POST' ? new Response(null, { status: 201 }) : undefined
  ]);
  const res = fakeRes();
  await B.billingHandler(Object.assign(fakeReq({ method: 'POST', headers: { 'creem-signature': sign(body) }, body: evt, query: { op: 'webhook' } }), { rawBody: body }), res);
  assert.equal(res.statusCode, 200);
  const apply = JSON.parse(calls.find((c) => c.url.includes('billing_apply')).init.body);
  assert.equal(apply.p_user, UID); assert.equal(apply.p_status, 'unpaid'); assert.ok(new Date(apply.p_access_until).getTime() <= Date.now() + 1000); assert.equal(apply.p_cancel, false);
  clearPay();
});
test('webhook: a dispute we cannot match is flagged for the owner, not guessed at', async () => {
  const evt = { id: 'evt_dispute2', eventType: 'dispute.created', created_at: Date.UTC(2026, 11, 28), object: { id: 'disp_2' } };
  const { res, calls } = await hook(evt);
  assert.equal(res.statusCode, 200); assert.ok(!calls.some((c) => c.url.includes('billing_apply')));
});
