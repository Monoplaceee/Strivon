// Browser test: serves public/ with the exact headers from vercel.json (incl. the strict CSP) and checks pages.
// Run:  npm i -D playwright && npx playwright install chromium && node tests/e2e/pages.e2e.mjs
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { chromium } from 'playwright';

const root = new URL('../../public', import.meta.url).pathname;
const vj = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url)));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const rules = vj.headers.map(h => ({ re: new RegExp('^' + h.source.replace(/\(\.\*\)/g, '.*').replace(/\\\\/g, '\\') + '$'), headers: h.headers }));
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  let f = join(root, p), status = 200;
  if (!existsSync(f) || !statSync(f).isFile()) { f = join(root, '404.html'); status = 404; }
  const h = { 'content-type': (types[extname(f)] || 'text/plain') + '; charset=utf-8' };
  for (const r of rules) if (r.re.test(p)) for (const x of r.headers) h[x.key.toLowerCase()] = x.value;
  res.writeHead(status, h); res.end(readFileSync(f));
});
await new Promise(r => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;
let pass = 0, fail = 0; const ok = (n, c, extra = '') => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : extra); };

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined });
import { readFileSync as __rf } from 'node:fs';
const SB = /supabaseUrl:\s*'([^']+)'/.exec(__rf(new URL('../../public/js/config.js', import.meta.url), 'utf8'))[1];
async function newPage(w = 390, session) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 800 } }); const page = await ctx.newPage();
  const log = { csp: [], err: [], reqs: [], console: [] };
  page.on('console', m => { const t = m.text(); log.console.push(t); if (/Content Security Policy|Refused to/.test(t)) log.csp.push(t); });
  page.on('pageerror', e => log.err.push(e.message));
  await page.route('**/*', route => {
    const u = route.request().url(), m = route.request().method(); log.reqs.push({ u, m, b: route.request().postData() });
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    const reply = (status, body, type = 'application/json') => route.fulfill({ status, headers: { ...cors, 'content-type': type }, body });
    if (u.startsWith(SB) && m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
        if (u.startsWith(SB + '/auth/v1/signup')) return reply(200, '{}');
    if (u.startsWith(SB + '/auth/v1/token') && ctx.__tokenOk) return reply(200, JSON.stringify({ access_token: 'a.b.c', refresh_token: 'r2', expires_in: 3600, user: { id: 'u1', email: 'a@b.co' } }));
    if (u.startsWith(SB + '/auth/v1/token')) return reply(400, '{"error_description":"Invalid login credentials"}');
    if (u.startsWith(SB + '/rest/v1/email_preferences')) return reply(m === 'GET' ? 200 : 204, m === 'GET' ? '[{"marketing_email":false}]' : '');
    if (u.startsWith(SB + '/rest/v1/consents')) return reply(201, '');
    if (u.startsWith(SB + '/rest/v1/rpc/is_admin')) return reply(200, 'false');
    if (u.startsWith(SB)) return reply(200, '{}');
    if (u.includes('/api/auth/resume') && ctx.__serverResume) return reply(200, JSON.stringify({ access_token: 'a.b.c', refresh_token: 'srv-refresh', expires_in: 3600, user: { id: 'u1' }, persistent: true }));
    if (u.includes('/api/')) return reply(200, '{"ok":true}');
    return route.continue();
  });
  if (session) await page.addInitScript(s => { if (window.name !== 'seeded') { localStorage.setItem('fa_session', s); window.name = 'seeded'; } }, JSON.stringify(session));
  return { page, log, ctx };
}
const future = Math.floor(Date.now() / 1000) + 3000;
const sess = { access_token: 'a.b.c', refresh_token: 'r', expires_at: future, user: { id: 'u1', email: 'me@x.com' } };

