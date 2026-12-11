import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeReq, fakeRes, mockFetch, json } from './helpers.js';
Object.assign(process.env, { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'svc', AUDIT_PEPPER: 'pepper', SITE_URL: 'https://app.test' });
delete process.env.UPSTASH_REDIS_REST_URL;
const del = (await import('../api/account/delete.js')).default;
const exp = (await import('../api/account/export.js')).default;
const unsub = (await import('../api/unsubscribe.js')).default;
const sess = (await import('../api/auth/session.js')).default;
const overview = (await import('../api/admin/overview.js')).default;
const SECRET_PW = 'S3cret-Passw0rd!';
const origin = { origin: 'https://app.test' };

function backend({ admin = false, pwOk = true, user = true } = {}) {
  return mockFetch([
    (u) => u.includes('/auth/v1/user') ? (user ? json({ id: 'user-1', email: 'a@x.com', created_at: 'now' }) : json({}, 401)) : undefined,
    (u) => u.includes('rpc/is_admin') ? json(admin) : undefined,
    (u) => u.includes('grant_type=password') ? (pwOk ? json({ access_token: 'x' }) : json({ error: 'bad' }, 400)) : undefined,
    (u, i) => u.includes('/auth/v1/admin/users/') && i.method === 'DELETE' ? new Response(null, { status: 200 }) : undefined,
    (u) => u.includes('rest/v1/audit_log') ? new Response(null, { status: 201 }) : undefined,
    (u) => u.includes('rpc/export_my_data') ? json({ profile: { id: 'user-1' }, documents: [] }) : undefined,
    (u) => u.includes('rpc/unsubscribe_by_token') ? json(true) : undefined,
    (u) => u.includes('profiles?select=count') ? new Response('[]', { headers: { 'content-range': '0-0/7' } }) : undefined,
    (u) => u.includes('?select=count') || u.includes('&select=count') ? new Response('[]', { headers: { 'content-range': '0-0/3' } }) : undefined
  ]);
}
const post = (body, headers = {}) => fakeReq({ method: 'POST', headers: { ...origin, authorization: 'Bearer tok', ...headers }, body });

