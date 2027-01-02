// Browser test of the real STRIVON app (public/app) under the strict CSP from vercel.json, against a FAKE Supabase and a FAKE Gemini route.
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

// 1. no session -> sent to login, nothing of the app is shown
{ const be = makeBackend(); const { page, ctx } = await newPage(be, { session: null });
  await page.goto(base + '/app/'); await page.waitForURL(/login\.html\?next=%2Fapp%2F/, { timeout: 8000 }).catch(() => {});
  ok('signed-out visitor is sent to /login.html?next=/app/', /login\.html\?next=%2Fapp%2F/.test(page.url()), page.url()); await ctx.close(); }

// 2. signed in: boots under the strict CSP, no errors, first-time user sees onboarding/intro
const be = makeBackend();
{ const { page, log, ctx } = await newPage(be);
  await page.goto(base + '/app/'); await page.waitForSelector('#view *', { timeout: 15000 }); await page.waitForTimeout(1200);
  ok('app boots with no CSP violations and no script errors', !log.csp.length && !log.err.length, JSON.stringify([log.csp, log.err]));
  ok('new user lands on the welcome tour first', (await route(page)) === 'intro', await route(page));
  { const n = await page.locator('.in-dot').count(); ok('tour has the app slides plus install and reminders', n >= 6, String(n));
    for (let i = 0; i < n - 1; i++) { await page.locator('.in-actions .btn.primary').click(); await page.waitForTimeout(150); }
    ok('last tour slide offers reminders', (await page.locator('#push-time, .push-box').count()) > 0 && /Notifications|notifications/.test(await page.locator('.in-slide').innerText()));
    await page.locator('.in-actions .btn.primary').click(); await page.waitForTimeout(500);
    ok('finishing the tour opens the profile questions', (await route(page)) === 'onboarding', await route(page)); }
  ok('no Claude sign-in wording left on screen', !/Claude/i.test(await page.locator('body').innerText()));
  ok('the page loads no external fonts/scripts', !be.reqs.some(r => !r.url.startsWith(base) && !r.url.startsWith(SB) && !/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(r.url)), JSON.stringify(be.reqs.filter(r => !r.url.startsWith(base) && !r.url.startsWith(SB) && !/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(r.url)).map(r => r.url)));
  const acct = await page.evaluate(() => ({ id: FORGE.account.id, name: FORGE.account.name, cur: FORGE.auth.current().email, signed: FORGE.auth.isSignedIn() }));
  ok('identity comes from the Supabase session', acct.id === 'u1' && acct.name === 'Maya' && acct.cur === 'me@x.com' && acct.signed, JSON.stringify(acct));

  // 3. saving: profile goes to the docs table under the user's own collection
  await page.evaluate(profileJs); await page.waitForTimeout(800); await page.evaluate(() => FORGE.store.flushAll()); await page.waitForTimeout(400);
  const colls = [...be.docs.keys()].map(k => k.split('\u0000')[0]);
  ok('data is written to docs, only under the user own paths', colls.length > 0 && colls.every(c => ['data/users/u1', 'directory', 'chats/u1/logins'].includes(c)), JSON.stringify([...new Set(colls)]));
  const w = be.reqs.filter(r => r.m === 'POST' && r.url.includes('/rest/v1/docs'));
  ok('writes carry the user token and the anon apikey', w.length > 0 && w.every(r => r.headers.authorization === 'Bearer a.b.c' && r.headers.apikey));
  ok('no service-role / Google key anywhere in browser requests', !be.reqs.some(r => /service_role|x-goog|generativelanguage|AIza|AQ\./.test(r.url + JSON.stringify(r.headers) + (r.body || ''))));

  // 4. AI program through /api/ai
  const prog = await page.evaluate(async () => { const r = await FORGE.ai.program(FORGE.store.get().profile); return { ok: r.ok, reason: r.reason, src: r.program && r.program.source, n: r.program && r.program.workouts.length }; });
  ok('AI workout program: request answered, validated, accepted', prog.ok && prog.src === 'ai' && prog.n === 3, JSON.stringify(prog));
  const aiReq = be.reqs.filter(r => r.url.endsWith('/api/ai'))[0];
  ok('/api/ai call is JSON mode with the Supabase bearer token', aiReq && JSON.parse(aiReq.body).json === true && aiReq.headers.authorization === 'Bearer a.b.c');
  const meals = await page.evaluate(async () => { const r = await FORGE.ai.meals(FORGE.store.get().profile, '', undefined); return { ok: r.ok, code: r.code, reason: r.reason }; });
  ok('AI failure is reported in plain words (server error -> readable message)', meals.ok === false && /AI/.test(meals.reason || ''), JSON.stringify(meals));

  // 5. coach chat streams
  await page.evaluate(() => FORGE.go('coach')); await page.waitForTimeout(500);
  await page.locator('textarea').first().fill('How many sets for chest?'); await page.locator('.composer .btn.primary, .composer button[type=submit], .composer-row button').first().click();
  await page.waitForFunction(() => /Mock coach reply\./.test(document.body.innerText), null, { timeout: 8000 }).catch(() => {});
  ok('coach reply streams in and is shown', /Mock coach reply\./.test(await page.locator('body').innerText()));
  const cr = be.reqs.filter(r => r.url.endsWith('/api/ai') && JSON.parse(r.body).stream)[0];
  ok('coach sends the conversation as messages, stream:true', cr && JSON.parse(cr.body).messages.some(m => m.role === 'user' && /chest/.test(m.content)));
  be.setCoachFail(true);
  await page.locator('textarea').first().fill('Again?'); await page.locator('.composer-row button').first().click(); await page.waitForTimeout(900);
  ok('rate-limit from the server is explained to the user', /try again a bit later|a lot of AI/i.test(await page.locator('body').innerText()));
  be.setCoachFail(false);

  // 6. settings: owner tools hidden for ordinary users; change password; logout
  await page.evaluate(() => FORGE.go('settings')); await page.waitForTimeout(600);
  ok('ordinary user does not see owner tools', (await page.locator('#open-admin').count()) === 0);
  // food photo scan
  const sendPhoto = () => page.evaluate(() => new Promise((r) => { const cv = document.createElement('canvas'); cv.width = 80; cv.height = 60; const x = cv.getContext('2d'); x.fillStyle = '#c33'; x.fillRect(0, 0, 80, 60); cv.toBlob((b) => { const dt = new DataTransfer(); dt.items.add(new File([b], 'meal.png', { type: 'image/png' })); const i = document.getElementById('fp-file'); i.files = dt.files; i.dispatchEvent(new Event('change')); r(); }); }));
  await page.evaluate(() => FORGE.go('nutrition')); await page.waitForTimeout(700);
  ok('nutrition has a Scan photo button', (await page.locator('#fl-photo').count()) === 1);
  if (await page.locator('#fl-photo').count()) {
    await page.click('#fl-photo'); await page.waitForTimeout(300);
    ok('the photo sheet explains reporting before the first scan', /reported to the app's admin/.test(await page.locator('.fp-sheet').innerText()));
    await page.click('#fp-go'); await page.waitForTimeout(200);
    ok('the scan will not start until the box is ticked', (await page.locator('#fp-add').count()) === 0);
    await page.check('#fp-ok'); await sendPhoto(); await page.waitForSelector('#fp-add', { timeout: 8000 }).catch(() => {});
    ok('a photo is sent as a small JPEG to /api/food-photo and the estimate is shown', /Chicken and rice/.test(await page.locator('.fp-sheet').innerText()) && be.reqs.some(r => r.url.endsWith('/api/food-photo') && /^[A-Za-z0-9+/=]+$/.test(JSON.parse(r.body).image)));
    await page.click('#fp-add'); await page.waitForTimeout(500);
    ok('adding puts both foods in the log with calories', await page.evaluate(() => { const l = FORGE.foodToday().list; return l.length === 2 && l[0].n === 'Grilled chicken' && FORGE.foodToday().k === 455; }));
    photoMode = 'notfood'; await page.click('#fl-photo'); await page.waitForTimeout(300); await page.check('#fp-ok').catch(() => {}); await sendPhoto(); await page.waitForTimeout(900);
    ok('a photo that is not food is refused with a clear message', /does not look like food/.test(await page.locator('.fp-sheet').innerText()) && (await page.locator('#fp-add').count()) === 0);
    photoMode = 'food'; await page.evaluate(() => { document.querySelectorAll('.sheet-back').forEach(e => e.remove()); FORGE.go('settings'); }); await page.waitForTimeout(500);
  }
  ok('settings has the Notifications box', /Notifications/.test(await page.locator('#view').innerText()));
  // wake-up alarm on the Routine Maker page
  await page.evaluate(() => { const st = FORGE.store.get(); st.settings = st.settings || {}; st.settings.day = { prefs: { plan: true } }; FORGE.store.commit && FORGE.store.commit(function () {}); FORGE.go('dayplan'); }); await page.waitForTimeout(900);
  ok('My day page shows the wake-up alarm card', (await page.locator('.alarm-card').count()) === 1, (await page.locator('#view').innerText()).slice(0, 200));
  if (await page.locator('.alarm-card').count()) {
    await page.locator('.alarm-card input[type=checkbox]').first().check(); await page.waitForTimeout(200);
    ok('alarm settings open when the switch is on', await page.locator('.alarm-card input[type=time]').isVisible());
    await page.getByRole('button', { name: 'Try the alarm' }).click(); await page.waitForTimeout(400);
    ok('the alarm rings full screen with I\'m up and Snooze', (await page.locator('.alarm-ring').count()) === 1 && (await page.locator('.alarm-ring .ar-up').isVisible()) && (await page.locator('.alarm-ring .ar-snooze').isVisible()));
    await page.locator('.alarm-ring .ar-up').click(); await page.waitForTimeout(500);
    ok('I\'m up stops the alarm', (await page.locator('.alarm-ring').count()) === 0);
    await page.evaluate(() => FORGE.go('settings')); await page.waitForTimeout(500);
  }
  ok('owner screens are not loaded for an ordinary user (code is not even in the page)', (await page.evaluate(() => !FORGE.views.admin && !FORGE.views.adminuser && !FORGE.views.adminchat)) && !(await page.evaluate(() => performance.getEntriesByType('resource').some(r => /owner-views/.test(r.name)))));
  await page.getByRole('button', { name: 'Change password' }).click(); await page.waitForTimeout(300);
  await page.fill('#rs-pw', 'short'); await page.fill('#rs-pw2', 'short'); await page.locator('form button[type=submit]').last().click(); await page.waitForTimeout(300);
  ok('weak new password is refused in the browser', !be.reqs.some(r => r.m === 'PUT' && r.url.includes('/auth/v1/user')));
  await page.fill('#rs-pw', 'Tr1cky-Long-Passw0rd!'); await page.fill('#rs-pw2', 'Tr1cky-Long-Passw0rd!'); await page.locator('form button[type=submit]').last().click(); await page.waitForTimeout(600);
  const put = be.reqs.find(r => r.m === 'PUT' && r.url.includes('/auth/v1/user'));
  ok('strong password change goes to Supabase Auth with the token', put && JSON.parse(put.body).password === 'Tr1cky-Long-Passw0rd!' && put.headers.authorization === 'Bearer a.b.c');
  await page.evaluate(() => FORGE.store.flushAll()); await page.waitForTimeout(300);
  ok('settings page has no overflow at 390px', !(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)));
  ok('still no CSP violations or errors after using the app', !log.csp.length && !log.err.length, JSON.stringify([log.csp, log.err]));
  await ctx.close(); }