// ---------- every public page: CSP clean, structure, no overflow ----------
// stay signed in: a saved login is renewed on the sign-in page; "keep me signed in" off keeps it only for this tab
{ const { page, ctx } = await newPage(); ctx.__tokenOk = true;
  await page.addInitScript(() => { try { if (!localStorage.getItem('fa_session')) localStorage.setItem('fa_session', JSON.stringify({ access_token: 'old', refresh_token: 'r1', expires_at: 1, user: { id: 'u1' } })); } catch (e) {} });
  await page.goto(base + '/login.html?next=/account.html'); await page.waitForTimeout(800);
  ok('login page: a saved login is renewed and you are sent on', !/login\.html/.test(page.url()) || (await page.evaluate(() => JSON.parse(localStorage.getItem('fa_session')).refresh_token)) === 'r2', page.url());
  await ctx.close(); }
{ const { page, ctx } = await newPage(); ctx.__tokenOk = false;
  await page.addInitScript(() => { try { localStorage.setItem('fa_session', JSON.stringify({ access_token: 'old', refresh_token: 'dead', expires_at: 1, user: { id: 'u1' } })); } catch (e) {} });
  await page.goto(base + '/login.html'); await page.waitForTimeout(800);
  ok('login page: an expired saved login falls back to the form (no loop)', await page.locator('#f').isVisible());
  await ctx.close(); }
{ const { page, ctx } = await newPage(); ctx.__tokenOk = true; await page.goto(base + '/login.html');
  await page.fill('#email', 'a@b.co'); await page.fill('#pw', 'right-pass-123'); await page.uncheck('#keep'); await page.click('#go'); await page.waitForTimeout(800);
  ok('keep-me-signed-in off: session lives in this tab only', await page.evaluate(() => { try { return !localStorage.getItem('fa_session') && !!sessionStorage.getItem('fa_session'); } catch (e) { return false; } }));
  await ctx.close(); }
{ const { page, ctx } = await newPage(); ctx.__tokenOk = true; await page.goto(base + '/login.html');
  await page.fill('#email', 'a@b.co'); await page.fill('#pw', 'right-pass-123'); await page.click('#go'); await page.waitForTimeout(800);
  ok('keep-me-signed-in on (default): session is saved on the device', await page.evaluate(() => { try { return !!localStorage.getItem('fa_session'); } catch (e) { return false; } }));
  await ctx.close(); }
// Safari cleared the page's storage, but the server still has the renewal cookie: the login comes back
{ const { page, ctx } = await newPage(); ctx.__serverResume = true;
  await page.goto(base + '/login.html?next=/account.html'); await page.waitForTimeout(900);
  ok('login page: storage wiped, the renewal cookie brings the login back', await page.evaluate(() => { try { var s = JSON.parse(localStorage.getItem('fa_session')); return !!s && s.refresh_token === 'srv-refresh'; } catch (e) { return false; } }));
  await ctx.close(); }
{ const { page, ctx } = await newPage(); await page.goto(base + '/login.html'); await page.waitForTimeout(600);
  ok('login page: no saved login anywhere shows the normal form', await page.locator('#f').isVisible());
  await ctx.close(); }
// login lock-out after 5 wrong passwords (client courtesy on top of the server limits)
{ const { page, ctx } = await newPage(); await page.goto(base + '/login.html');
  for (let i = 0; i < 5; i++) { await page.fill('#email', 'a@b.co'); await page.fill('#pw', 'wrong-pass-' + i); await page.click('#go'); await page.waitForTimeout(250); }
  await page.fill('#email', 'a@b.co'); await page.fill('#pw', 'another'); await page.click('#go'); await page.waitForTimeout(200);
  ok('login: locked for a minute after 5 wrong passwords', /wait|try again in/i.test(await page.locator('#msg').innerText()));
  await ctx.close(); }