test('delete: cross-site request is blocked (CSRF)', async () => {
  const calls = backend(); const res = fakeRes();
  await del(fakeReq({ method: 'POST', headers: { origin: 'https://evil.test', authorization: 'Bearer tok' }, body: { password: SECRET_PW, confirm: 'DELETE MY ACCOUNT' } }), res);
  assert.equal(res.statusCode, 403); assert.equal(calls.length, 0);
});
test('delete: needs sign-in', async () => { backend({ user: false }); const res = fakeRes(); await del(post({ password: 'x', confirm: 'DELETE MY ACCOUNT' }), res); assert.equal(res.statusCode, 401); });
test('delete: needs the typed phrase', async () => { const c = backend(); const res = fakeRes(); await del(post({ password: SECRET_PW, confirm: 'delete' }), res); assert.equal(res.statusCode, 400); assert.ok(!c.some(x => x.init.method === 'DELETE')); });
test('delete: wrong password does not delete', async () => { const c = backend({ pwOk: false }); const res = fakeRes(); await del(post({ password: 'nope', confirm: 'DELETE MY ACCOUNT' }), res); assert.equal(res.statusCode, 403); assert.ok(!c.some(x => x.init.method === 'DELETE')); });
test('delete: the admin account cannot be deleted by accident', async () => { const c = backend({ admin: true }); const res = fakeRes(); await del(post({ password: SECRET_PW, confirm: 'DELETE MY ACCOUNT' }), res); assert.equal(res.statusCode, 409); assert.ok(!c.some(x => x.init.method === 'DELETE')); });
test('delete: success deletes the auth user, clears cookie, audits with a hash only', async () => {
  const c = backend(); const res = fakeRes(); await del(post({ password: SECRET_PW, confirm: 'DELETE MY ACCOUNT' }), res);
  assert.equal(res.statusCode, 200); assert.match([].concat(res.headers['set-cookie']).join('\n'), /Max-Age=0/);
  assert.ok(c.some(x => x.url.includes('/auth/v1/admin/users/user-1') && x.init.method === 'DELETE'));
  const a = c.find(x => x.url.includes('audit_log')); assert.ok(a); assert.ok(!a.init.body.includes('a@x.com') && !a.init.body.includes('user-1'));
  assert.ok(!JSON.stringify(c.map(x => x.url)).includes(SECRET_PW));
});
test('export: returns only what the RPC (running as the user) returned', async () => {
  const c = backend(); const res = fakeRes(); await exp(fakeReq({ headers: { authorization: 'Bearer tok' } }), res);
  assert.equal(res.statusCode, 200); assert.equal(res.body.account.id, 'user-1'); assert.match(res.headers['content-disposition'], /attachment/);
  const call = c.find(x => x.url.includes('export_my_data')); assert.equal(call.init.headers.Authorization, 'Bearer tok'); assert.equal(call.init.headers.apikey, 'anon');
});
test('export: signed-out gets 401', async () => { backend({ user: false }); const res = fakeRes(); await exp(fakeReq(), res); assert.equal(res.statusCode, 401); });
test('unsubscribe: GET shows a button, does not unsubscribe (link scanners are harmless)', async () => {
  const c = backend(); const res = fakeRes(); await unsub(fakeReq({ query: { token: '3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f' } }), res);
  assert.equal(res.statusCode, 200); assert.match(res.body, /<form method="post"/); assert.ok(!c.some(x => x.url.includes('unsubscribe_by_token')));
});
test('unsubscribe: POST with a valid token unsubscribes using the service role', async () => {
  const c = backend(); const res = fakeRes(); await unsub(fakeReq({ method: 'POST', headers: { accept: 'application/json' }, query: { token: '3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f' } }), res);
  assert.equal(res.statusCode, 200); const k = c.find(x => x.url.includes('unsubscribe_by_token')); assert.ok(k); assert.equal(JSON.parse(k.init.body).tok, '3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f');
});
test('unsubscribe: garbage token never reaches the database and gets the same answer', async () => {
  const c = backend(); const a = fakeRes(), b = fakeRes();
  await unsub(fakeReq({ method: 'POST', query: { token: "x'; drop table users;--" } }), a);
  await unsub(fakeReq({ method: 'POST', query: { token: '3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f' } }), b);
  assert.equal(a.statusCode, 200); assert.equal(a.body, b.body); assert.equal(c.filter(x => x.url.includes('unsubscribe_by_token')).length, 1);
});
test('session: sets an HttpOnly, Secure, SameSite=Strict cookie for a valid token', async () => {
  backend(); const res = fakeRes(); const payload = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 600 })).toString('base64url');
  await sess(post({ access_token: `h.${payload}.s` }), res);
  assert.equal(res.statusCode, 200); const c = [].concat(res.headers['set-cookie']).join('\n'); assert.match(c, /HttpOnly/); assert.match(c, /Secure/); assert.match(c, /SameSite=Strict/);
});
test('session: invalid token sets nothing', async () => { backend({ user: false }); const res = fakeRes(); await sess(post({ access_token: 'bad' }), res); assert.equal(res.statusCode, 401); assert.match([].concat(res.headers['set-cookie']).join('\n'), /Max-Age=0/); });
test('admin api: non-admin gets 404, owner gets numbers only', async () => {
  backend({ admin: false }); let res = fakeRes(); await overview(fakeReq({ headers: { authorization: 'Bearer tok' } }), res); assert.equal(res.statusCode, 404);
  backend({ admin: true }); res = fakeRes(); await overview(fakeReq({ headers: { authorization: 'Bearer tok' } }), res); assert.equal(res.statusCode, 200);
  assert.deepEqual(Object.keys(res.body).sort(), ['documents', 'marketing_optins', 'profiles']);
});
test('methods: wrong method is rejected', async () => { const res = fakeRes(); await del(fakeReq({ method: 'GET' }), res); assert.equal(res.statusCode, 405); });
test('rate limit: the 4th call in a window is refused (Upstash mocked)', async () => {
  process.env.UPSTASH_REDIS_REST_URL = 'https://u.test'; process.env.UPSTASH_REDIS_REST_TOKEN = 't';
  let n = 0; mockFetch([(u) => u.startsWith('https://u.test') ? json([{ result: ++n }, { result: 1 }]) : undefined]);
  const { limit } = await import('../api/_lib/ratelimit.js'); const out = [];
  for (let i = 0; i < 5; i++) out.push(await limit(fakeReq({ headers: { 'x-forwarded-for': '1.2.3.4' } }), 'x', 3, 60));
  assert.deepEqual(out, [true, true, true, false, false]);
  globalThis.fetch = async () => { throw new Error('redis down'); };
  assert.equal(await limit(fakeReq(), 'x', 3, 60, { strict: true }), false);   // strict routes fail closed
  assert.equal(await limit(fakeReq(), 'x', 3, 60), true);                      // normal routes fail open
  delete process.env.UPSTASH_REDIS_REST_URL;
});

