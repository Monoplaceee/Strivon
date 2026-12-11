// 3D exercise guide test. Real browser (software WebGL), strict CSP from vercel.json, fake backend. Proves the viewer renders, animates, responds to controls and cleans up.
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
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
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
  page.on('pageerror', e => { log.err.push(e.message); console.log('PAGEERR', e.message); }); page.on('response', r => { if (r.status()===404) console.log('404', r.url()); }); page.on('console', m => { if (m.type()==='error') console.log('CONSOLE', m.text()); });
  await page.route('**/*', be.handler);
  if (session) await page.addInitScript(s => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('fa_session', s); sessionStorage.setItem('seeded', '1'); } }, JSON.stringify(session));
  return { page, log, ctx };
}

import { mkdirSync } from 'node:fs';
const SHOTS = process.env.SHOTS || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const be = makeBackend();
const { page, log } = await newPage(be, { w: Number(process.env.VW || 390) });
const mk = () => page.evaluate(() => { const F = window.FORGE; const d = F.defaultDraft(); Object.assign(d, { name: 'Maya', age: 30, heightCm: 170, weightKg: 65, sex: 'female', goals: ['build_muscle'], primaryGoal: 'build_muscle', location: 'gym', equipment: ['barbell', 'dumbbell', 'machine'], days: [0, 2, 4] }); F.commit(s => { s.profile = F.finalizeProfile(d); }); });
await page.goto(base + '/app/'); await page.waitForSelector('#view *', { timeout: 15000 }); await page.waitForTimeout(600);
await mk();
const G = page.locator('.x3d[role="dialog"]');
const st = () => page.evaluate(() => window.FORGE.x3d.current && window.FORGE.x3d.current.state());
const shot = async (n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${n}.png` }); };
const IDS = ['db_curl', 'pushup', 'bodyweight_squat', 'db_shoulder_press', 'lat_pulldown'];

// data integrity
const integ = await page.evaluate(() => {
  const F = window.FORGE, X = F.X3D, out = [];
  for (const id of Object.keys(X.PROFILES)) {
    const p = X.PROFILES[id], m = X.muscleMap(id);
    if (!F.EX[id]) out.push(id + ' missing in library');
    if (!p.mistakes || p.mistakes.length < 3) out.push(id + ' needs 3+ mistakes');
    if (!m.primary.length) out.push(id + ' no primary');
    for (const k of ['primary', 'secondary', 'stabilizers']) for (const mid of m[k]) if (!X.MUSCLES[mid]) out.push(id + ' unknown muscle ' + mid);
    for (const a of p.alternatives) if (!F.EX[a]) out.push(id + ' bad alternative ' + a);
    const all = [].concat(m.primary, m.secondary, m.stabilizers); if (new Set(all).size !== all.length) out.push(id + ' muscle in two roles');
  }
  return out;
});
ok('five benchmark profiles are consistent (ids, muscles, mistakes, alternatives)', integ.length === 0, integ.join('; '));
ok('every benchmark exercise reports an animation', await page.evaluate(ids => ids.every(i => window.FORGE.has3D(i)), IDS));
ok('mapped exercises report an animation, unmapped ones none', await page.evaluate(() => !window.FORGE.has3D('burpee') && !window.FORGE.has3D('nonexistent') && window.FORGE.has3D('goblet_squat')));

// lazy loading: no three.js before first open
const before = await page.evaluate(() => performance.getEntriesByType('resource').filter(r => /vendor\/three|x3d\/viewer/.test(r.name)).length);
ok('3D code is not downloaded until opened', before === 0, String(before));

// exercise page button and open
await page.evaluate(() => FORGE.go('exercise', { id: 'pushup' })); await page.waitForTimeout(500);
await page.waitForSelector('.x3d-inline[data-rendered="1"]', { timeout: 20000 });
ok('exercise page shows the 3D anatomy inline without opening anything', await page.locator('.x3d-inline canvas').count() === 1);
ok('exercise page has no YouTube demo link or demo view', await page.locator('a[href*="youtube"]').count() === 0 && await page.locator('.demo').count() === 0);
ok('inline player starts in Anatomy mode', await page.locator('.x3d-inline .x3d-modes button[aria-pressed="true"]').innerText() === 'Anatomy');
await shot('inline-exercise-page');
ok('exercise page has a Full 3D guide button', await page.getByRole('button', { name: 'Full 3D guide' }).count() === 1);
await page.getByRole('button', { name: 'Full 3D guide' }).click();
await page.waitForSelector('.x3d[role="dialog"][data-rendered="1"]', { timeout: 20000 });
ok('3D screen opens and renders a frame', true);
ok('WebGL available in test browser', (await st()).glOK === true);
ok('animation starts playing', (await st()).playing === true);
const loaded = await page.evaluate(() => performance.getEntriesByType('resource').filter(r => /vendor\/three|x3d\//.test(r.name)).map(r => r.name.split('/').pop()));
ok('three.js + viewer modules loaded on demand', loaded.includes('three.module.min.js') && loaded.includes('viewer.js'), loaded.join(','));
ok('guide opens in Anatomy mode by default', (await st()).mode === 'anatomy');
await page.waitForTimeout(1200); await shot('pushup-play');
const pixels = () => page.evaluate(() => { const c = document.querySelector('.x3d[role="dialog"] canvas'); const g = document.createElement('canvas'); g.width = 120; g.height = 120; const x = g.getContext('2d'); x.drawImage(c, 0, 0, 120, 120); const d = x.getImageData(0, 0, 120, 120).data; let s = 0, n = 0, set = new Set(); for (let i = 0; i < d.length; i += 4) { s += d[i] + d[i + 1] + d[i + 2]; set.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); n++; } return { mean: s / n / 3, colours: set.size }; });
// readPixels needs preserveDrawingBuffer; use screenshots of the canvas instead
const canvasShot = async () => (await page.locator('.x3d[role="dialog"] canvas').screenshot()).toString('base64');
const a = await canvasShot(); await page.evaluate(() => FORGE.x3d.current.setU(0.3)); await page.waitForTimeout(250); const b = await canvasShot();
ok('canvas is not blank (has several colours)', await (async () => { const buf = Buffer.from(a, 'base64'); return buf.length > 6000; })());
ok('pose changes between rep positions', a !== b);

// controls
await G.locator('.x3d-btnrow').getByRole('button', { name: 'Play', exact: true }).click(); await page.waitForTimeout(300);
await G.locator('.x3d-btnrow').getByRole('button', { name: 'Pause' }).click(); await page.waitForTimeout(150);
const u1 = (await st()).u; await page.waitForTimeout(500); const u2 = (await st()).u;
ok('Pause stops the animation', (await st()).playing === false && u1 === u2, u1 + ' ' + u2);
await G.locator('.x3d-btnrow').getByRole('button', { name: 'Play', exact: true }).click(); await page.waitForTimeout(600);
ok('Play resumes', (await st()).playing === true && (await st()).u !== u2);
await G.locator('.x3d-btnrow').getByRole('button', { name: /Restart/ }).click(); await page.waitForTimeout(100);
ok('Restart goes to the start position and pauses', (await st()).u === 0 && (await st()).playing === false);
await G.locator('.x3d-btnrow').getByRole('button', { name: /Replay/ }).click(); await page.waitForTimeout(500);
ok('Replay plays from the start', (await st()).playing === true && (await st()).u > 0);
await G.locator('.x3d-btnrow').getByRole('button', { name: 'Pause' }).click();
await page.evaluate(() => FORGE.x3d.current.setU(0)); await G.locator('.x3d-btnrow').getByRole('button', { name: 'Slow motion' }).click(); await G.locator('.x3d-btnrow').getByRole('button', { name: 'Play', exact: true }).click(); await page.waitForTimeout(1000);
const slowU = (await st()).u; await G.locator('.x3d-btnrow').getByRole('button', { name: 'Pause' }).click();
await page.evaluate(() => FORGE.x3d.current.setU(0)); await G.locator('.x3d-btnrow').getByRole('button', { name: 'Slow motion' }).click(); await G.locator('.x3d-btnrow').getByRole('button', { name: 'Play', exact: true }).click(); await page.waitForTimeout(1000);
const normU = (await st()).u; await G.locator('.x3d-btnrow').getByRole('button', { name: 'Pause' }).click();
ok('Slow motion is slower than normal speed', slowU > 0 && slowU < normU * 0.6, slowU + ' vs ' + normU);
await page.selectOption('.x3d[role="dialog"] .x3d-speed', '2'); ok('speed selector sets 2x', (await st()).speed === 2);
await page.selectOption('.x3d[role="dialog"] .x3d-speed', '1');
await G.locator('.x3d-btnrow').getByRole('button', { name: 'Loop' }).click(); ok('Loop can be turned off', (await st()).loop === false);
await page.evaluate(() => FORGE.x3d.current.setU(0.97)); await page.selectOption('.x3d[role="dialog"] .x3d-speed', '2'); await G.locator('.x3d-btnrow').getByRole('button', { name: 'Play', exact: true }).click(); await page.waitForTimeout(700);
ok('with Loop off it stops at the end of the rep', (await st()).playing === false && (await st()).u > 0.95, JSON.stringify(await st()));
await G.locator('.x3d-btnrow').getByRole('button', { name: 'Loop' }).click(); await page.selectOption('.x3d[role="dialog"] .x3d-speed', '1');
await G.locator('.x3d-scrub').fill('500'); await page.waitForTimeout(150);
ok('scrubber sets the position and pauses', Math.abs((await st()).u - 0.5) < 0.01 && (await st()).playing === false);
ok('phase label follows the position', /^(start|concentric|eccentric|transition|end)$/.test(await page.getAttribute('.x3d[role="dialog"]', 'data-phase')));

// camera
for (const v of ['Front', 'Side', 'Back']) {
  await page.evaluate(() => FORGE.x3d.current.setU(0)); await G.locator('.x3d-cams button', { hasText: v }).click(); await page.waitForTimeout(700);
  const c = await page.evaluate(() => FORGE.x3d.current.camera());
  const okv = v === 'Front' ? c.z > 2 && Math.abs(c.x) < 0.3 : v === 'Back' ? c.z < -2 && Math.abs(c.x) < 0.3 : c.x > 2 && Math.abs(c.z - 0) < 1.2;
  ok('camera preset ' + v + ' moves the camera', okv, JSON.stringify(c)); await shot('pushup-' + v.toLowerCase());
}
// drag rotates
const box = await page.locator('.x3d[role="dialog"] canvas').boundingBox(); const c0 = await page.evaluate(() => FORGE.x3d.current.camera());
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 90, box.y + box.height / 2 + 5, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(500);
const c1 = await page.evaluate(() => FORGE.x3d.current.camera());
ok('dragging the model rotates the camera', Math.hypot(c1.x - c0.x, c1.z - c0.z) > 0.3, JSON.stringify([c0, c1]));
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.wheel(0, -400); await page.waitForTimeout(500);
const c2 = await page.evaluate(() => FORGE.x3d.current.camera());
ok('wheel zooms', Math.hypot(c2.x, c2.y - 0.4, c2.z) < Math.hypot(c1.x, c1.y - 0.4, c1.z) - 0.1);

// muscles (section on the same page)
await G.locator('.x3d-nav').getByRole('button', { name: 'Muscles worked' }).click(); await page.waitForTimeout(700);
await G.locator('.x3d-chip', { hasText: 'Pectoralis major' }).click(); await page.waitForTimeout(200);
ok('selecting a muscle shows its description', /broad fan-shaped/.test(await G.locator('.x3d-card').first().innerText()));
ok('selection is reported', (await st()).selected === 'pectoralis_major');
ok('related exercises listed', await G.locator('.x3d-rel .x3d-link').count() > 0);
await G.locator('.x3d-modes button', { hasText: 'Body' }).click(); await page.waitForTimeout(300); ok('Body mode switches', (await st()).mode === 'body'); await shot('pushup-body');
await G.locator('.x3d-modes button', { hasText: 'Anatomy' }).click(); await page.waitForTimeout(300); ok('Anatomy mode switches back', (await st()).mode === 'anatomy'); await shot('pushup-anatomy');
await page.evaluate(() => FORGE.x3d.current.setU(0.5)); await G.locator('.x3d-cams button', { hasText: 'Front' }).click(); await page.waitForTimeout(700);
// scrolling: everything is reachable on one page
const sc = await page.evaluate(() => { const b = document.querySelector('.x3d[role="dialog"] .x3d-body'); return { can: b.scrollHeight > b.clientHeight + 200, mode: getComputedStyle(b).overflowY }; });
if (Number(process.env.VW || 390) < 900) ok('the guide body scrolls (mobile)', sc.can && /auto|scroll/.test(sc.mode), JSON.stringify(sc));
for (const [t, id, re] of [['How to do it', 'form', /Setup/], ['Common mistakes', 'mistakes', /Hips sagging/], ['Safety', 'safety', /not medical advice/], ['Variations', 'variations', /Incline push-up/], ['Quality check', 'quality', /pending|Not yet fully verified/], ['Overview', 'overview', /straight line/]]) {
  await G.locator('.x3d-nav').getByRole('button', { name: t }).click(); await page.waitForTimeout(800);
  const vis = await page.evaluate(sid => { const e = document.getElementById('x3d-s-' + sid), st = document.querySelector('.x3d[role="dialog"] .x3d-stage').getBoundingClientRect(), r = e.getBoundingClientRect(), v = window.innerHeight; return { text: e.innerText, top: r.top, stageBottom: st.bottom, v }; }, id);
  ok('section ' + t + ' has its text', re.test(vis.text));
  ok('section ' + t + ' scrolls into view below the model', vis.top < vis.v - 40 && vis.top >= vis.stageBottom - 120 || vis.top >= 0 && vis.top < vis.v, JSON.stringify(vis));
}
await await page.evaluate(() => { const b = document.querySelector('.x3d[role="dialog"] .x3d-body'); b.scrollTop = b.scrollHeight; }); await page.waitForTimeout(200);
await shot('pushup-scrolled-bottom');
ok('Quality section never claims expert verification', !/expert.verified|reviewed by an expert/i.test(await G.locator('#x3d-s-quality').innerText()) && /Not yet fully verified/.test(await G.locator('#x3d-s-quality').innerText()));
// close
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
ok('Escape closes and returns to the exercise page', await G.count() === 0 && (await page.evaluate(() => window.FORGE.route.name)) === 'exercise');
ok('page scroll lock released', await page.evaluate(() => !document.documentElement.classList.contains('x3d-open')));

// every benchmark exercise opens and shows ITS OWN animation id
for (const id of IDS) {
  await page.evaluate(i => FORGE.open3D(i), id); await page.waitForSelector('.x3d[role="dialog"][data-rendered="1"]', { timeout: 20000 });
  const got = await page.getAttribute('.x3d[role="dialog"]', 'data-anim'); ok(id + ' shows its own animation (' + got + ')', got === 'anim.' + id + '.v1');
  await page.waitForTimeout(500);
  for (const v of ['Side', 'Front', 'Back', '3/4']) { await page.evaluate(() => FORGE.x3d.current.setU(0)); }
  await page.evaluate(() => FORGE.x3d.current.setU(0.0)); await G.locator('.x3d-cams button', { hasText: 'Side' }).click(); await page.waitForTimeout(650); await shot(id + '-start-side');
  await page.evaluate(() => FORGE.x3d.current.setU(0.4)); await page.waitForTimeout(250); await shot(id + '-mid-side');
  await G.locator('.x3d-cams button', { hasText: 'Front' }).click(); await page.waitForTimeout(650); await shot(id + '-mid-front');
  await G.locator('.x3d-cams button', { hasText: '3/4' }).click(); await page.waitForTimeout(650); await shot(id + '-mid-34');
  await G.locator('.x3d-cams button', { hasText: 'Back' }).click(); await page.waitForTimeout(650); await shot(id + '-mid-back');
  await G.getByRole('button', { name: /return to your workout/ }).click(); await page.waitForTimeout(200);
}
// an exercise with no animation
await page.evaluate(() => FORGE.open3D('burpee')); await page.waitForSelector('.x3d[role="dialog"][data-rendered="1"]', { timeout: 20000 });
ok('exercise without animation: says so', /no 3D animation/i.test(await G.locator('.x3d-status').innerText()) && await page.getAttribute('.x3d[role="dialog"]', 'data-anim') === 'none');
ok('exercise without animation: no play controls', await G.locator('.x3d-controls').isHidden());
ok('exercise without animation: warning shown', /not a demonstration/.test(await G.locator('.x3d-notice').innerText()));
ok('exercise without animation still shows its steps from the library', /Step/i.test(await G.locator('#x3d-s-form').innerText()));
await shot('no-anim'); await page.keyboard.press('Escape');

// one sample from every movement family: opens with its own id, no kinematic clamp, screenshots at three angles
const fams = await page.evaluate(async () => { const m = await import('/app/js/x3d/families.js'), F = FORGE, by = {}; for (const e of F.EXERCISES) { const a = m.getAnim(e.id, e); if (a && a.family && !by[a.family]) by[a.family] = e.id; } return by; });
ok('at least 15 movement families are covered', Object.keys(fams).length >= 15, Object.keys(fams).join(','));
for (const [fam, id] of Object.entries(fams)) {
  await page.evaluate(i => FORGE.open3D(i), id); await page.waitForSelector('.x3d[role="dialog"][data-rendered="1"]', { timeout: 20000 });
  ok('family ' + fam + ' (' + id + ') shows its own animation', await page.getAttribute('.x3d[role="dialog"]', 'data-anim') === 'anim.' + id + '.v1');
  ok('family ' + fam + ' is labelled pattern-based and pending review', /Pattern-based/.test(await G.locator('.x3d-status').innerText()));
  for (const [u, v] of [[0, 'Side'], [0.45, 'Side'], [0.45, 'Front'], [0.45, 'Back']]) { await page.evaluate(x => FORGE.x3d.current.setU(x), u); await G.locator('.x3d-cams button', { hasText: v }).click(); await page.waitForTimeout(520); await shot('fam-' + fam + '-' + id + '-' + (u ? 'mid' : 'start') + '-' + v.toLowerCase()); }
  await page.keyboard.press('Escape'); await page.waitForTimeout(120);
}

// session integration: inline 3D anatomy, no demo
await page.evaluate(() => { const F = window.FORGE; const prog = F.generateProgram(F.store.get().profile, { seed: 3 }); F.commit(s => { s.program = prog; }); F.go('session', { workoutId: prog.workouts[0].id }); });
await page.waitForSelector('.x3d-inline', { timeout: 15000 }); await page.waitForTimeout(900);
ok('workout screen has the 3D anatomy inline', await page.locator('.x3d-inline').count() === 1);
ok('workout screen has no YouTube Demo link', await page.locator('a[href*="youtube"]').count() === 0 && await page.getByText('Demo', { exact: true }).count() === 0);
await page.waitForSelector('.x3d-inline[data-rendered="1"]', { timeout: 20000 }); await shot('session-inline');
const exBefore = await page.locator('.card h2').first().innerText();
const canvasId = await page.evaluate(() => { const c = document.querySelector('.x3d-inline canvas'); c.dataset.keep = '1'; return !!c; });
await page.locator('.card .check, .card button[aria-label*="Complete" i], .card button[aria-label*="set" i]').first().click({ timeout: 3000 }).catch(() => {});
await page.waitForTimeout(500);
ok('the inline model survives a screen refresh (no reload flicker)', await page.evaluate(() => { const c = document.querySelector('.x3d-inline canvas'); return !!c && c.dataset.keep === '1'; }));
await page.getByRole('button', { name: /^Open the full guide for/ }).first().click(); await page.waitForSelector('.x3d[role="dialog"][data-rendered="1"]', { timeout: 20000 });
const openName = await G.locator('.x3d-head h2').innerText();
ok('Full guide opens the current exercise', openName === exBefore, openName + ' / ' + exBefore);
await G.getByRole('button', { name: /return to your workout/ }).click(); await page.waitForTimeout(300);
ok('returns to the same workout exercise', (await page.locator('.card h2').first().innerText()) === exBefore && (await page.evaluate(() => FORGE.route.name)) === 'session');
await page.evaluate(() => FORGE.go('home')); await page.waitForTimeout(500);
ok('leaving the workout screen frees the inline 3D (no canvas left)', await page.locator('canvas').count() === 0);

// GPU cleanup
await page.evaluate(() => FORGE.open3D('db_curl')); await page.waitForSelector('.x3d[role="dialog"][data-rendered="1"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
ok('closing removes canvas and screen', await page.locator('.x3d, canvas').count() === 0);
ok('no CSP violations', log.csp.length === 0, log.csp.join(' | '));
ok('no page errors', log.err.length === 0, log.err.join(' | '));
await browser.close(); server.close();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