const pages = ['/', '/login.html', '/signup.html', '/forgot.html', '/reset.html', '/404.html', '/legal/privacy-policy.html', '/legal/terms-of-service.html', '/legal/refund-policy.html', '/legal/cookie-policy.html'];
for (const p of pages) for (const w of [390, 320]) {
  const { page, log, ctx } = await newPage(w);
  await page.goto(base + p); await page.waitForTimeout(250);
  const s = await page.evaluate(() => ({
    lang: !!document.documentElement.lang, h1: document.querySelectorAll('h1').length, main: document.querySelectorAll('main').length,
    imgNoAlt: [...document.images].filter(i => !i.hasAttribute('alt')).length,
    unlabeled: [...document.querySelectorAll('input:not([type=hidden]),select,textarea')].filter(i => !(i.labels && i.labels.length) && !i.getAttribute('aria-label')).map(i => i.id),
    overflow: document.documentElement.scrollWidth > innerWidth + 1, title: document.title.length > 3,
    inlineStyle: 0, inlineScript: [...document.scripts].filter(x => !x.src && x.type !== 'application/ld+json').length
  }));
  const raw = await (await fetch(base + p)).text(); s.inlineStyle = (raw.match(/\sstyle=|<style/g) || []).length;   // markup must carry no inline styles (CSP); JS may use the CSSOM
  const tag = `${p}@${w}`;
  ok(`${tag} no CSP violations/errors`, !log.csp.length && !log.err.length, JSON.stringify([log.csp, log.err]));
  ok(`${tag} lang,h1,main,title`, s.lang && s.h1 === 1 && s.main === 1 && s.title, JSON.stringify(s));
  ok(`${tag} images have alt, inputs labelled`, s.imgNoAlt === 0 && s.unlabeled.length === 0, JSON.stringify(s.unlabeled));
  ok(`${tag} no inline styles/scripts, no overflow`, s.inlineStyle === 0 && s.inlineScript === 0 && !s.overflow, JSON.stringify(s));
  await ctx.close();
}

// ---------- security headers actually sent ----------
{ const r = await fetch(base + '/login.html'); const h = r.headers;
  ok('CSP header present, no unsafe-inline/eval', /script-src 'self'/.test(h.get('content-security-policy')) && !/unsafe-(inline|eval)/.test(h.get('content-security-policy')));
  ok('HSTS, nosniff, frame deny, referrer, permissions', !!h.get('strict-transport-security') && h.get('x-content-type-options') === 'nosniff' && h.get('x-frame-options') === 'DENY' && !!h.get('referrer-policy') && !!h.get('permissions-policy'));
  const r4 = await fetch(base + '/nope'); ok('unknown URL = real 404 status with 404 page', r4.status === 404 && /404/.test(await r4.text())); }

// ---------- skip link + keyboard order ----------
{ const { page, ctx } = await newPage(); await page.goto(base + '/login.html'); await page.keyboard.press('Tab');
  ok('first Tab stop is the skip link', await page.evaluate(() => document.activeElement.className === 'skip'));
  await page.keyboard.press('Enter'); ok('skip link moves to main', await page.evaluate(() => location.hash === '#main'));
  const seq = []; for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); seq.push(await page.evaluate(() => document.activeElement.id || document.activeElement.tagName + ':' + (document.activeElement.textContent || '').trim().slice(0, 12))); }
  ok('email -> password -> sign in reachable by keyboard', seq.includes('email') && seq.includes('pw') && seq.includes('go'), seq.join(','));
  await page.focus('#email'); const ring = await page.evaluate(() => { const c = getComputedStyle(document.activeElement); return parseFloat(c.outlineWidth) >= 2 && c.outlineStyle !== 'none'; });
  ok('focus ring visible on inputs', ring); await ctx.close(); }

// ---------- cookie banner ----------
{ const { page, ctx } = await newPage(); await page.goto(base + '/'); await page.waitForSelector('.cc');
  const b = await page.$$eval('.cc .btn', els => els.map(e => { const r = e.getBoundingClientRect(); return [e.textContent, Math.round(r.height), getComputedStyle(e).backgroundColor, getComputedStyle(e).fontWeight]; }));
  ok('Reject / Choose / Accept present, same size and style', b.map(x => x[0]).join() === 'Reject all,Choose,Accept all' && new Set(b.map(x => x[1])).size === 1 && new Set(b.map(x => x[2])).size === 1 && new Set(b.map(x => x[3])).size === 1, JSON.stringify(b));
  ok('no analytics before choice', await page.evaluate(() => !window.Consent.has('analytics') && !window.Consent.answered()));
  await page.getByRole('button', { name: 'Reject all' }).click();
  ok('reject stored, banner gone', await page.evaluate(() => window.Consent.answered() && !window.Consent.has('analytics')) && await page.locator('.cc').isHidden());
  await page.reload(); await page.waitForTimeout(200); ok('banner does not nag after a choice', await page.locator('.cc').count() === 0);
  await page.locator('[data-cookie-settings]').focus(); await page.keyboard.press('Enter');
  ok('cookie settings reopen by keyboard (dialog)', await page.locator('dialog.cc-dialog[open]').count() === 1);
  ok('analytics box is unticked by default', await page.locator('#cc-analytics').isChecked() === false);
  await page.locator('#cc-analytics').check(); await page.getByRole('button', { name: 'Save choices' }).click();
  ok('can turn analytics on later', await page.evaluate(() => window.Consent.has('analytics'))); await ctx.close(); }