// ---- push reminders ----
Object.assign(process.env, { VAPID_PUBLIC_KEY: 'BPublicKeyPlaceholder', VAPID_PRIVATE_KEY: 'priv', CRON_SECRET: 'x'.repeat(40) });
const pushSub = (await import('../api/push/subscribe.js')).default;
const pushTick = (await import('../api/push/tick.js')).default;
const goodSub = { subscription: { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'B' + 'a'.repeat(86), auth: 'a'.repeat(22) } }, tz: 'Europe/Belgrade', time: '18:30', days: [1, 3, 5] };
const preq = (method, body, headers = {}) => fakeReq({ method, headers: { ...origin, authorization: 'Bearer t', ...headers }, body });
test('push: public key is served without signing in', async () => { const r = fakeRes(); await pushSub(fakeReq({ method: 'GET' }), r); assert.equal(r.statusCode, 200); assert.equal(r.body.publicKey, 'BPublicKeyPlaceholder'); });
test('push: subscribing needs sign-in and same origin', async () => {
  backend({ user: false }); let r = fakeRes(); await pushSub(preq('POST', goodSub), r); assert.equal(r.statusCode, 401);
  backend(); r = fakeRes(); await pushSub(fakeReq({ method: 'POST', headers: { origin: 'https://evil.test', authorization: 'Bearer t' }, body: goodSub }), r); assert.equal(r.statusCode, 403);
});
test('push: rejects endpoints that are not real push services, bad times, days and keys', async () => {
  const bad = [{ ...goodSub, subscription: { ...goodSub.subscription, endpoint: 'https://169.254.169.254/x' } }, { ...goodSub, time: '25:00' }, { ...goodSub, days: [9] }, { ...goodSub, days: [] },
    { ...goodSub, tz: '../../etc' }, { ...goodSub, subscription: { ...goodSub.subscription, keys: { p256dh: 'short', auth: 'a'.repeat(22) } } }];
  for (const b of bad) { backend(); const r = fakeRes(); await pushSub(preq('POST', b), r); assert.equal(r.statusCode, 400, JSON.stringify(b).slice(0, 80)); }
});
test('push: a good subscription is saved through the database function with the right values', async () => {
  const calls = mockFetch([(u) => u.includes('/auth/v1/user') ? json({ id: 'user-1' }) : undefined, (u) => u.includes('rpc/push_upsert') ? json(true) : undefined]);
  const r = fakeRes(); await pushSub(preq('POST', goodSub), r); assert.equal(r.statusCode, 200);
  const body = JSON.parse(calls.find((c) => c.url.includes('push_upsert')).init.body);
  assert.equal(body.p_user, 'user-1'); assert.equal(body.p_prefs.workout.time, '18:30'); assert.deepEqual(body.p_prefs.workout.days, [1, 3, 5]); assert.equal(body.p_prefs.streak.on, true); assert.equal(body.p_prefs.meals.on, false); assert.equal(body.p_tz, 'Europe/Belgrade');
});
test('push: the tick route only answers to the secret', async () => {
  for (const h of [{}, { 'x-cron-secret': 'wrong' }, { 'x-cron-secret': 'x'.repeat(39) }]) { backend(); const r = fakeRes(); await pushTick(fakeReq({ method: 'POST', headers: h }), r); assert.equal(r.statusCode, 401); }
  const rr = fakeRes(); await pushTick(fakeReq({ method: 'GET' }), rr); assert.equal(rr.statusCode, 405);
});
test('push: the tick sends due reminders and removes dead subscriptions', async () => {
  const { generateVapidKeys } = await import('../api/_lib/webpush.js'); const k = generateVapidKeys();
  process.env.VAPID_PUBLIC_KEY = k.publicKey; process.env.VAPID_PRIVATE_KEY = k.privateKey;
  const { createECDH, randomBytes } = await import('node:crypto'); const ua = createECDH('prime256v1'); ua.generateKeys();
  const mk = (id, ep) => ({ id, endpoint: ep, p256dh: ua.getPublicKey().toString('base64url'), auth: randomBytes(16).toString('base64url') });
  const marks = [];
  mockFetch([(u) => u.includes('rpc/push_claim_due') ? json([mk('a', 'https://fcm.googleapis.com/ok'), mk('b', 'https://fcm.googleapis.com/dead')]) : undefined,
    (u, i) => u.includes('rpc/push_result') ? (marks.push(JSON.parse(i.body)), new Response(null, { status: 204 })) : undefined,
    (u) => u.endsWith('/ok') ? new Response(null, { status: 201 }) : u.endsWith('/dead') ? new Response(null, { status: 410 }) : undefined]);
  const r = fakeRes(); await pushTick(fakeReq({ method: 'POST', headers: { 'x-cron-secret': 'x'.repeat(40) } }), r);
  assert.deepEqual(r.body, { due: 2, sent: 1, gone: 1, failed: 0 });
  assert.equal(marks.find((m) => m.p_id === 'b').p_gone, true); assert.equal(marks.find((m) => m.p_id === 'a').p_ok, true);
});

