// Renders the app icons from the STRIVON logo geometry. Dev tool. Run: node scripts/icons.mjs
import { chromium } from 'playwright';
const G = `<path d="M32.6 13.6H20.6a5 5 0 0 0 0 10h6.8a5 5 0 0 1 0 10H14.6" fill="none" stroke="#F5F5F7" stroke-width="5.4"/><path d="M34 10.9h4.6v5.4H34z" fill="#F5F5F7"/>`;
const glyph = (s) => `<g transform="translate(24 24) scale(${s}) translate(-25.5 -24)"><g transform="translate(-1.2 0) skewX(-12) translate(5.2 0)">${G}</g></g>`;
const full = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#111318"/>${glyph(0.84)}</svg>`;
const tile = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="11" fill="#111318"/><rect x=".5" y=".5" width="47" height="47" rx="10.5" fill="none" stroke="#292D36"/>${glyph(1)}</svg>`;
const b = await chromium.launch();
async function out(svg, px, path, transparent) {
  const p = await b.newPage({ viewport: { width: px, height: px }, deviceScaleFactor: 1 });
  await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${px}px;height:${px}px}</style>${svg}`);
  await p.screenshot({ path, omitBackground: transparent }); await p.close();
}
for (const s of [180, 192, 512]) await out(full, s, `public/app/icons/icon-${s}.png`, false);
await out(tile, 168, 'public/app/icons/logo-email.png', true);
await b.close(); console.log('icons done');