// ---------- sign-up rules ----------
{ const { page, log, ctx } = await newPage(); await page.goto(base + '/signup.html');
  ok('password fields are masked and use new-password autocomplete', await page.evaluate(() => ['pw', 'pw2'].every(i => { const e = document.getElementById(i); return e.type === 'password' && e.autocomplete === 'new-password'; })));
  ok('terms and marketing boxes start UNCHECKED', !(await page.locator('#terms').isChecked()) && !(await page.locator('#health').isChecked()) && !(await page.locator('#hdata').isChecked()) && !(await page.locator('#mk').isChecked()));
  const age = (y) => `${new Date().getFullYear() - y}-01-01`;
  await page.fill('#email', 'me@x.com'); await page.fill('#dob', age(10)); await page.fill('#pw', 'Str0ng-Passw0rd!'); await page.fill('#pw2', 'Str0ng-Passw0rd!'); await page.check('#terms'); await page.click('#go');
  ok('under-age is refused with a clear message', /at least 15/.test(await page.locator('#msg').innerText()) && !log.reqs.some(r => r.u.includes('/api/auth/session') && /"action":"signup"/.test(r.b || '')));
  await page.fill('#dob', age(30)); await page.fill('#pw', 'short1!'); await page.fill('#pw2', 'short1!'); await page.click('#go');
  ok('weak password refused before any network call', /requirements/.test(await page.locator('#msg').innerText()) && !log.reqs.some(r => r.u.includes('/api/auth/session') && /"action":"signup"/.test(r.b || '')));
  await page.fill('#pw', 'password-Password1!'); await page.fill('#pw2', 'password-Password1!'); await page.click('#go');
  ok('common word refused', !log.reqs.some(r => r.u.includes('/api/auth/session') && /"action":"signup"/.test(r.b || '')));
  await page.fill('#pw', 'Str0ng-Passw0rd!'); await page.fill('#pw2', 'Str0ng-Passw0rd!'); await page.uncheck('#terms'); await page.click('#go');
  ok('unticked terms refused', /must accept the Terms/.test(await page.locator('#msg').innerText()));
  await page.check('#terms'); await page.click('#go');
  ok('unticked health disclaimer refused', /health and fitness disclaimer/.test(await page.locator('#msg').innerText()));
  await page.check('#health'); await page.click('#go');
  ok('unticked health-data consent refused', /explicit consent/.test(await page.locator('#msg').innerText()));
  await page.check('#hdata'); await page.click('#go'); await page.waitForSelector('text=Check your email', { timeout: 4000 }).catch(async () => { console.log('DBG', JSON.stringify(log.console), JSON.stringify(log.err), JSON.stringify(log.reqs.slice(-3)), await page.locator('#msg').innerText()); });
  const body = JSON.parse(log.reqs.find(r => r.u.includes('/api/auth/session') && /"action":"signup"/.test(r.b || '')).b);
  ok('sign-up sends consent flags; marketing false unless ticked', body.data.terms_accepted === 'true' && body.data.policies_accepted === 'true' && body.data.health_ack === 'true' && body.data.health_consent === 'true' && body.data.marketing_opt_in === 'false' && body.data.birth_date);
  ok('password never printed to console or URL', !log.console.join('\n').includes('Str0ng-Passw0rd') && !log.reqs.some(r => r.u.includes('Str0ng')));
  await ctx.close(); }

