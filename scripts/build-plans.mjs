// Builds the public plan pages: /plans/ and one page per plan. Run by `npm run build`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { PLANS } from './plans-data.mjs';
const SITE = 'https://strivon.site';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
mkdirSync('public/plans', { recursive: true });

const head = (title, desc, path, extra = '') => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta name="color-scheme" content="dark"><meta name="theme-color" content="#080808">
<link rel="canonical" href="${SITE}${path}"><meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="article"><meta property="og:site_name" content="STRIVON"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${path}"><meta property="og:image" content="${SITE}/img/og-strivon.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/img/logo.svg"><link rel="icon" type="image/png" sizes="192x192" href="/app/icons/icon-192.png"><link rel="apple-touch-icon" href="/app/icons/icon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap"><link rel="stylesheet" href="/css/plans.css">${extra}</head>`;
const top = `<body class="pl"><a class="skip" href="#main">Skip to main content</a>
<header class="pl-top"><div class="pl-wrap pl-bar"><a class="pl-brand" href="/" aria-label="STRIVON home">STRIVON</a><nav aria-label="Main"><a href="/plans/">Plans</a><a class="pl-btn sm" href="/#apply">Apply for early access</a></nav></div></header>`;
const foot = `<footer class="pl-foot"><div class="pl-wrap"><p><strong>STRIVON</strong>. Built to progress.</p><nav aria-label="Legal"><a href="/legal/privacy-policy.html">Privacy Policy</a><a href="/legal/terms-of-service.html">Terms of Service</a><a href="/legal/cookie-policy.html">Cookie Policy</a><a href="/legal/refund-policy.html">Refund Policy</a><a href="mailto:contact@strivon.site">Contact</a></nav><p class="pl-small">General fitness guidance, not medical advice. Check with a doctor before starting a new exercise or diet plan.</p></div></footer></body></html>`;

for (const p of PLANS) {
  const path = `/plans/${p.slug}.html`;
  const ld = JSON.stringify([
    { '@context': 'https://schema.org', '@type': 'Article', headline: p.title.replace(' | STRIVON', ''), description: p.desc, author: { '@type': 'Organization', name: 'STRIVON' }, publisher: { '@type': 'Organization', name: 'STRIVON', url: SITE + '/' }, mainEntityOfPage: SITE + path, image: SITE + '/img/og-strivon.jpg', datePublished: '2026-12-13', dateModified: '2026-12-14' },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Plans', '/plans/'], [p.short, path]].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
  ]);
  const _days = p.schedule.map((d) => `<section class="pl-day"><h3>${esc(d.day)}</h3><div class="pl-tw"><table><thead><tr><th scope="col">Exercise</th><th scope="col">Sets</th><th scope="col">Reps or time</th></tr></thead><tbody>${d.rows.map((r) => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div></section>`).join('');
  const overview = (p) => `<ul class="pl-glance">${p.schedule.map((d) => `<li><strong>${esc(d.day)}</strong> <span>${d.rows.length} exercises</span></li>`).join('')}</ul>`;
  const list = (a) => `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const html = `${head(p.title, p.desc, path)}
${top}
<main id="main" class="pl-wrap pl-art">
<nav class="pl-crumb" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/plans/">Plans</a> / ${esc(p.short)}</nav>
<p class="pl-kick">${esc(p.tag)}</p>
<h1>${esc(p.name)}</h1>
<p class="pl-lead">${esc(p.intro)}</p>
<dl class="pl-facts"><div><dt>Schedule</dt><dd>${esc(p.days)}</dd></div><div><dt>Session length</dt><dd>${esc(p.time)}</dd></div><div><dt>Level</dt><dd>${esc(p.level)}</dd></div><div><dt>You need</dt><dd>${esc(p.gear)}</dd></div></dl>
<h2>Who this plan is for</h2>${list(p.who)}
<h2>Your week at a glance</h2>${overview(p)}
<p class="pl-lock">The full plan, with every exercise, set and rep, is sent to confirmed early-access members who choose this plan.</p>
${p.care ? `<aside class="pl-care"><h2>Before you start</h2><p>${esc(p.care)}</p></aside>` : ''}
<aside class="pl-cta"><h2>Get the full plan</h2><p>Apply for early access and choose this plan. Once you confirm your email you get the full plan with every exercise, set and rep, a founding-member discount when paid features launch, and an email the day the app opens.</p><a class="pl-btn" href="/?plan=${p.key}#apply">Apply for early access &rarr;</a></aside>
<h2>Questions</h2>${p.faq.map(([q, a]) => `<details class="pl-q"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
<p class="pl-small">This is general fitness guidance, not medical advice. Stop if something hurts and see a professional.</p>
</main>${foot.replace('</body></html>', `<script type="application/ld+json">${ld}</script></body></html>`)}`;
  writeFileSync(`public/plans/${p.slug}.html`, html);
}

const cards = PLANS.map((p) => `<a class="pl-card" href="/plans/${p.slug}.html"><span class="pl-kick">${esc(p.tag)}</span><h2>${esc(p.name)}</h2><p>${esc(p.intro)}</p><ul><li>${esc(p.days)}</li><li>${esc(p.time)}</li><li>${esc(p.level)}</li></ul><span class="pl-more">See the plan &rarr;</span></a>`).join('');
const idxLd = JSON.stringify([
  { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'STRIVON workout plans', url: SITE + '/plans/', isPartOf: { '@type': 'WebSite', name: 'STRIVON', url: SITE + '/' }, mainEntity: { '@type': 'ItemList', itemListElement: PLANS.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: `${SITE}/plans/${p.slug}.html` })) } },
  { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Plans', '/plans/']].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) }
]);
const idxDesc = 'Three structured workout plans, the same for everyone: calisthenics, gym and weight loss. See each week at a glance, then apply for early access to get the full plan.';
writeFileSync('public/plans/index.html', `${head('Workout Plans: Calisthenics, Gym and Weight Loss | STRIVON', idxDesc, '/plans/')}
${top}
<main id="main" class="pl-wrap pl-art"><p class="pl-kick">Choose your plan</p><h1>Three plans. Pick the one that fits you.</h1><p class="pl-lead">Every plan is the same for everyone. Choose one, apply for early access and confirm your email to get the full plan.</p><div class="pl-cards">${cards}</div>
<aside class="pl-cta"><h2>Join the early-access list</h2><p>Confirmed members get a founding-member discount when paid features launch and an email on release day.</p><a class="pl-btn" href="/#apply">Apply for early access &rarr;</a></aside></main>${foot.replace('</body></html>', `<script type="application/ld+json">${idxLd}</script></body></html>`)}`);
console.log('plan pages built');
