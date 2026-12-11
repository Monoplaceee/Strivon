import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeReq, fakeRes, mockFetch, json } from './helpers.js';
Object.assign(process.env, { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'svc', AUDIT_PEPPER: 'p', SITE_URL: 'https://app.test' });
delete process.env.UPSTASH_REDIS_REST_URL;
process.env.GEMINI_API_KEY = 'test-key-not-real';
const ai = (await import('../api/ai.js')).default;
const origin = { origin: 'https://app.test' };
const post = (body, headers = {}) => fakeReq({ method: 'POST', headers: { ...origin, authorization: 'Bearer tok', ...headers }, body });
const gem = (text) => json({ candidates: [{ content: { parts: [{ text }] } }] });
function backend(extra = []) {
  return mockFetch([(u) => u.includes('/auth/v1/user') ? json({ id: 'u-' + Math.random() }) : undefined, ...extra]);
}
const gcalls = (calls) => calls.filter((c) => c.url.includes('generativelanguage'));
function streamRes() { const r = fakeRes(); r.chunks = []; r.write = (c) => { r.chunks.push(c); return true; }; r.end = () => { r.ended = true; }; return r; }

test('ai: rejects cross-site requests and wrong methods', async () => {
  const calls = backend(); let res = fakeRes();
  await ai(fakeReq({ method: 'POST', headers: { origin: 'https://evil.test', authorization: 'Bearer tok' }, body: { input: 'hi' } }), res);
  assert.equal(res.statusCode, 403); res = fakeRes();
  await ai(fakeReq({ method: 'GET' }), res); assert.equal(res.statusCode, 405);
  assert.equal(gcalls(calls).length, 0);
});
test('ai: needs a signed-in user and never calls Google without one', async () => {
  const calls = mockFetch([(u) => u.includes('/auth/v1/user') ? json({}, 401) : undefined]); const res = fakeRes();
  await ai(post({ input: 'hi' }), res); assert.equal(res.statusCode, 401); assert.equal(gcalls(calls).length, 0);
});
test('ai: 503 when the key is not configured', async () => {
  const k = process.env.GEMINI_API_KEY; delete process.env.GEMINI_API_KEY; backend(); const res = fakeRes();
  await ai(post({ input: 'hi' }), res); process.env.GEMINI_API_KEY = k; assert.equal(res.statusCode, 503);
});
test('ai: plain text call sends the key in a header (never the URL) and returns text', async () => {
  const calls = backend([(u) => u.includes('generateContent') ? gem('Hello athlete') : undefined]); const res = fakeRes();
  await ai(post({ messages: [{ role: 'user', content: 'plan my day' }] }), res);
  assert.equal(res.statusCode, 200); assert.equal(res.body.text, 'Hello athlete');
  const g = gcalls(calls)[0];
  assert.equal(g.init.headers['x-goog-api-key'], 'test-key-not-real');
  assert.ok(!g.url.includes('test-key-not-real') && !g.url.includes('key='));
  const sent = JSON.parse(g.init.body);
  assert.equal(sent.contents[0].role, 'user'); assert.ok(sent.systemInstruction);
  assert.equal(sent.generationConfig.responseMimeType, undefined);
});
test('ai: json mode asks Google for application/json; assistant role becomes model', async () => {
  const calls = backend([(u) => u.includes('generateContent') ? gem('{"ok":true}') : undefined]); const res = fakeRes();
  await ai(post({ json: true, messages: [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }, { role: 'user', content: 'c' }] }), res);
  const sent = JSON.parse(gcalls(calls)[0].init.body);
  assert.equal(sent.generationConfig.responseMimeType, 'application/json');
  assert.deepEqual(sent.contents.map((c) => c.role), ['user', 'model', 'user']);
  assert.equal(res.body.text, '{"ok":true}');
});
test('ai: validates input (empty, too big, bad role, ends on assistant)', async () => {
  backend();
  { const res = fakeRes(); await ai(post({ json: true, input: 'x'.repeat(60000) }), res); assert.notEqual(res.statusCode, 400, 'a 60k-character workout prompt must be accepted'); }
  for (const b of [{}, { input: '' }, { input: 'x'.repeat(120001) }, { messages: [{ role: 'system', content: 'x' }] }, { messages: [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }] }, { messages: Array(41).fill({ role: 'user', content: 'a' }) }]) {
    const res = fakeRes(); await ai(post(b), res); assert.equal(res.statusCode, 400, JSON.stringify(b).slice(0, 40));
  }
});
test('ai: retired model (404) falls back to the next model', async () => {
  let n = 0;
  const calls = backend([(u) => u.includes('generateContent') ? (n++ === 0 ? new Response('{}', { status: 404 }) : gem('fallback ok')) : undefined]); const res = fakeRes();
  await ai(post({ input: 'hi' }), res);
  assert.equal(res.body.text, 'fallback ok'); const g = gcalls(calls); assert.equal(g.length, 2); assert.notEqual(g[0].url, g[1].url);
});
test('ai: upstream failure returns a generic error with no upstream details', async () => {
  backend([(u) => u.includes('generateContent') ? new Response('SECRET upstream detail', { status: 500 }) : undefined]); const res = fakeRes();
  await ai(post({ input: 'hi' }), res); assert.equal(res.statusCode, 502); assert.ok(!JSON.stringify(res.body).includes('SECRET'));
});
test('ai: streaming relays text deltas as NDJSON', async () => {
  const sse = 'data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Hel' }] } }] }) + '\r\n\r\ndata: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text: 'lo' }] } }] }) + '\r\n\r\n';
  backend([(u) => u.includes('streamGenerateContent') ? new Response(sse, { headers: { 'content-type': 'text/event-stream' } }) : undefined]); const res = streamRes();
  await ai(post({ input: 'hi', stream: true }), res);
  const lines = res.chunks.map((c) => JSON.parse(c)); assert.deepEqual(lines.map((l) => l.d).filter(Boolean), ['Hel', 'lo']);
  assert.equal(lines[lines.length - 1].done, true); assert.ok(res.ended); assert.match(res.headers['content-type'], /ndjson/);
});
test('ai: per-user limit stops a flood (and never reaches Google after the limit)', async () => {
  const user = { id: 'flood-user' };
  const calls = mockFetch([(u) => u.includes('/auth/v1/user') ? json(user) : undefined, (u) => u.includes('generateContent') ? gem('x') : undefined]);
  let last = 0; for (let i = 0; i < 70; i++) { const res = fakeRes(); await ai(post({ input: 'hi' }), res); last = res.statusCode; }
  assert.equal(last, 429); assert.ok(gcalls(calls).length <= 60);
});
test('ai: when the database rate counter says no, the request is refused before Google is called', async () => {
  globalThis.__rlAllow = false;
  try {
    const calls = mockFetch([(u) => u.includes('/auth/v1/user') ? json({ id: 'u-deny' }) : undefined, (u) => u.includes('generateContent') ? gem('x') : undefined]);
    const res = fakeRes(); await ai(post({ input: 'hi' }), res);
    assert.equal(res.statusCode, 429); assert.equal(gcalls(calls).length, 0);
  } finally { globalThis.__rlAllow = true; }
});
