import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mockFetch, json } from './helpers.js';

// middleware.js imports '@vercel/functions'; give it a tiny stand-in so it can run under plain Node.
const dir = mkdtempSync(join(tmpdir(), 'mw-'));
mkdirSync(join(dir, 'node_modules/@vercel/functions'), { recursive: true });
writeFileSync(join(dir, 'node_modules/@vercel/functions/package.json'), '{"name":"@vercel/functions","type":"module","main":"index.js"}');
writeFileSync(join(dir, 'node_modules/@vercel/functions/index.js'), "export const next = (o) => new Response(null, { headers: { 'x-middleware-next': '1', ...((o && o.headers) || {}) } });\nexport const rewrite = (u, o) => new Response(null, { headers: { 'x-middleware-rewrite': String(u), ...((o && o.headers) || {}) } });");
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
copyFileSync(new URL('../middleware.js', import.meta.url), join(dir, 'middleware.js'));
mkdirSync(join(dir, 'api/_lib'), { recursive: true });
copyFileSync(new URL('../api/_lib/early.js', import.meta.url), join(dir, 'api/_lib/early.js'));
process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_ANON_KEY = 'anon'; process.env.EARLY_ACCESS_CODE = 'Test-Code';
const { eaToken } = await import(pathToFileURL(join(dir, 'api/_lib/early.js')).href);
const EA = 'strivon_ea=' + await eaToken('TEST-CODE');
const mw = await import(pathToFileURL(join(dir, 'middleware.js')).href);
const run = mw.default;

const page404 = (u) => u.endsWith('/404.html') ? new Response('<h1>PAGE 404</h1>', { status: 200 }) : undefined;
// Existing tests run as an early-access visitor; the gate itself is tested at the bottom with rawReq.
const rawReq = (path, cookie) => new Request('https://app.test' + path, { headers: cookie ? { cookie } : {} });
const req = (path, cookie) => rawReq(path, cookie ? cookie + '; ' + EA : EA);
const adminRpc = (val) => (u) => u.includes('/rest/v1/rpc/is_admin') ? json(val) : undefined;
const userOk = (ok) => (u) => u.includes('/auth/v1/user') ? json({ id: 'u' }, ok ? 200 : 401) : undefined;

test('admin: the owner gets through', async () => {
  const calls = mockFetch([adminRpc(true)]);
  const r = await run(req('/admin/', 'fa_at=GOODTOKEN'));
  assert.equal(r.headers.get('x-middleware-next'), '1');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer GOODTOKEN');   // checked with the visitor's own token
});
test('admin: logged-out visitor gets the 404 page, not a redirect or a hint', async () => {
  mockFetch([page404]); const r = await run(req('/admin'));
  assert.equal(r.status, 404); assert.match(await r.text(), /PAGE 404/); assert.equal(r.headers.get('location'), null);
});
test('admin: normal user (is_admin false) gets 404 on page and on API', async () => {
  for (const p of ['/admin', '/admin/index.html', '/admin/panel.js', '/admin/owner-views.js', '/api/admin/overview']) {
    mockFetch([adminRpc(false), page404]); const r = await run(req(p, 'fa_at=USERTOKEN'));
    assert.equal(r.status, 404, p);
  }
});
test('admin: anything other than literal true is rejected', async () => {
  for (const v of ['true', 1, null, { x: 1 }, [true]]) { mockFetch([adminRpc(v), page404]); assert.equal((await run(req('/admin', 'fa_at=T'))).status, 404, JSON.stringify(v)); }
});
test('admin: Supabase error / forged token (401) fails closed', async () => {
  mockFetch([(u) => u.includes('is_admin') ? json({ message: 'JWT invalid' }, 401) : undefined, page404]);
  assert.equal((await run(req('/admin', 'fa_at=FORGED'))).status, 404);
});
test('admin: network failure or timeout fails closed', async () => {
  globalThis.fetch = async (u) => { if (String(u).includes('is_admin')) throw new Error('boom'); return new Response('<h1>PAGE 404</h1>'); };
  assert.equal((await run(req('/admin', 'fa_at=T'))).status, 404);
});
test('admin: query strings, headers and other cookies cannot grant access', async () => {
  mockFetch([adminRpc(false), page404]);
  const r = await run(new Request('https://app.test/admin?admin=true&role=admin', { headers: { cookie: 'role=admin; isAdmin=1', 'x-admin': '1', authorization: 'Bearer owner' } }));
  assert.equal(r.status, 404);
});
test('account: signed-out visitor is redirected to login', async () => {
  mockFetch([userOk(false)]); const r = await run(req('/account.html', 'fa_at=BAD'));
  assert.equal(r.status, 302); assert.match(r.headers.get('location'), /\/login\.html\?next=/);
});
test('account: signed-in user passes', async () => {
  mockFetch([userOk(true)]); const r = await run(req('/account.html', 'fa_at=GOOD'));
  assert.equal(r.headers.get('x-middleware-next'), '1');
});
test('matcher covers every protected path', async () => {
  const m = mw.config.matcher; for (const p of ['/admin', '/admin/:path*', '/api/admin/:path*', '/account.html']) assert.ok(m.includes(p), p);
});