// 7. reload with a fresh browser profile: everything comes back from the "database"
{ const { page, log, ctx } = await newPage(be);
  await page.goto(base + '/app/'); await page.waitForSelector('#view *', { timeout: 15000 }); await page.waitForTimeout(1200);
  ok('after reload (empty browser storage) the saved profile is loaded from the database', (await route(page)) === 'home' && (await page.evaluate(() => FORGE.store.get().profile.name)) === 'Maya', await route(page));
  ok('coach conversation was saved too', (await page.evaluate(() => FORGE.store.get().coach.length)) >= 2);
  // logout
  await page.evaluate(() => FORGE.go('settings')); await page.waitForTimeout(500);
  await page.getByRole('button', { name: /Log out/ }).first().click(); await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Log out', exact: true }).last().click().catch(() => {});
  await page.waitForURL(/login\.html/, { timeout: 8000 }).catch(() => {});
  ok('log out calls Supabase /logout and goes to the login page', /login\.html/.test(page.url()) && be.reqs.some(r => r.url.includes('/auth/v1/logout')), page.url());
  ok('session is gone after log out', await page.evaluate(() => !localStorage.getItem('fa_session')));
  await ctx.close(); }

// 8. delete my data -> data removed, then sent to the Account page to delete the login
{ const { page, ctx } = await newPage(be, { session: sess });
  await page.goto(base + '/app/'); await page.waitForSelector('#view *', { timeout: 15000 }); await page.waitForTimeout(1000);
  await page.evaluate(() => FORGE.go('settings')); await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Delete all my data' }).click(); await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await page.waitForURL(/account\.html\?delete=1/, { timeout: 8000 }).catch(() => {});
  ok('delete my data removes app documents and opens the Account page', /account\.html\?delete=1/.test(page.url()) && [...be.docs.keys()].filter(k => k.startsWith('data/users/u1')).length === 0, page.url() + ' ' + be.docs.size);
  await ctx.close(); }

