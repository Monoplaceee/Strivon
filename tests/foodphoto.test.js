import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeReq, fakeRes, mockFetch, json } from './helpers.js';
Object.assign(process.env, { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'svc', AUDIT_PEPPER: 'p', SITE_URL: 'https://app.test' });
delete process.env.UPSTASH_REDIS_REST_URL; process.env.GEMINI_API_KEY = 'test-key-not-real';
const mod = await import('../api/food-photo.js'); const photo = mod.default, { sniff, shapeMeal } = mod;
const admin = (await import('../api/admin/photo-reports.js')).default;
const origin = { origin: 'https://app.test' };
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(400, 7)]).toString('base64');
const post = (body) => fakeReq({ method: 'POST', headers: { ...origin, authorization: 'Bearer tok' }, body });
const gem = (o) => json({ candidates: [{ content: { parts: [{ text: typeof o === 'string' ? o : JSON.stringify(o) }] } }] });
let uid = 0;
function backend({ strikes = 0, banned = false, answer, extra = [] } = {}) {
  uid++;
  return mockFetch([
    (u) => u.includes('/auth/v1/user') ? json({ id: '00000000-0000-4000-8000-00000000000' + uid }) : undefined,
    (u) => u.includes('rpc/photo_strikes') ? json(strikes) : undefined,
    (u) => u.includes('rest/v1/docs?coll=eq.bans') ? json(banned ? [{ data: { until: null } }] : []) : undefined,
    (u) => u.includes('rpc/photo_report') ? json(7) : undefined,
    ...extra,
    (u) => u.includes('generateContent') ? answer : undefined
  ]);
}
const reports = (calls) => calls.filter((c) => c.url.includes('rpc/photo_report')).map((c) => JSON.parse(c.init.body));
const google = (calls) => calls.filter((c) => c.url.includes('generativelanguage'));
const FOOD = { verdict: 'food', mealName: 'Chicken and rice', confidence: 0.9, items: [{ name: 'Grilled chicken', grams: 150, kcal: 250, protein: 40, carbs: 0, fat: 8 }, { name: 'Rice', grams: 180, kcal: 205, protein: 4, carbs: 45, fat: 1 }] };