// ---------- route guards ----------
{ const { page, ctx } = await newPage(); await page.goto(base + '/account.html'); await page.waitForURL(/login\.html\?next=/, { timeout: 5000 }).catch(() => {});
  ok('account page without session -> login', /login\.html\?next=/.test(page.url())); await ctx.close(); }
{ const { page, ctx } = await newPage(); await page.goto(base + '/admin/index.html'); await page.waitForURL(/404\.html/, { timeout: 5000 }).catch(() => {});
  ok('admin page without session -> 404 page', /404\.html/.test(page.url())); await ctx.close(); }
{ const { page, ctx } = await newPage(390, sess); await page.goto(base + '/admin/index.html'); await page.waitForURL(/404\.html/, { timeout: 5000 }).catch(() => {});
  ok('admin page for signed-in NON-admin -> 404 page', /404\.html/.test(page.url())); await ctx.close(); }
{ const { page, ctx } = await newPage(390, { ...sess, access_token: 'forged', expires_at: 1 }); await page.goto(base + '/account.html'); await page.waitForURL(/login\.html/, { timeout: 5000 }).catch(() => {});
  ok('expired session that cannot be refreshed -> login, stored session wiped', /login\.html/.test(page.url()) && await page.evaluate(() => !localStorage.getItem('fa_session'))); await ctx.close(); }

// ---------- account page: preferences, export, deletion ----------
{ const { page, log, ctx } = await newPage(390, sess); await page.goto(base + '/account.html'); await page.waitForSelector('#who');
  ok('account shows email', /me@x\.com/.test(await page.locator('#who').innerText()));
  ok('marketing starts unchecked', !(await page.locator('#mk').isChecked()));
  await page.check('#mk'); await page.waitForTimeout(300);
  ok('ticking marketing PATCHes preference and logs consent', log.reqs.some(r => r.m === 'PATCH' && r.u.includes('email_preferences')) && log.reqs.some(r => r.m === 'POST' && r.u.includes('/consents')));
  ok('delete form hidden until asked', await page.locator('#del').isHidden());
  await page.click('#del-open'); ok('delete form opens, focus moves to password', await page.evaluate(() => document.activeElement.id === 'del-pw'));
  await page.fill('#del-pw', 'Str0ng-Passw0rd!'); await page.fill('#del-ph', 'DELETE MY ACCOUNT'); await page.click('#del button[type=submit]'); await page.waitForURL(/deleted=1/, { timeout: 5000 }).catch(() => {});
  const d = log.reqs.find(r => r.u.includes('/api/account/delete')); ok('delete calls the API with password + phrase, then leaves', !!d && JSON.parse(d.b).confirm === 'DELETE MY ACCOUNT' && /deleted=1/.test(page.url()));
  ok('local data cleared after deletion', await page.evaluate(() => !localStorage.getItem('fa_session')));
  ok('no CSP violations on account', !log.csp.length && !log.err.length, JSON.stringify([log.csp, log.err])); await ctx.close(); }

// first page: guests see Login / Create Account; a signed-in visitor sees Open STRIVON instead
{ const { page, ctx } = await newPage(390); await page.goto(base + '/'); await page.waitForTimeout(300);
  const vis = (sel) => page.locator(sel).evaluateAll(els => els.some(e => e.offsetParent !== null));
  ok('first page: headline, Get started -> sign-up, Sign in -> login, early-access form, no old brand', /build your\s+stronger\s+self/i.test(await page.locator('h1').innerText()) && (await vis('.hero a[href="/signup.html"]')) && (await page.locator('a[href="/login.html"]').count()) > 0 && (await page.locator('#early-access input').count()) === 1 && !/forge/i.test(await page.content()));
  ok('first page: nav links point at real sections', await page.evaluate(() => ['features', 'how', 'about'].every(id => document.getElementById(id))));
  ok('first page: no made-up numbers or reviews', !/100K|\d+\s*(reviews|users|members)/i.test(await page.locator('body').innerText())); await ctx.close(); }
{ const { page, ctx } = await newPage(390); await page.addInitScript(t => localStorage.setItem('fa_session', t), JSON.stringify({ access_token: 'a.b.c', refresh_token: 'r', expires_at: Math.floor(Date.now() / 1000) + 3000, user: { id: 'u1', email: 'me@x.com' } }));
  await page.goto(base + '/'); await page.waitForTimeout(400);
  const vis = (sel) => page.locator(sel).evaluateAll(els => els.some(e => e.offsetParent !== null));
  ok('first page (signed in): shows Open STRIVON instead of Get started', (await vis('.hero a[href="/app/"]')) && !(await vis('.hero a[href="/signup.html"]'))); await ctx.close(); }

console.log(`\n${pass} passed, ${fail} failed`); await browser.close(); server.close(); process.exit(fail ? 1 : 0);