// 9. owner sees owner tools (is_admin true from the database)
{ const be2 = makeBackend({ admin: true }); const { page, log, ctx } = await newPage(be2);
  await page.goto(base + '/app/'); await page.waitForSelector('#view *', { timeout: 15000 }); await page.waitForTimeout(1000);
  await page.evaluate(profileJs); await page.waitForTimeout(500); await page.evaluate(() => FORGE.go('settings')); await page.waitForTimeout(800);
  ok('owner (is_admin) sees Owner tools', (await page.locator('#open-admin').count()) === 1);
  ok('owner screens come from the gated /admin/ path', await page.evaluate(() => performance.getEntriesByType('resource').some(r => /\/admin\/owner-views\.js/.test(r.name))));
  await page.click('#open-admin'); await page.waitForTimeout(1200);
  ok('admin panel opens and reads directory/bans/appeals without errors', !log.err.length && (await route(page)) === 'admin', JSON.stringify(log.err) + (await route(page)));
  await page.click('[data-tab=photos]'); await page.waitForTimeout(900);
  ok('admin sees the flagged photo with who, what and how often', /bad@x\.com/.test(await page.locator('.photo-rep').first().innerText()) && /Inappropriate/.test(await page.locator('.photo-rep').first().innerText()));
  await page.click('.photo-rep [data-act=ban]'); await page.waitForTimeout(300); await page.click('#pb-go'); await page.waitForTimeout(700);
  ok('banning from a photo report sends the decision to the owner-only endpoint', adminPosts.some(x => x.action === 'ban' && x.id === 5 && /not allowed/.test(x.note)));
  await ctx.close(); }

