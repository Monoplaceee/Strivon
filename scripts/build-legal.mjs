// Turns legal/*.md into accessible HTML pages in public/legal/. Runs automatically on every Vercel build.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { marked } from 'marked';

const pages = {
  'privacy-policy': 'Privacy Policy', 'terms-of-service': 'Terms of Service',
  'refund-policy': 'Refund Policy', 'cookie-policy': 'Cookie Policy'
};
mkdirSync('public/legal', { recursive: true });
const nav = Object.entries(pages).map(([f, t]) => `<a href="/legal/${f}.html">${t}</a>`).join(' ');
for (const file of readdirSync('legal').filter(f => f.endsWith('.md'))) {
  const slug = file.replace(/\.md$/, '');
  const md = readFileSync(`legal/${file}`, 'utf8');
  const title = pages[slug] || slug;
  const body = marked.parse(md);
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><link rel="stylesheet" href="/css/app.css"></head>
<body><a class="skip" href="#main">Skip to content</a>
<header class="site"><a class="brand" href="/">STRIVON</a><nav aria-label="Legal pages">${nav}</nav></header>
<main id="main" class="doc">${body}</main>
<footer class="site"><button type="button" class="linkish" data-cookie-settings>Cookie settings</button></footer>
<script src="/js/cookie-consent.js" defer></script></body></html>`;
  writeFileSync(`public/legal/${slug}.html`, html);
}
console.log('legal pages built');
