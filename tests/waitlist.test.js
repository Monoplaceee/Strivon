import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeReq, fakeRes, mockFetch, json } from './helpers.js';
Object.assign(process.env, { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'svc', AUDIT_PEPPER: 'p', SITE_URL: 'https://app.test', SMTP_HOST: 'smtp.test', SMTP_USER: 'u@test', SMTP_PASS: 'x', CRON_SECRET: 'cron-secret', EARLY_ACCESS_CODE: 'CODE' });
delete process.env.UPSTASH_REDIS_REST_URL;
const inner = (await import('../api/unsubscribe.js')).default;
const handler = (req, res) => { req.query = { wl: '1', ...(req.query || {}) }; return inner(req, res); };   // same path the rewrite takes
const { setTransport } = await import('../api/_lib/waitlist-mail.js');
const outbox = []; setTransport({ sendMail: async (m) => { outbox.push(m); } });
const post = (body, h = {}, query = {}) => fakeReq({ method: 'POST', headers: { origin: 'https://app.test', 'x-forwarded-for': '7.7.7.7', ...h }, body, query });
const OK = { action: 'apply', name: 'Ana', email: 'Ana@Example.com', plan: 'gym', consent: true };

test('waitlist: a new application is saved and a confirm email is sent', async () => {
  outbox.length = 0; let saved = null;
  mockFetch([(u, i) => u.includes('/rest/v1/waitlist?email=eq.') && (!i.method || i.method === 'GET') ? json(saved ? [{ id: '1', unsub_token: '11111111-1111-4111-8111-111111111111' }] : []) : undefined,
    (u, i) => u.endsWith('/rest/v1/waitlist') && i.method === 'POST' ? (saved = JSON.parse(i.body), new Response(null, { status: 201 })) : undefined]);
  const res = fakeRes(); await handler(post(OK), res);
  assert.equal(res.statusCode, 200); assert.equal(res.body.status, 'sent');
  assert.equal(saved.email, 'ana@example.com'); assert.equal(saved.plan, 'gym'); assert.equal(saved.consent_launch_email, true);
  assert.match(saved.token_hash, /^[0-9a-f]{64}$/);
  assert.equal(outbox.length, 1); assert.match(outbox[0].html, /\/api\/waitlist\?token=[0-9a-f]{64}/);
  assert.ok(!outbox[0].html.includes(saved.token_hash));          // only the hash is stored, the raw token is only in the email
});
test('waitlist: missing consent, bad plan or bad email are refused', async () => {
  mockFetch([() => json([])]);
  for (const bad of [{ ...OK, consent: false }, { ...OK, plan: 'nope' }, { ...OK, email: 'x' }, { ...OK, name: '' }]) {
    const res = fakeRes(); await handler(post(bad), res); assert.equal(res.statusCode, 400);
  }
});
test('waitlist: without email settings applications are refused honestly', async () => {
  const keep = process.env.SMTP_PASS; delete process.env.SMTP_PASS; mockFetch([() => json([])]);
  const res = fakeRes(); await handler(post({ ...OK, email: 'b@example.com' }), res);
  assert.equal(res.statusCode, 503); process.env.SMTP_PASS = keep;
});
test('waitlist: already confirmed email does not get another mail', async () => {
  outbox.length = 0; mockFetch([(u) => u.includes('waitlist?email=eq.') ? json([{ id: '2', confirmed_at: '2026-12-01T00:00:00Z' }]) : undefined]);
  const res = fakeRes(); await handler(post({ ...OK, email: 'c@example.com' }), res);
  assert.equal(res.body.status, 'already'); assert.equal(outbox.length, 0);
});
test('waitlist: confirm link shows a page on GET and only confirms on POST', async () => {
  const token = 'a'.repeat(64); let patched = null; outbox.length = 0;
  const calls = mockFetch([(u, i) => u.includes('waitlist?id=eq.3&select') ? json([{ id: '3', email: 'ana@example.com', name: 'Ana', plan: 'gym', plan_token: '44444444-4444-4444-8444-444444444444', unsub_token: '55555555-5555-4555-8555-555555555555' }]) : undefined, (u, i) => u.includes('waitlist?token_hash=eq.') ? json([{ id: '3', name: 'Ana', plan: 'gym', token_expires_at: new Date(Date.now() + 3600e3).toISOString() }]) : undefined,
    (u, i) => i.method === 'PATCH' ? (patched = JSON.parse(i.body), new Response(null, { status: 204 })) : undefined]);
  let res = fakeRes(); await handler(fakeReq({ method: 'GET', query: { token } }), res);
  assert.equal(res.statusCode, 200); assert.equal(patched, null);
  res = fakeRes(); await handler(post({}, {}, { token }), res);
  assert.equal(res.statusCode, 200); assert.ok(patched && patched.confirmed_at && patched.token_hash === null); assert.match(res.body, /Gym plan/); assert.match(res.body, /myplan=44444444/); assert.equal(outbox.length, 1);
});
test('waitlist: an expired confirm link is refused', async () => {
  mockFetch([(u) => u.includes('waitlist?token_hash=eq.') ? json([{ id: '4', name: 'A', plan: 'gym', token_expires_at: '2020-01-01T00:00:00Z' }]) : undefined]);
  const res = fakeRes(); await handler(post({}, {}, { token: 'b'.repeat(64) }), res); assert.equal(res.statusCode, 400);
});
test('waitlist: the launch email needs the secret', async () => {
  mockFetch([() => json([])]);
  let res = fakeRes(); await handler(post({ action: 'launch' }), res); assert.equal(res.statusCode, 401);
  res = fakeRes(); await handler(post({ action: 'launch' }, { authorization: 'Bearer wrong' }), res); assert.equal(res.statusCode, 401);
});
test('waitlist: launch emails go only to confirmed people who agreed', async () => {
  outbox.length = 0; const calls = mockFetch([(u, i) => u.includes('confirmed_at=not.is.null') ? json([{ id: '5', email: 'd@example.com', name: 'Dan', plan: 'calisthenics', unsub_token: '22222222-2222-4222-8222-222222222222' }]) : undefined,
    (u, i) => i.method === 'PATCH' ? new Response(null, { status: 204 }) : undefined]);
  const res = fakeRes(); await handler(post({ action: 'launch' }, { authorization: 'Bearer cron-secret' }), res);
  assert.equal(res.body.sent, 1); assert.equal(outbox.length, 1); assert.ok(calls.some((c) => /consent_launch_email=eq\.true/.test(c.url)));
});
test('waitlist: unsubscribing deletes the application', async () => {
  const id = '33333333-3333-4333-8333-333333333333'; const calls = mockFetch([(u, i) => i.method === 'DELETE' ? new Response(null, { status: 204 }) : undefined]);
  const res = fakeRes(); await handler(post({}, {}, { unsub: id }), res);
  assert.equal(res.statusCode, 200); assert.ok(calls.some((c) => c.init.method === 'DELETE' && c.url.includes(id)));
});