// ---- login resume (renewal cookie) ----
const resume = (await import('../api/auth/resume.js')).default;
const tokenBody = () => ({ access_token: 'h.' + Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url') + '.s', refresh_token: 'newrefresh1', expires_in: 3600, user: { id: 'u1', email: 'a@x.com' } });
const cookieHdr = (v) => ({ ...origin, cookie: 'fa_rt=' + encodeURIComponent(v) });
test('session: with a refresh token it also sets the long-lived renewal cookie (30 days when kept)', async () => {
  backend(); const res = fakeRes(); const payload = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 600 })).toString('base64url');
  await sess(post({ access_token: `h.${payload}.s`, refresh_token: 'abcdef123456', keep: true }), res);
  const c = [].concat(res.headers['set-cookie']); const rt = c.find((x) => x.startsWith('fa_rt='));
  assert.ok(rt); assert.match(rt, /HttpOnly/); assert.match(rt, /Max-Age=2592000/); assert.match(decodeURIComponent(rt), /^fa_rt=p\.abcdef123456/);
  const res2 = fakeRes(); backend(); await sess(post({ access_token: `h.${payload}.s`, refresh_token: 'abcdef123456', keep: false }), res2);
  assert.doesNotMatch([].concat(res2.headers['set-cookie']).find((x) => x.startsWith('fa_rt=')), /Max-Age/);   // tab-only login: no persistence
});
test('resume: no cookie, wrong origin and junk cookie are refused', async () => {
  mockFetch([]); let r = fakeRes(); await resume(fakeReq({ method: 'POST', headers: origin }), r); assert.equal(r.statusCode, 401);
  r = fakeRes(); await resume(fakeReq({ method: 'POST', headers: { origin: 'https://evil.test', cookie: 'fa_rt=p.abcdef123456' } }), r); assert.equal(r.statusCode, 403);
  r = fakeRes(); await resume(fakeReq({ method: 'POST', headers: cookieHdr('x.<script>') }), r); assert.equal(r.statusCode, 401);
  r = fakeRes(); await resume(fakeReq({ method: 'GET' }), r); assert.equal(r.statusCode, 405);
});
test('resume: a valid renewal cookie returns a fresh session and rotates both cookies', async () => {
  const calls = mockFetch([(u) => u.includes('grant_type=refresh_token') ? json(tokenBody()) : undefined]);
  const r = fakeRes(); await resume(fakeReq({ method: 'POST', headers: cookieHdr('p.oldrefresh1') }), r);
  assert.equal(r.statusCode, 200); assert.equal(r.body.refresh_token, 'newrefresh1'); assert.equal(r.body.persistent, true);
  assert.equal(JSON.parse(calls[0].init.body).refresh_token, 'oldrefresh1');
  const c = [].concat(r.headers['set-cookie']).join('\n'); assert.match(c, /fa_at=/); assert.match(decodeURIComponent(c), /fa_rt=p\.newrefresh1/);
});
test('resume: a dead token clears the cookies and says sign in', async () => {
  mockFetch([(u) => u.includes('grant_type=refresh_token') ? json({ error: 'invalid' }, 400) : undefined]);
  const r = fakeRes(); await resume(fakeReq({ method: 'POST', headers: cookieHdr('s.deadtoken12') }), r);
  assert.equal(r.statusCode, 401); assert.match([].concat(r.headers['set-cookie']).join('\n'), /fa_rt=.*Max-Age=0/);
});

