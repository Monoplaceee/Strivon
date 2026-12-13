// Turns legal/*.md into accessible HTML pages in public/legal/. Runs automatically on every Vercel build.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { marked } from 'marked';

const pages = {
  'privacy-policy': 'Privacy Policy', 'terms-of-service': 'Terms of Service',
  'refund-policy': 'Refund Policy', 'cookie-policy': 'Cookie Policy'
};
mkdirSync('public/legal', { recursive: true });
const DESCS = {
  'privacy-policy': 'How STRIVON collects, uses and protects your data, and the rights you have over it.',
  'terms-of-service': 'The rules for using STRIVON: your account, health disclaimer, AI features, liability and how to reach us.',
  'refund-policy': 'STRIVON refund and cancellation rules, including what applies to any paid features.',
  'cookie-policy': 'The cookies and local storage STRIVON uses, why we use them, and how to control them.'
};
const nav = Object.entries(pages).map(([f, t]) => `<a href="/legal/${f}.html">${t}</a>`).join(' ');
for (const file of readdirSync('legal').filter(f => f.endsWith('.md'))) {
  const slug = file.replace(/\.md$/, '');
  const md = readFileSync(`legal/${file}`, 'utf8');
  const title = pages[slug] || slug;
  const body = marked.parse(md);
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | STRIVON</title><meta name="description" content="${DESCS[slug] || title}"><link rel="canonical" href="https://strivon.site/legal/${slug}.html"><meta property="og:type" content="website"><meta property="og:site_name" content="STRIVON"><meta property="og:title" content="${title} | STRIVON"><meta property="og:description" content="${DESCS[slug] || title}"><meta property="og:url" content="https://strivon.site/legal/${slug}.html"><meta property="og:image" content="https://strivon.site/img/og-strivon.jpg"><meta name="twitter:card" content="summary_large_image"><link rel="stylesheet" href="/css/app.css"></head>
<body><a class="skip" href="#main">Skip to content</a>
<header class="site"><a class="brand" href="/">STRIVON</a><nav aria-label="Legal pages">${nav}</nav></header>
<main id="main" class="doc">${body}</main>
<footer class="site"><button type="button" class="linkish" data-cookie-settings>Cookie settings</button></footer>
<script src="/js/cookie-consent.js" defer></script></body></html>`;
  writeFileSync(`public/legal/${slug}.html`, html);
}
console.log('legal pages built');