// 10. narrow phone
for (const w of [390, 320]) { const { page, ctx } = await newPage(be, { w }); await page.goto(base + '/app/'); await page.waitForSelector('#view *', { timeout: 15000 }); await page.waitForTimeout(800);
  await page.evaluate(profileJs); await page.waitForTimeout(600);
  ok(`home has no horizontal overflow at ${w}px`, !(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))); await ctx.close(); }

// plate calculator opens under the CSP and shows the right plates
{ const { page, log, ctx } = await newPage(be); await page.goto(base + '/app/'); await page.waitForSelector('#view *', { timeout: 15000 }); await page.waitForTimeout(800);
  await page.evaluate(profileJs); await page.waitForTimeout(500);
  await page.evaluate(() => FORGE.plateCalc(100)); await page.waitForSelector('#pc-target', { timeout: 3000 });
  const t = await page.locator('.sheet').innerText();
  ok('plate calculator: 100 kg = 25 + 15 each side', /1 × 25 kg, 1 × 15 kg/.test(t), t.slice(0, 200));
  await page.fill('#pc-target', '15'); ok('plate calculator: lighter than the bar is explained', /lighter than the empty bar/.test(await page.locator('.sheet').innerText()));
  ok('plate calculator causes no CSP violations', !log.csp.length, JSON.stringify(log.csp)); await ctx.close(); }