test('push: full preferences are accepted and cleaned; malformed ones refused', async () => {
  const calls = mockFetch([(u) => u.includes('/auth/v1/user') ? json({ id: 'user-1' }) : undefined, (u) => u.includes('rpc/push_upsert') ? json(true) : undefined]);
  const prefs = { workout: { on: false, time: '07:15', days: [6, 0, 0] }, meals: { on: true, time: '12:00' }, water: { on: true }, streak: { on: false }, account: { on: false }, evil: { x: 1 } };
  const r = fakeRes(); await pushSub(preq('POST', { ...goodSub, prefs }), r); assert.equal(r.statusCode, 200);
  const sent = JSON.parse(calls.find((c) => c.url.includes('push_upsert')).init.body).p_prefs;
  assert.deepEqual(sent, { workout: { on: false, time: '07:15', days: [0, 6] }, meals: { on: true, time: '12:00' }, water: { on: true }, streak: { on: false }, account: { on: false }, alarm: { on: false, time: '07:00', days: [0, 1, 2, 3, 4, 5, 6], repeat: true }, weekly: { on: true } });
  for (const bad of [{ workout: { time: '7:5' } }, { meals: { time: '24:00' } }, { workout: { days: [] } }, { workout: { days: ['x'] } }, 'str', [1]]) {
    backend(); const rr = fakeRes(); await pushSub(preq('POST', { ...goodSub, prefs: bad }), rr); assert.equal(rr.statusCode, 400, JSON.stringify(bad));
  }
});
test('push: the tick sends each kind its own message and also event notifications', async () => {
  const { generateVapidKeys } = await import('../api/_lib/webpush.js'); const k = generateVapidKeys();
  process.env.VAPID_PUBLIC_KEY = k.publicKey; process.env.VAPID_PRIVATE_KEY = k.privateKey;
  const { createECDH, randomBytes } = await import('node:crypto'); const ua = createECDH('prime256v1'); ua.generateKeys();
  const mk = (id, extra) => ({ id, endpoint: 'https://fcm.googleapis.com/' + id, p256dh: ua.getPublicKey().toString('base64url'), auth: randomBytes(16).toString('base64url'), ...extra });
  const calls = mockFetch([(u) => u.includes('rpc/push_claim_due') ? json([mk('s1', { kind: 'streak' }), mk('w1', { kind: 'water2' }), mk('m1', { kind: 'meals' })]) : undefined,
    (u) => u.includes('rpc/push_claim_outbox') ? json([mk('e1', { outbox_id: 1, title: 'Your appeal was accepted', body: 'Open STRIVON to read the owner\'s note.', url: '/app/' })]) : undefined,
    (u) => u.includes('rpc/push_result') ? new Response(null, { status: 204 }) : undefined, (u) => u.startsWith('https://fcm.googleapis.com/') ? new Response(null, { status: 201 }) : undefined]);
  const r = fakeRes(); await pushTick(fakeReq({ method: 'POST', headers: { 'x-cron-secret': 'x'.repeat(40) } }), r);
  assert.deepEqual(r.body, { due: 4, sent: 4, gone: 0, failed: 0 });
  assert.equal(calls.filter((c) => c.url.startsWith('https://fcm.googleapis.com/')).length, 4);
});
