import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const cfg = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
const find = (src) => cfg.headers.find((h) => h.source === src);
const val = (h, k) => (h.headers.find((x) => x.key === k) || {}).value || '';

test('every page gets a strict CSP, HSTS, no-sniff, no framing', () => {
  const h = cfg.headers[0], csp = val(h, 'Content-Security-Policy');
  assert.match(csp, /default-src 'self'/); assert.match(csp, /script-src 'self'(;|$)/); assert.match(csp, /object-src 'none'/); assert.match(csp, /frame-ancestors 'none'/); assert.match(csp, /base-uri 'self'/);
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval|\*\s*;|\sdata:[^;]*script/);
  assert.match(val(h, 'Strict-Transport-Security'), /max-age=63072000/); assert.equal(val(h, 'X-Content-Type-Options'), 'nosniff'); assert.equal(val(h, 'X-Frame-Options'), 'DENY');
});
test('API answers are never cached or indexed', () => {
  const h = find('/api/(.*)'); assert.equal(val(h, 'Cache-Control'), 'no-store'); assert.match(val(h, 'X-Robots-Tag'), /noindex/);
});
test('sign-in and account pages are never stored by caches', () => {
  assert.match(val(find('/(account|login|signup|forgot|reset)\\.html'), 'Cache-Control'), /no-store/);
});
test('security.txt exists, names a contact and has not expired', () => {
  const t = readFileSync(new URL('../public/.well-known/security.txt', import.meta.url), 'utf8');
  assert.match(t, /^Contact: mailto:\S+@\S+/m);
  const exp = Date.parse((t.match(/^Expires: (.+)$/m) || [])[1]); assert.ok(exp > Date.now(), 'security.txt has expired: renew the Expires line');
});
test('no secrets are committed in the public site or the API', () => {
  const bad = /(sk_live_|sk_test_|service_role[^\n]{0,40}eyJ|AIza[0-9A-Za-z_-]{30}|-----BEGIN [A-Z ]*PRIVATE KEY|creem_[a-z0-9]{20,})/;
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (e.name === 'models' || e.name === 'vendor' ? [] : walk(d + '/' + e.name)) : [d + '/' + e.name]);
  for (const f of [...walk(new URL('../api', import.meta.url).pathname), ...walk(new URL('../public', import.meta.url).pathname)].filter((f) => /\.(js|html|json|txt|css)$/.test(f))) assert.doesNotMatch(readFileSync(f, 'utf8'), bad, f);
});
test('billing mutations never read the login cookie', () => {
  const src = readFileSync(new URL('../api/_lib/billing.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /\bbearer\(/);
});
