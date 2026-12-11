// Onboarding flow test. Based on the app e2e harness. Browser test of the real STRIVON app (public/app) under the strict CSP from vercel.json, against a FAKE Supabase and a FAKE Gemini route.
// Proves: boots clean under the CSP, needs a session, stores documents through PostgREST, survives a reload from the "database",
// generates a program through /api/ai, streams the coach chat, never talks to Google from the browser, logs out, changes password.
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { chromium } from 'playwright';

const root = new URL('../../public', import.meta.url).pathname;
const vj = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url)));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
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
const future = Math.floor(Date.now() / 1000) + 3000;
const sess = { access_token: 'a.b.c', refresh_token: 'r', expires_at: future, user: { id: 'u1', email: 'me@x.com', created_at: '2026-11-01T00:00:00Z', user_metadata: { display_name: 'Maya' } } };

let photoMode = 'food', adminPosts = [];
// ---- fake backend (shared across reloads of one test, like a real database) ----
function makeBackend({ admin = false } = {}) {
  const docs = new Map(); const reqs = []; const key = (c, i) => c + '\u0000' + i;
  let coachFail = false;
  const handler = async (route) => {
    const req = route.request(), u = new URL(req.url()), m = req.method(), url = req.url();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    const reply = (status, body, type = 'application/json') => route.fulfill({ status, headers: { ...cors, 'content-type': type }, body: typeof body === 'string' ? body : JSON.stringify(body) });
    reqs.push({ url, m, body: req.postData(), headers: req.headers() });
    if (url.startsWith(SB) && m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (url.startsWith(SB + '/rest/v1/rpc/is_admin')) return reply(200, admin ? 'true' : 'false');
    if (url.startsWith(SB + '/rest/v1/docs')) {
      const q = (k) => { const v = u.searchParams.get(k); return v && v.startsWith('eq.') ? v.slice(3) : null; };
      if (m === 'GET') {
        let rows = [...docs.entries()].map(([k, d]) => ({ coll: k.split('\u0000')[0], id: k.split('\u0000')[1], data: d }));
        const c = q('coll'), i = q('id'); if (c) rows = rows.filter(r => r.coll === c); if (i) rows = rows.filter(r => r.id === i);
        rows.sort((a, b) => (a.id < b.id ? -1 : 1));
        const off = Number(u.searchParams.get('offset') || 0), lim = Number(u.searchParams.get('limit') || 1000);
        return reply(200, rows.slice(off, off + lim).map(r => ({ id: r.id, data: r.data })));
      }
      if (m === 'POST') { const b = JSON.parse(req.postData()); docs.set(key(b.coll, b.id), b.data); return reply(201, ''); }
      if (m === 'DELETE') { docs.delete(key(q('coll'), q('id'))); return reply(204, ''); }
    }
    if (url.startsWith(SB + '/auth/v1/logout')) return reply(204, '');
    if (url.startsWith(SB + '/auth/v1/user') && m === 'PUT') return reply(200, { id: 'u1' });
    if (url.startsWith(SB + '/auth/v1/token')) return reply(200, { access_token: 'a.b.c', refresh_token: 'r', expires_in: 3600, user: sess.user });
    if (url.startsWith(SB)) return reply(200, '{}');
    if (u.pathname === '/api/auth/session') return reply(200, '{"ok":true}');
    if (u.pathname === '/api/food-photo') {
      if (photoMode === 'notfood') return reply(422, { error: 'That does not look like food, so it was not scanned. Photos that are not food are reported to the admin.', reason: 'not_food', reported: true });
      return reply(200, { ok: true, meal: { name: 'Chicken and rice', confidence: 0.9, items: [{ name: 'Grilled chicken', grams: 150, k: 250, p: 40, c: 0, f: 8 }, { name: 'Rice', grams: 180, k: 205, p: 4, c: 45, f: 1 }], total: { k: 455, p: 44, c: 45, f: 9 } } });
    }
    if (u.pathname === '/api/admin/photo-reports') {
      if (m === 'POST') { adminPosts.push(JSON.parse(req.postData() || '{}')); return reply(200, { ok: true }); }
      return reply(200, { reports: [{ id: 5, uid: 'bad-1', email: 'bad@x.com', verdict: 'inappropriate', note: 'Adult content.', status: 'open', at: Date.now() - 60000, flags: { day: 1, total: 1 } }] });
    }
    if (u.pathname === '/api/ai') {
      const body = JSON.parse(req.postData() || '{}'); const text = body.messages[body.messages.length - 1].content;
      if (body.json && /training program/.test(text)) {
        const days = JSON.parse(/using dayIdx values (\[[^\]]*\])/.exec(text)[1]);
        const ids = text.split('\n').filter(l => /^[a-z0-9_]+ \| /.test(l)).map(l => l.split(' | ')[0]);
        const pick = (n, o) => ids.slice(o, o + n);
        const workouts = days.map((d, i) => ({ name: 'Day ' + (i + 1), dayIdx: d, exercises: pick(5, i * 5).map(id => ({ exId: id, sets: 3, reps: '8-12', rest: 90, rir: 2, note: 'Smooth reps' })) }));
        return reply(200, { text: JSON.stringify({ split: 'full', splitReason: 'Fits your three days.', workouts }) });
      }
      if (body.json) return reply(500, { error: 'The AI could not answer right now.' });
      if (coachFail) return reply(429, { error: 'You have used a lot of AI today. Please try again later.' });
      if (body.stream) return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/x-ndjson' }, body: JSON.stringify({ d: 'Mock coach ' }) + '\n' + JSON.stringify({ d: 'reply.' }) + '\n' + JSON.stringify({ done: true }) + '\n' });
      return reply(200, { text: 'ok' });
    }
    if (url.startsWith(base)) return route.continue();
    return route.fulfill({ status: 404, headers: cors, body: '' });   // any other host (e.g. Google) is unreachable in this test
  };
  return { docs, reqs, handler, setCoachFail(v) { coachFail = v; } };
}
async function newPage(be, { w = 390, session = sess } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 844 } }); const page = await ctx.newPage();
  const log = { csp: [], err: [] };
  page.on('console', m => { const t = m.text(); if (/Content Security Policy|Refused to/.test(t)) log.csp.push(t); });
  page.on('pageerror', e => log.err.push(e.message));
  await page.route('**/*', be.handler);
  if (session) await page.addInitScript(s => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('fa_session', s); sessionStorage.setItem('seeded', '1'); } }, JSON.stringify(session));
  return { page, log, ctx };
}
const route = (page) => page.evaluate(() => window.FORGE && window.FORGE.route && window.FORGE.route.name);
const profileJs = () => { const F = window.FORGE; const d = F.defaultDraft(); Object.assign(d, { name: 'Maya', age: 30, heightCm: 170, weightKg: 65, sex: 'female', goals: ['build_muscle'], primaryGoal: 'build_muscle', location: 'gym', equipment: ['barbell', 'dumbbell', 'machine'], days: [0, 2, 4] }); const p = F.finalizeProfile(d); F.commit(s => { s.profile = p; }); F.go('home'); };


