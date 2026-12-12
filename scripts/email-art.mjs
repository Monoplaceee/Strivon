// Renders the banner images used at the top of the STRIVON emails into public/img/email/*.jpg.
// Dev tool (needs playwright + pillow-free: writes PNG then Playwright JPEG). Run: node scripts/email-art.mjs
import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
const img = (n) => 'data:image/webp;base64,' + readFileSync(`public/img/app/${n}.webp`).toString('base64');
const LOGO = `<svg viewBox="0 0 48 48" width="56" height="56"><rect width="48" height="48" rx="11" fill="#111318"/><rect x=".5" y=".5" width="47" height="47" rx="10.5" fill="none" stroke="#2c3038"/><g transform="translate(-1.2 0) skewX(-12) translate(5.2 0)"><path d="M32.6 13.6H20.6a5 5 0 0 0 0 10h6.8a5 5 0 0 1 0 10H14.6" fill="none" stroke="#F5F5F7" stroke-width="5.4"/><path d="M34 10.9h4.6v5.4H34z" fill="#E43B4F"/></g></svg>`;
const ICONS = {
  lock: '<rect x="14" y="30" width="36" height="26" rx="6"/><path d="M22 30v-8a10 10 0 0 1 20 0v8"/><circle cx="32" cy="43" r="3" fill="#F2F2F2"/>',
  mail: '<rect x="8" y="14" width="48" height="36" rx="6"/><path d="M10 18l22 18 22-18"/>',
  signin: '<path d="M24 14h20a6 6 0 0 1 6 6v24a6 6 0 0 1-6 6H24"/><path d="M12 32h24M28 22l10 10-10 10"/>'
};
const page = (right, kicker) => `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:600px;height:240px;background:#080808;font-family:Inter,system-ui,Arial,sans-serif;color:#fff;position:relative;overflow:hidden}
.grid{position:absolute;inset:0;background-image:linear-gradient(#1c1c1c 1px,transparent 1px),linear-gradient(90deg,#1c1c1c 1px,transparent 1px);background-size:40px 40px;-webkit-mask-image:radial-gradient(70% 90% at 78% 40%,#000,transparent 80%)}
.glow{position:absolute;right:-60px;top:-40px;width:420px;height:360px;background:radial-gradient(closest-side,rgba(255,255,255,.14),transparent)}
.brand{position:absolute;left:34px;top:34px;display:flex;align-items:center;gap:14px}.brand b{font-size:19px;letter-spacing:.34em;font-weight:800}
.k{position:absolute;left:34px;bottom:34px;font-size:12px;letter-spacing:.18em;color:#9a9a9a;font-weight:700;display:flex;align-items:center;gap:10px}.k::before{content:'';width:26px;height:2px;background:#fff}
.ph{position:absolute;width:150px;border:1px solid #333;border-radius:24px;padding:5px;background:#0d0d0d;box-shadow:0 20px 50px -10px #000;overflow:hidden}.ph img{width:100%;display:block;border-radius:19px}
.ic{position:absolute;right:66px;top:50px;width:140px;height:140px;border-radius:34px;border:1px solid #333;background:linear-gradient(160deg,#1a1a1a,#0c0c0c);display:grid;place-items:center;box-shadow:0 0 0 14px rgba(255,255,255,.035),0 0 0 30px rgba(255,255,255,.02)}
.ic svg{width:78px;height:78px;fill:none;stroke:#F2F2F2;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}
.bar{position:absolute;left:0;right:0;bottom:0;height:3px;background:linear-gradient(90deg,transparent,#fff,transparent);opacity:.35}
</style><div class="grid"></div><div class="glow"></div>
<div class="brand">${LOGO}<b>STRIVON</b></div><div class="k">${kicker}</div>${right}<div class="bar"></div>`;
const phones = `<div class="ph" style="right:178px;top:34px;height:230px"><img src="${img('home')}"></div><div class="ph" style="right:26px;top:62px;height:230px;opacity:.78"><img src="${img('progress')}"></div>`;
const out = {
  welcome: page(phones, 'BUILT TO PROGRESS'),
  lock: page(`<div class="ic"><svg viewBox="0 0 64 64">${ICONS.lock}</svg></div>`, 'ACCOUNT SECURITY'),
  mail: page(`<div class="ic"><svg viewBox="0 0 64 64">${ICONS.mail}</svg></div>`, 'ACCOUNT SECURITY'),
  signin: page(`<div class="ic"><svg viewBox="0 0 64 64">${ICONS.signin}</svg></div>`, 'SECURE SIGN-IN')
};
mkdirSync('public/img/email', { recursive: true });
const b = await chromium.launch();
for (const [n, html] of Object.entries(out)) {
  const p = await b.newPage({ viewport: { width: 600, height: 240 }, deviceScaleFactor: 2 });
  await p.setContent(html); await p.waitForTimeout(300);
  await p.screenshot({ path: `public/img/email/${n}.jpg`, type: 'jpeg', quality: 86 });
  await p.close();
}
await b.close(); console.log('email art done');
