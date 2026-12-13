import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeReq, fakeRes, mockFetch, json } from './helpers.js';
Object.assign(process.env, { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'svc', AUDIT_PEPPER: 'p', SIGNUP_GATE: 'g', SIGNUP_GATE_WL: 'w', EARLY_ACCESS_CODE: 'CODE', SITE_URL: 'https://app.test' });
delete process.env.UPSTASH_REDIS_REST_URL;
const handler = (await import('../api/auth/session.js')).default;
const { eaToken, wlToken } = await import('../api/_lib/early.js');
const EA = 'strivon_ea=' + await eaToken('CODE'), WL = 'strivon_wl=' + await wlToken('CODE');
const post = (body, h = {}) => fakeReq({ method: 'POST', headers: { origin: 'https://app.test', 'x-forwarded-for': '9.9.9.9', cookie: EA, ...h }, body });
const sent = (calls) => calls.filter((c) => /auth\/v1\/(signup|recover)/.test(c.url));
const DATA = { birth_date: '2000-01-01', terms_accepted: 'true', policies_accepted: 'true', health_ack: 'true', health_consent: 'true', marketing_opt_in: 'false', display_name: 'Ann', legal_version: '1' };

test('mail: a reset e-mail is sent and the answer never says whether the account exists', async () => {
  const calls = mockFetch([(u) => u.includes('/auth/v1/recover') ? json({ msg: 'User not found' }, 400) : undefined]);
  const res = fakeRes(); await handler(post({ action: 'recover', email: 'Nobody@Example.com' }), res);
  assert.equal(res.statusCode, 200); assert.deepEqual(res.body, { ok: true });
  assert.equal(JSON.parse(sent(calls)[0].init.body).email, 'nobody@example.com');
  assert.ok(sent(calls)[0].url.includes(encodeURIComponent('https://app.test/reset.html')));
});
test('mail: when the database counter says no, nothing is sent and the caller is told how long to wait', async () => {
  globalThis.__rlAllow = false;
  try {
    const calls = mockFetch([(u) => u.includes('/auth/v1/') ? json({}) : undefined]);
    const res = fakeRes(); await handler(post({ action: 'recover', email: 'a@b.co' }), res);
    assert.equal(res.statusCode, 429); assert.equal(res.body.retryAfter, 60); assert.equal(sent(calls).length, 0);
  } finally { globalThis.__rlAllow = true; }
});
test('mail: if the counter cannot be reached the request is refused (fails closed)', async () => {
  const calls = [];
  globalThis.fetch = async (u, init) => { calls.push(String(u)); if (String(u).includes('rl_hit')) throw new Error('down'); return json({}); };
  const res = fakeRes(); await handler(post({ action: 'recover', email: 'a@b.co' }), res);
  assert.equal(res.statusCode, 429); assert.equal(calls.filter((u) => /auth\/v1/.test(u)).length, 0);
});
test('mail: other sites, bad actions and bad addresses are refused before any e-mail', async () => {
  const calls = mockFetch([() => json({})]);
  let res = fakeRes(); await handler(post({ action: 'recover', email: 'a@b.co' }, { origin: 'https://evil.test' }), res); assert.equal(res.statusCode, 403);
  res = fakeRes(); await handler(post({ action: 'magic', email: 'a@b.co' }), res); assert.notEqual(res.statusCode, 200);   // not a mail action: treated as a (invalid) session request
  res = fakeRes(); await handler(post({ action: 'recover', email: 'not-an-email' }), res); assert.equal(res.statusCode, 400);
  res = fakeRes(); await handler(fakeReq({ method: 'GET', headers: { origin: 'https://app.test' } }), res); assert.equal(res.statusCode, 405);
  assert.equal(sent(calls).length, 0);
});
test('mail: sign-up forwards only the allowed profile fields', async () => {
  const calls = mockFetch([(u) => u.includes('/auth/v1/signup') ? json({}) : undefined]);
  const res = fakeRes(); await handler(post({ action: 'signup', email: 'n@e.co', password: 'Str0ng-Passw0rd!', data: { ...DATA, role: 'admin', is_admin: true } }), res);
  assert.equal(res.statusCode, 200);
  const b = JSON.parse(sent(calls)[0].init.body);
  assert.deepEqual(Object.keys(b.data).sort(), ['birth_date','display_name','gate','health_ack','health_consent','legal_version','marketing_opt_in','policies_accepted','terms_accepted']);
});
test('mail: sign-up without accepting the terms or with a short password is refused', async () => {
  mockFetch([() => json({})]);
  let res = fakeRes(); await handler(post({ action: 'signup', email: 'n@e.co', password: 'Str0ng-Passw0rd!', data: { ...DATA, terms_accepted: 'false' } }), res); assert.equal(res.statusCode, 400);
  res = fakeRes(); await handler(post({ action: 'signup', email: 'n@e.co', password: 'short', data: DATA }), res); assert.equal(res.statusCode, 400);
});
test('mail: the per-address window is a minute, then an hour, then a day', async () => {
  const seen = []; globalThis.fetch = async (u, init) => { if (String(u).includes('rl_hit')) { seen.push(JSON.parse(init.body)); return json(true); } return json({}); };
  const res = fakeRes(); await handler(post({ action: 'recover', email: 'a@b.co' }), res);
  const w = seen.map((s) => [s.p_max, s.p_window]);
  assert.deepEqual(w.slice(0, 3), [[1, 60], [3, 3600], [6, 86400]]);
});

test('mail: a sign-up with an address that already has an account says so', async () => {
  mockFetch([(u) => u.includes('/auth/v1/signup') ? json({ id: 'x', identities: [] }) : undefined]);
  const res = fakeRes(); await handler(post({ action: 'signup', email: 'dupe@example.com', password: 'Correct-Horse-9!', data: DATA }), res);
  assert.equal(res.statusCode, 409); assert.equal(res.body.exists, true);
});

test('mail: a waitlist pass signs up only the approved email, with the limited key', async () => {
  const calls = mockFetch([(u) => u.includes('waitlist?email=eq.ok%40example.com') ? json([{ id: '1' }]) : u.includes('waitlist?email=eq.') ? json([]) : undefined, (u) => u.includes('/auth/v1/signup') ? json({ id: 'u', identities: [{}] }) : undefined]);
  let res = fakeRes(); await handler(post({ action: 'signup', email: 'nope@example.com', password: 'Correct-Horse-9!', data: DATA }, { cookie: WL }), res);
  assert.equal(res.statusCode, 403);
  res = fakeRes(); await handler(post({ action: 'signup', email: 'ok@example.com', password: 'Correct-Horse-9!', data: DATA }, { cookie: WL }), res);
  assert.equal(res.statusCode, 200); assert.equal(JSON.parse(sent(calls)[0].init.body).data.gate, 'w');
});
test('mail: full early-access members get the full key and no cookie gets nothing', async () => {
  const calls = mockFetch([(u) => u.includes('/auth/v1/signup') ? json({ id: 'u', identities: [{}] }) : undefined]);
  let res = fakeRes(); await handler(post({ action: 'signup', email: 'f@example.com', password: 'Correct-Horse-9!', data: DATA }), res);
  assert.equal(JSON.parse(sent(calls)[0].init.body).data.gate, 'g');
  res = fakeRes(); await handler(post({ action: 'signup', email: 'g@example.com', password: 'Correct-Horse-9!', data: DATA }, { cookie: '' }), res);
  assert.equal(res.statusCode, 503);
});
