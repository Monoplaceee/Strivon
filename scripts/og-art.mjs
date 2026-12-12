// Renders the link-preview image (1200x630) shown when the site is pasted in WhatsApp, iMessage, Telegram, X, etc.
// Dev tool. Run: node scripts/og-art.mjs  -> public/img/og-strivon.jpg
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const img = (n) => 'data:image/webp;base64,' + readFileSync(`public/img/app/${n}.webp`).toString('base64');
const TAB = process.env.TAB || '#F5F5F7';
const logo = (s) => `<svg viewBox="0 0 48 48" width="${s}" height="${s}"><rect width="48" height="48" rx="11" fill="#111318"/><rect x=".5" y=".5" width="47" height="47" rx="10.5" fill="none" stroke="#2c3038"/><g transform="translate(-1.2 0) skewX(-12) translate(5.2 0)"><path d="M32.6 13.6H20.6a5 5 0 0 0 0 10h6.8a5 5 0 0 1 0 10H14.6" fill="none" stroke="#F5F5F7" stroke-width="5.4"/><path d="M34 10.9h4.6v5.4H34z" fill="${TAB}"/></g></svg>`;
const html = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#080808;font-family:Inter,system-ui,Arial,sans-serif;color:#fff;position:relative;overflow:hidden}
.grid{position:absolute;inset:0;background-image:linear-gradient(#1b1b1b 1px,transparent 1px),linear-gradient(90deg,#1b1b1b 1px,transparent 1px);background-size:80px 80px;-webkit-mask-image:radial-gradient(60% 90% at 75% 45%,#000,transparent 85%)}
.glow{position:absolute;right:-80px;top:-60px;width:760px;height:760px;background:radial-gradient(closest-side,rgba(255,255,255,.13),transparent)}
.brand{position:absolute;left:72px;top:64px;display:flex;align-items:center;gap:22px}.brand b{font-size:34px;letter-spacing:.36em;font-weight:800}
h1{position:absolute;left:72px;top:172px;margin:0;font-size:100px;line-height:.95;font-weight:900;letter-spacing:-.035em;text-transform:uppercase;width:640px}
.sub{position:absolute;left:72px;bottom:112px;font-size:22px;letter-spacing:.2em;color:#a0a0a0;font-weight:700;display:flex;align-items:center;gap:16px}.sub::before{content:'';width:44px;height:3px;background:#fff}
.url{position:absolute;left:72px;bottom:56px;font-size:26px;font-weight:700;color:#fff;letter-spacing:.04em}
.ph{position:absolute;width:300px;border:2px solid #343434;border-radius:46px;padding:10px;background:#0d0d0d;box-shadow:0 40px 90px -20px #000;overflow:hidden}.ph img{width:100%;display:block;border-radius:36px}
.bar{position:absolute;left:0;right:0;bottom:0;height:5px;background:linear-gradient(90deg,transparent,#fff,transparent);opacity:.4}
</style><div class="grid"></div><div class="glow"></div>
<div class="brand">${logo(84)}<b>STRIVON</b></div>
<h1>Build your stronger self.</h1>
<div class="sub">TRAINING · PROGRESS · PERFORMANCE</div><div class="url">strivon.site</div>
<div class="ph" style="left:760px;top:70px;height:640px"><img src="${img('home')}"></div>
<div class="ph" style="left:1010px;top:150px;height:640px;opacity:.75"><img src="${img('progress')}"></div>
<div class="bar"></div>`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await p.setContent(html); await p.waitForTimeout(400);
await p.screenshot({ path: process.env.OUT || 'public/img/og-strivon.jpg', type: 'jpeg', quality: 88 });
await b.close(); console.log('og image done');