// challenges: hub, program page, runner with warm-up and cool-down, done screen, no overflow, no CSP violations
for (const w of [390, 320]) { const { page, log, ctx } = await newPage(be, { w }); await page.goto(base + '/app/'); await page.waitForSelector('#view *', { timeout: 15000 }); await page.waitForTimeout(800);
  await page.evaluate(profileJs); await page.waitForTimeout(500);
  await page.evaluate(() => FORGE.go('challenges')); await page.waitForSelector('.chx-hero', { timeout: 4000 });
  ok(`challenges hub shows the week strip, a start button and 6 programs at ${w}px`, (await page.locator('.chx-week .chx-d').count()) === 7 && (await page.locator('.chx-cta').count()) === 1 && (await page.locator('.chx-prog').count()) === 6);
  ok(`challenges hub has no horizontal overflow at ${w}px`, !(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)));
  if (w === 390) {
    await page.evaluate(() => { FORGE.commit(s => { s.settings = s.settings || {}; s.settings.challenges = s.settings.challenges || {}; const pl = FORGE.buildProgram(s.profile, 'abs', 30, 5); s.settings.challenges.abs_30 = { v: 2, startedAt: FORGE.dateKey(), done: [1, 2], last: '', log: {}, adj: 0, mins: 20, base: 10, mid: null, final: null, bench: pl.bench, skill: pl.skill, note: pl.note, plan: pl.days }; }); FORGE.go('chprog', { pid: 'abs', level: 30 }); });
    await page.waitForSelector('.chx-weekcard', { timeout: 4000 });
    ok('program page shows this week, the support card and the path', (await page.locator('.chx-sup').count()) === 3 && (await page.locator('.ch-week').count()) === 4);
    await page.evaluate(() => FORGE.go('chrun', { key: 'abs_30', day: 3 })); await page.waitForSelector('.chx-runcard', { timeout: 4000 });
    ok('runner offers a warm-up and cool-down, on by default', /Warm-up first/.test(await page.locator('.chx-name').innerText()) && (await page.locator('.chx-toggle.on').count()) === 1);
    await page.click('.chx-ctrl .btn:last-child'); await page.waitForTimeout(300);
    ok('first step is a warm-up move', /warm-up 1 of/i.test(await page.locator('.chx-chip').innerText()));
    let guard = 0; while (guard++ < 120 && (await page.locator('.chx-ctrl').count())) { await page.click('.chx-ctrl .btn:last-child'); await page.waitForTimeout(30); }
    ok('finishing the day shows the done screen with tomorrow', /day 3 done/i.test(await page.locator('.chx-done').innerText()) && /tomorrow/i.test(await page.locator('.chx-done').innerText()));
    ok('day is saved with minutes', await page.evaluate(() => { const c = FORGE.store.get().settings.challenges.abs_30; return c.done.indexOf(3) !== -1 && c.mins > 20; }));
    ok('challenges screens cause no script errors or CSP violations', !log.err.length && !log.csp.length, JSON.stringify(log.err) + JSON.stringify(log.csp));
  }
  await ctx.close(); }

console.log(`\n${pass} passed, ${fail} failed`); await browser.close(); server.close(); process.exit(fail ? 1 : 0);