const PT = '44444444-4444-4444-8444-444444444444';
test('waitlist: the full plan is shown only to a confirmed member, and only their own plan', async () => {
  mockFetch([(u) => u.includes(`plan_token=eq.${PT}`) ? json([{ id: '1', name: 'Ana', plan: 'gym', confirmed_at: '2026-12-01T00:00:00Z' }]) : json([])]);
  let res = fakeRes(); await handler(fakeReq({ method: 'GET', query: { myplan: PT } }), res);
  assert.equal(res.statusCode, 200); assert.match(res.body, /Romanian deadlift/); assert.ok(!/Pike push-up/.test(res.body)); assert.equal(res.headers['x-robots-tag'], 'noindex, nofollow');
  res = fakeRes(); await handler(fakeReq({ method: 'GET', query: { myplan: '66666666-6666-4666-8666-666666666666' } }), res); assert.equal(res.statusCode, 404);
  mockFetch([() => json([{ id: '1', name: 'Ana', plan: 'gym', confirmed_at: null }])]);
  res = fakeRes(); await handler(fakeReq({ method: 'GET', query: { myplan: PT } }), res); assert.equal(res.statusCode, 404);
});
test('waitlist: the access link works only after approval and then sets the limited pass', async () => {
  mockFetch([() => json([{ id: '1', name: 'Ana', email: 'ana@example.com', plan: 'gym', confirmed_at: 'x', approved_at: null }])]);
  let res = fakeRes(); await handler(post({}, {}, { access: PT }), res); assert.equal(res.statusCode, 403);
  mockFetch([() => json([{ id: '1', name: 'Ana', email: 'ana@example.com', plan: 'gym', confirmed_at: 'x', approved_at: 'y' }])]);
  res = fakeRes(); await handler(post({}, {}, { access: PT }), res);
  assert.equal(res.statusCode, 303); assert.match(String(res.headers['set-cookie']), /strivon_wl=[0-9a-f]{64}.*HttpOnly/); assert.equal(res.headers.location, '/signup.html');
});
test('waitlist: approving needs the secret and emails the access link', async () => {
  outbox.length = 0; mockFetch([(u) => u.includes('approved_at=is.null') ? json([{ id: '1', email: 'e@example.com', name: 'Eve', plan: 'weight_loss', unsub_token: '55555555-5555-4555-8555-555555555555', plan_token: PT }]) : undefined, (u, i) => i.method === 'PATCH' ? new Response(null, { status: 204 }) : undefined]);
  let res = fakeRes(); await handler(post({ action: 'approve' }), res); assert.equal(res.statusCode, 401);
  res = fakeRes(); await handler(post({ action: 'approve', count: 5 }, { authorization: 'Bearer cron-secret' }), res);
  assert.equal(res.body.approved, 1); assert.match(outbox[0].html, /access=44444444/); assert.match(outbox[0].text, /AI features are for full members/);
});