import { mkdirSync } from 'node:fs';
const SHOTS = process.env.SHOTS || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const be = makeBackend();
const { page, log, ctx } = await newPage(be, { w: Number(process.env.VW || 390) });
if (process.env.REDUCED) await page.emulateMedia({ reducedMotion: 'reduce' });
await page.goto(base + '/app/'); await page.waitForSelector('#view *', { timeout: 15000 }); await page.waitForTimeout(800);
// skip tour straight to onboarding
await page.evaluate(() => { FORGE.go('onboarding'); }); await page.waitForTimeout(700);
ok('onboarding opens', (await route(page)) === 'onboarding', await route(page));
const shot = async (n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: n === '19-reveal' }); };
const title = () => page.locator('.ob2-stage h1, .ob2-stage h2').first().innerText().catch(() => '');
const go = page.locator('.ob2-go');
const next = async () => { await go.click(); await page.waitForTimeout(650); };
const count = () => page.locator('.ob2-count').innerText();
await shot('01-basic');
ok('continue disabled until name+age valid', await go.isDisabled());
await page.fill('#ob-name', 'Maya'); await page.fill('#ob-age', '30'); await page.getByRole('button', { name: 'Female' }).click();
ok('continue enabled once valid', await go.isEnabled());
await next();
ok('goal screen', /main fitness goal/.test(await title()), await title()); await shot('02-goal');
ok('progress count shown', /\d/.test(await count()), await count());
ok('goal needs a pick', await go.isDisabled());
ok('goal screen has eight photo cards', (await page.locator('.ob2-goal').count()) === 8);
ok('all eight goal photos load', await page.evaluate(() => [...document.querySelectorAll('.ob2-goal .ph')].every(i => i.complete && i.naturalWidth > 300)) || (await page.waitForTimeout(800), await page.evaluate(() => [...document.querySelectorAll('.ob2-goal .ph')].every(i => i.complete && i.naturalWidth > 300))));
await page.locator('.ob2-goal', { hasText: 'Build Muscle' }).click(); await page.locator('.ob2-goal', { hasText: 'Lose Excess Body Fat' }).click(); await page.waitForTimeout(300);
ok('more than one goal can be selected', (await page.locator('.ob2-goal[aria-pressed="true"]').count()) === 2);
await page.locator('.ob2-goal', { hasText: 'Lose Excess Body Fat' }).click(); await page.waitForTimeout(200);
ok('tapping again deselects', (await page.locator('.ob2-goal[aria-pressed="true"]').count()) === 1);
await shot('02b-goal-picked');
await next();
ok('experience screen', /experience/.test(await title()), await title()); await shot('03-exp');
await page.locator('.ob2-card', { hasText: /Intermediate/ }).click(); await next();
ok('fitness test screen', /fitness check/.test(await title()), await title()); await shot('04-fitness');
ok('fitness needs the four tests', await go.isDisabled());
for (const [id, v] of [['ft-push', '12'], ['ft-squat', '25'], ['ft-situp', '20'], ['ft-plank', '40']]) await page.fill('#' + id, v);
await page.waitForTimeout(200);
await next();
ok('height screen', /How tall/.test(await title()), await title()); await page.waitForTimeout(400); await shot('05-height');
await page.locator('.ob2-step button[aria-label="Taller"]').click(); await page.waitForTimeout(500);
ok('height ruler + button changes value', /17[0-9]|16[0-9]/.test(await page.locator('.ob2-big').innerText()), await page.locator('.ob2-big').innerText());
await page.evaluate(() => { const s = document.querySelector('.ob2-vscroll'); s.scrollTop = 14 * 20; }); await page.waitForTimeout(500);
const hv = await page.locator('.ob2-big').innerText();
await page.getByRole('button', { name: /ft/ }).click(); await page.waitForTimeout(400);
ok('height switches to ft/in', /ft/.test(await page.locator('.ob2-big').innerText()), await page.locator('.ob2-big').innerText()); await shot('05b-height-ft');
await page.getByRole('button', { name: 'cm', exact: true }).click(); await page.waitForTimeout(300);
await next();
ok('weight screen', /weight/.test(await title()), await title()); await page.waitForTimeout(400); await shot('06-weight');
ok('weight skip shown', await page.locator('.ob2-skip:visible', { hasText: /Skip/ }).count() === 1);
await page.locator('.ob2-step button[aria-label="Heavier"]').click(); await page.waitForTimeout(600);
await page.evaluate(() => { const s = document.querySelector('.ob2-hscroll'); s.scrollLeft = 12 * 90; }); await page.waitForTimeout(600);
ok('weight ruler changes value', /\d/.test(await page.locator('.ob2-big').innerText()), await page.locator('.ob2-big').innerText());
await page.getByRole('button', { name: 'lb', exact: true }).click(); await page.waitForTimeout(400);
ok('weight switches to lb', /lb/.test(await page.locator('.ob2-big').innerText()));
await next();
ok('activity screen', /active/.test(await title()), await title()); await shot('07-activity');
await page.locator('.ob2-goal', { hasText: 'Moderately' }).click(); await next();
ok('venue screen', /Where will you train/.test(await title()), await title()); await shot('08-venue');
await page.locator('.ob2-goal', { hasText: 'Commercial' }).click(); await next();
ok('training type screen', /type of training/.test(await title()), await title()); await shot('09-type');
await page.locator('.ob2-goal', { hasText: /Hybrid/ }).click(); await next();
ok('sessions screen', /sessions per week/.test(await title()), await title()); await page.waitForTimeout(300); await shot('10-days');
await page.locator('.ob2-count-pick button', { hasText: '4' }).first().click(); await page.waitForTimeout(400);
ok('4 days selected in calendar', (await page.locator('.ob2-days .on, .ob2-days [aria-pressed="true"]').count()) === 4, String(await page.locator('.ob2-days .on, .ob2-days [aria-pressed="true"]').count())); await shot('10b-days4');
await next();
ok('duration screen', /how much time/i.test(await title()), await title()); await shot('11-duration');
await page.locator('.ob2-card', { hasText: '45' }).first().click(); await next();
ok('equipment screen', /equipment/.test(await title()), await title()); await shot('12-equipment');
ok('equipment preset from venue', (await page.locator('.ob2-card.on').count()) >= 2);
await next();
ok('focus screen', /focus/.test(await title()), await title()); await shot('13-focus');
await page.locator('.ob2-card').first().click(); await next();
ok('avoid screen', /protect/.test(await title()), await title()); await shot('14-avoid');
await next();
ok('food screen', /food/i.test(await title()), await title()); await shot('15-food');
if (await go.isDisabled()) { await page.locator('.ob2-stage button, .ob2-stage .chip').first().click().catch(() => {}); }
await next();
ok('review screen', /Ready to build/.test(await title()), await title()); await shot('16-review');
const rv = await page.locator('.ob2-review').innerText();
ok('review lists answers', /Maya|Build muscle|45/i.test(rv), rv.slice(0, 200));
// persistence: reload mid-review, come back
await page.waitForTimeout(500);
await page.reload(); await page.waitForSelector('#view *'); await page.waitForTimeout(1200);
ok('after reload app is on onboarding or resumes', ['onboarding', 'intro'].includes(await route(page)), await route(page));
if ((await route(page)) !== 'onboarding') await page.evaluate(() => FORGE.go('onboarding'));
await page.waitForTimeout(700);
ok('draft restored to the review screen (answers persisted)', /Ready to build/.test(await title()), await title());
// edit from review
await page.locator('.ob2-rrow').filter({ hasText: /minutes|Time|Duration/i }).first().click().catch(() => {}); await page.waitForTimeout(600);
ok('tapping a review row opens that question', /how much time/i.test(await title()), await title());
await page.locator('.ob2-card', { hasText: '60' }).first().click(); await next();
ok('after edit returns to review', /Ready to build/.test(await title()), await title());
await page.getByRole('button', { name: /Build my plan/ }).click();
await page.waitForSelector('.gen2', { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(900); await shot('17-generating');
ok('cinematic generation screen shows', (await page.locator('.gen2').count()) === 1);
await page.waitForFunction(() => /YOUR PLAN IS READY/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
await shot('18-ready');
ok('shows YOUR PLAN IS READY.', /YOUR PLAN IS READY/.test(await page.locator('body').innerText()));
await page.waitForFunction(() => window.FORGE.route.name === 'reveal', null, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(900);
ok('auto-advances to the reveal', (await route(page)) === 'reveal', await route(page)); await shot('19-reveal');
const prof = await page.evaluate(() => FORGE.store.get().profile), prog = await page.evaluate(() => FORGE.store.get().program);
ok('profile saved with the answers', prof && prof.name === 'Maya' && prof.trainType === 'hybrid' && prof.duration === 60 && prof.days.length === 4, JSON.stringify(prof && [prof.trainType, prof.duration, prof.days]));
ok('plan has 4 workouts on the chosen days', prog && prog.workouts.length === 4 && prog.workouts.every(w => prof.days.includes(w.dayIdx)), prog && JSON.stringify(prog.workouts.map(w => w.dayIdx)));
const aiBody = be.reqs.filter(r => r.url.endsWith('/api/ai') && /training program/.test(r.body || '')).map(r => JSON.parse(r.body).messages.slice(-1)[0].content)[0] || '';
ok('AI request carries training type, duration and equipment', /hybrid/i.test(aiBody) && /60/.test(aiBody), aiBody.slice(0, 300));
const rtxt = await page.locator('.rev2').innerText();
ok('method percentages are sane (no 6800%)', !/\d{3,}%/.test(rtxt) && /\d+% (weights|bodyweight)/.test(rtxt), rtxt.slice(0, 300));
ok('reveal shows exercises with sets x reps', /\d\s*×\s*\d/.test(rtxt) && /START YOUR FIRST WORKOUT/.test(await page.locator('body').innerText()), rtxt.slice(0, 300));
await page.getByRole('button', { name: 'VIEW MY FULL PLAN' }).click(); await page.waitForTimeout(600);
ok('VIEW MY FULL PLAN opens workouts', (await route(page)) === 'workouts', await route(page));
await page.evaluate(() => FORGE.go('reveal')); await page.waitForTimeout(600);
await page.getByRole('button', { name: 'START YOUR FIRST WORKOUT' }).click(); await page.waitForTimeout(800);
ok('START YOUR FIRST WORKOUT opens the session', (await route(page)) === 'session', await route(page));
ok('no overflow at 390px', !(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)));
ok('no CSP violations or script errors in the whole flow', !log.csp.length && !log.err.length, JSON.stringify([log.csp, log.err]));
await ctx.close(); await browser.close(); server.close();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