test('app: signed-out visitor is redirected to login with next=/app/', async () => {
  mockFetch([userOk(false)]); const r = await run(req('/app/', 'fa_at=BAD'));
  assert.equal(r.status, 302); assert.match(r.headers.get('location'), /\/login\.html\?next=%2Fapp%2F/);
});
test('app: signed-in user passes, uncached', async () => {
  mockFetch([userOk(true)]); const r = await run(req('/app/', 'fa_at=GOOD'));
  assert.notEqual(r.status, 302);
});
test('app: matcher covers the app entry points', async () => {
  const m = mw.config.matcher; for (const p of ['/app', '/app/', '/app/index.html']) assert.ok(m.includes(p), p);
});

test('early access: no code cookie sends app, sign-in pages and AI routes away', async () => {
  mockFetch([]);
  for (const p of ['/app/', '/app/js/app.js', '/login.html', '/signup.html', '/forgot.html', '/reset.html', '/account.html']) {
    const r = await run(rawReq(p));
    assert.equal(r.status, 302, p);
    assert.match(r.headers.get('location'), /\/\?access=1#early-access$/);
  }
  assert.equal((await run(rawReq('/api/ai'))).status, 403);
  assert.equal((await run(rawReq('/api/food-photo'))).status, 403);
});
test('early access: a forged cookie does not open the app', async () => {
  mockFetch([]);
  assert.equal((await run(rawReq('/login.html', 'strivon_ea=deadbeef'))).status, 302);
});
test('early access: the right cookie opens the sign-in page; email logo stays public', async () => {
  mockFetch([]);
  assert.equal((await run(rawReq('/login.html', EA))).headers.get('x-middleware-next'), '1');
  assert.equal((await run(rawReq('/app/icons/logo-email.png'))).headers.get('x-middleware-next'), '1');
});
test('early access: the code endpoint sets the cookie only for the right code', async () => {
  mockFetch([]);
  const post = (code, origin = 'https://app.test') => run(new Request('https://app.test/api/early-access', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify({ code }) }));
  const bad = await post('nope');
  assert.equal(bad.status, 403); assert.equal(bad.headers.get('set-cookie'), null);
  const good = await post(' test-code ');
  assert.equal(good.status, 200); assert.ok(good.headers.get('set-cookie').startsWith(EA + ';'));
  assert.match(good.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Lax/);
  assert.equal((await post('test-code', 'https://evil.test')).status, 403);
});

test('old FORGE AI host: every page and API shows the ended page / 410, new hosts are untouched', async () => {
  const old = (p) => new Request('https://forgeai.us.mw' + p);
  const page = await run(old('/app/'));
  assert.ok(page && page.headers.get('x-middleware-rewrite') && page.headers.get('x-middleware-rewrite').endsWith('/ended.html'));
  assert.ok((await run(old('/'))).headers.get('x-middleware-rewrite').endsWith('/ended.html'));
  assert.equal((await run(old('/api/ai'))).status, 410);
  assert.equal((await run(old('/css/app.css'))).headers.get('x-middleware-rewrite'), null);   // assets for the ended page pass through
  assert.equal((await run(rawReq('/'))).headers.get('x-middleware-rewrite'), null);           // other hosts: normal
});