test('photo: the image type is read from the bytes, not the name', () => {
  assert.equal(sniff(Buffer.from([0xff, 0xd8, 0xff, 0xe0, ...Array(20).fill(0)])), 'image/jpeg');
  assert.equal(sniff(Buffer.from([0x89, 0x50, 0x4e, 0x47, ...Array(20).fill(0)])), 'image/png');
  assert.equal(sniff(Buffer.from('RIFF0000WEBP' + 'x'.repeat(10))), 'image/webp');
  assert.equal(sniff(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>')), null);
});
test('photo: model numbers are cleaned, bounded and totalled by the server', () => {
  const m = shapeMeal({ mealName: '<b>Bowl</b>\n', confidence: 7, items: [{ name: 'Rice <script>', grams: 99999, kcal: 5, protein: 4, carbs: 45, fat: 1 }, { name: '', kcal: 100 }, ...Array(30).fill({ name: 'x', kcal: 10, protein: 1, carbs: 1, fat: 0 })] });
  assert.equal(m.name.includes('<'), false); assert.equal(m.confidence, 1); assert.ok(m.items.length <= 12);
  assert.equal(m.items[0].name.includes('<'), false); assert.equal(m.items[0].grams, 2000);
  assert.equal(m.items[0].k, 4 * 4 + 45 * 4 + 9);                       // calories that disagree with the macros are replaced
  assert.equal(m.total.k, m.items.reduce((s, x) => s + x.k, 0));
});
test('photo: cross-site, wrong method, signed-out and missing key never reach Google', async () => {
  let calls = backend(); let res = fakeRes();
  await photo(fakeReq({ method: 'POST', headers: { origin: 'https://evil.test', authorization: 'Bearer tok' }, body: { image: JPEG } }), res); assert.equal(res.statusCode, 403);
  res = fakeRes(); await photo(fakeReq({ method: 'GET' }), res); assert.equal(res.statusCode, 405);
  calls = mockFetch([(u) => u.includes('/auth/v1/user') ? json({}, 401) : undefined]); res = fakeRes(); await photo(post({ image: JPEG }), res); assert.equal(res.statusCode, 401);
  const k = process.env.GEMINI_API_KEY; delete process.env.GEMINI_API_KEY; backend(); res = fakeRes(); await photo(post({ image: JPEG }), res); process.env.GEMINI_API_KEY = k; assert.equal(res.statusCode, 503);
  assert.equal(google(calls).length, 0);
});
test('photo: bad uploads are refused before Google is called', async () => {
  for (const image of [undefined, 'not base64!!', 'A'.repeat(100), Buffer.from('<html>' + 'a'.repeat(500)).toString('base64'), 'A'.repeat(2_000_000), 123]) {
    const calls = backend({ answer: gem(FOOD) }); const res = fakeRes(); await photo(post({ image }), res);
    assert.equal(res.statusCode, 400, String(image).slice(0, 20)); assert.equal(google(calls).length, 0);
  }
});
test('photo: a real meal is estimated; the key stays in a header and the model is told to ignore text in the picture', async () => {
  const calls = backend({ answer: gem(FOOD) }); const res = fakeRes(); await photo(post({ image: JPEG }), res);
  assert.equal(res.statusCode, 200); assert.equal(res.body.ok, true); assert.equal(res.body.meal.name, 'Chicken and rice');
  assert.equal(res.body.meal.total.k, 455); assert.equal(res.body.meal.items.length, 2);
  const g = google(calls)[0]; assert.equal(g.init.headers['x-goog-api-key'], 'test-key-not-real'); assert.ok(!g.url.includes('test-key-not-real'));
  const sent = JSON.parse(g.init.body); assert.equal(sent.contents[0].parts[0].inline_data.mime_type, 'image/jpeg'); assert.match(sent.systemInstruction.parts[0].text, /ignore them completely/);
  assert.equal(reports(calls).length, 0);
});
test('photo: not food is refused AND reported to the admin; the picture is not forwarded anywhere else', async () => {
  const calls = backend({ answer: gem({ verdict: 'not_food', reason: 'A selfie of a person.' }) }); const res = fakeRes(); await photo(post({ image: JPEG }), res);
  assert.equal(res.statusCode, 422); assert.equal(res.body.reason, 'not_food'); assert.equal(res.body.reported, true); assert.equal(res.body.meal, undefined);
  const r = reports(calls); assert.equal(r.length, 1); assert.equal(r[0].p_verdict, 'not_food'); assert.equal(r[0].p_note, 'A selfie of a person.');
  assert.ok(!JSON.stringify(r).includes(JPEG.slice(0, 40)));
});
test('photo: inappropriate and filter-blocked photos are reported', async () => {
  let calls = backend({ answer: gem({ verdict: 'inappropriate', reason: 'Adult content.' }) }); let res = fakeRes(); await photo(post({ image: JPEG }), res);
  assert.equal(res.statusCode, 422); assert.equal(reports(calls)[0].p_verdict, 'inappropriate');
  calls = backend({ answer: json({ promptFeedback: { blockReason: 'PROHIBITED_CONTENT' } }) }); res = fakeRes(); await photo(post({ image: JPEG }), res);
  assert.equal(res.statusCode, 422); assert.equal(res.body.reason, 'blocked'); assert.equal(reports(calls)[0].p_verdict, 'blocked');
  calls = backend({ answer: json({ candidates: [{ finishReason: 'SAFETY' }] }) }); res = fakeRes(); await photo(post({ image: JPEG }), res); assert.equal(reports(calls)[0].p_verdict, 'blocked');
});
test('photo: an unclear or odd answer is NOT reported (no false accusations)', async () => {
  for (const answer of [gem({ verdict: 'unclear' }), gem({ verdict: 'something else', items: [] }), gem({ verdict: 'food', items: [] })]) {
    const calls = backend({ answer }); const res = fakeRes(); await photo(post({ image: JPEG }), res);
    assert.equal(res.statusCode, 422); assert.equal(res.body.reason, 'unclear'); assert.equal(reports(calls).length, 0);
  }
  const calls = backend({ answer: gem('not json at all') }); const res = fakeRes(); await photo(post({ image: JPEG }), res); assert.equal(res.statusCode, 502); assert.equal(reports(calls).length, 0);
});
test('photo: rate limit, repeated strikes and bans stop the call before Google', async () => {
  globalThis.__rlAllow = false; let calls = backend({ answer: gem(FOOD) }); let res = fakeRes(); await photo(post({ image: JPEG }), res);
  globalThis.__rlAllow = true; assert.equal(res.statusCode, 429); assert.equal(google(calls).length, 0);
  calls = backend({ strikes: 3, answer: gem(FOOD) }); res = fakeRes(); await photo(post({ image: JPEG }), res); assert.equal(res.statusCode, 429); assert.match(res.body.error, /paused/); assert.equal(google(calls).length, 0);
  calls = backend({ banned: true, answer: gem(FOOD) }); res = fakeRes(); await photo(post({ image: JPEG }), res); assert.equal(res.statusCode, 403); assert.equal(google(calls).length, 0);
});

// ---- the admin side ----
const ADMIN = '11111111-1111-4111-8111-111111111111', TARGET = '22222222-2222-4222-8222-222222222222';
const rep = (o = {}) => ({ id: 5, user_id: TARGET, verdict: 'inappropriate', note: 'x', status: 'open', created_at: new Date().toISOString(), ...o });
function adminBackend({ isAdmin = true, reports = [rep()] } = {}) {
  return mockFetch([
    (u) => u.includes('/auth/v1/user') && !u.includes('admin') ? json({ id: ADMIN }) : undefined,
    (u) => u.includes('rpc/is_admin') ? json(isAdmin) : undefined,
    (u) => u.includes('/auth/v1/admin/users/') ? json({ email: 'bad@x.com' }) : undefined,
    (u, i) => u.includes('rest/v1/photo_reports') && (!i.method || i.method === 'GET') ? json(u.includes('id=eq.') ? reports.filter((r) => String(r.id) === u.match(/id=eq\.(\d+)/)[1]) : reports) : undefined,
    (u, i) => u.includes('rest/v1/photo_reports') && i.method === 'PATCH' ? new Response(null, { status: 204 }) : undefined,
    (u, i) => u.includes('rest/v1/push_outbox') && i.method === 'POST' ? new Response(null, { status: 201 }) : undefined,
    (u, i) => u.includes('rest/v1/docs') && i.method === 'POST' ? new Response(null, { status: 201 }) : undefined
  ]);
}
const apost = (body) => fakeReq({ method: 'POST', headers: { ...origin, authorization: 'Bearer tok' }, body });
test('admin photo reports: only the owner can see or decide (everybody else gets a 404)', async () => {
  adminBackend({ isAdmin: false }); let res = fakeRes(); await admin(fakeReq({ method: 'GET', headers: { authorization: 'Bearer tok' } }), res); assert.equal(res.statusCode, 404);
  res = fakeRes(); await admin(apost({ id: 5, action: 'ban', note: 'hello there' }), res); assert.equal(res.statusCode, 404);
});
test('admin photo reports: the list shows who, what and how often', async () => {
  adminBackend(); const res = fakeRes(); await admin(fakeReq({ method: 'GET', headers: { authorization: 'Bearer tok' } }), res);
  assert.equal(res.statusCode, 200); assert.equal(res.body.reports[0].email, 'bad@x.com'); assert.equal(res.body.reports[0].verdict, 'inappropriate'); assert.equal(res.body.reports[0].flags.day, 1);
});
test('admin photo reports: dismiss, warn (push to the person) and ban (a normal ban document)', async () => {
  let calls = adminBackend(); let res = fakeRes(); await admin(apost({ id: 5, action: 'dismiss' }), res); assert.equal(res.statusCode, 200);
  assert.equal(JSON.parse(calls.find((c) => c.init.method === 'PATCH').init.body).status, 'dismissed');
  calls = adminBackend(); res = fakeRes(); await admin(apost({ id: 5, action: 'warn' }), res); assert.equal(res.statusCode, 200);
  const o = JSON.parse(calls.find((c) => c.url.includes('push_outbox')).init.body); assert.equal(o.user_id, TARGET); assert.match(o.body, /only send photos of food/);
  calls = adminBackend(); res = fakeRes(); await admin(apost({ id: 5, action: 'ban', days: 7, note: 'Sent inappropriate photos.' }), res); assert.equal(res.statusCode, 200);
  const w = calls.find((c) => c.url.includes('rest/v1/docs')); const d = JSON.parse(w.init.body);
  assert.equal(d.coll, 'bans'); assert.equal(d.id, TARGET); assert.equal(d.data.uid, TARGET); assert.equal(d.data.scope, 'account'); assert.equal(d.data.by, ADMIN); assert.ok(d.data.until > Date.now()); assert.deepEqual(d.data.emails, ['bad@x.com']);
  assert.match(w.init.headers.Prefer, /merge-duplicates/);
  assert.match(calls.filter((c) => c.init.method === 'PATCH').pop().url, new RegExp('user_id=eq.' + TARGET));
});
test('admin photo reports: bad input, own account, handled reports and permanent bans', async () => {
  adminBackend(); let res = fakeRes(); await admin(apost({ id: 5, action: 'nuke' }), res); assert.equal(res.statusCode, 400);
  res = fakeRes(); await admin(apost({ id: 5, action: 'ban', note: 'no' }), res); assert.equal(res.statusCode, 400);
  res = fakeRes(); await admin(apost({ id: 5, action: 'ban', days: 9999, note: 'long enough' }), res); assert.equal(res.statusCode, 400);
  adminBackend({ reports: [rep({ user_id: ADMIN })] }); res = fakeRes(); await admin(apost({ id: 5, action: 'ban', note: 'long enough' }), res); assert.equal(res.statusCode, 400);
  adminBackend({ reports: [rep({ status: 'dismissed' })] }); res = fakeRes(); await admin(apost({ id: 5, action: 'dismiss' }), res); assert.equal(res.statusCode, 409);
  const calls = adminBackend(); res = fakeRes(); await admin(apost({ id: 5, action: 'ban', note: 'Permanent ban reason.' }), res); assert.equal(res.statusCode, 200);
  assert.equal(JSON.parse(calls.find((c) => c.url.includes('rest/v1/docs')).init.body).data.until, null);
});

test('photo: a request larger than 10 MB is refused before any work is done', async () => {
  const calls = backend({ answer: gem(FOOD) });
  const req = post({ image: JPEG }); req.headers['content-length'] = String(10 * 1024 * 1024 + 1);
  const res = fakeRes(); await photo(req, res);
  assert.equal(res.statusCode, 413);
  assert.equal(calls.length, 0);                                         // no auth lookup, no database, no Google call
});