test('waitlist: the owner list and the trial actions need the owner', async () => {
  const get = (h = {}) => fakeReq({ method: 'GET', headers: { 'x-forwarded-for': '8.8.8.8', ...h }, query: { list: '1' } });
  let res = fakeRes(); await handler(get(), res); assert.equal(res.statusCode, 404);
  mockFetch([(u) => u.includes('/rest/v1/waitlist?select=') ? json([{ id: '1', email: 'a@example.com', name: 'Ana', plan: 'gym', consent_launch_email: true, confirmed_at: '2026-12-01T00:00:00Z', approved_at: '2026-12-02T00:00:00Z', launch_notified_at: null, created_at: '2026-12-01T00:00:00Z' }]) : undefined,
    (u) => u.includes('rpc/admin_trials') ? json([{ email: 'a@example.com', trial_ends_at: '2026-12-20T00:00:00Z', blocked: false, created_at: '2026-12-13T00:00:00Z' }]) : undefined]);
  res = fakeRes(); await handler(get({ authorization: 'Bearer cron-secret' }), res);
  assert.equal(res.statusCode, 200); assert.equal(res.body.applications[0].account.blocked, false); assert.equal(res.body.applications[0].plan, 'gym');
  res = fakeRes(); await handler(post({ action: 'activate', email: 'a@example.com' }), res); assert.equal(res.statusCode, 404);
  let rpc = null; mockFetch([(u, i) => u.includes('rpc/set_trial') ? (rpc = JSON.parse(i.body), json(1)) : undefined]);
  res = fakeRes(); await handler(post({ action: 'extend', email: 'A@Example.com', days: 99 }, { authorization: 'Bearer cron-secret' }), res);
  assert.equal(res.statusCode, 200); assert.deepEqual(rpc, { p_email: 'a@example.com', p_mode: 'extend', p_days: 60 });
  mockFetch([(u) => u.includes('rpc/set_trial') ? json(0) : undefined]);
  res = fakeRes(); await handler(post({ action: 'end', email: 'nobody@example.com' }, { authorization: 'Bearer cron-secret' }), res); assert.equal(res.statusCode, 404);
});
