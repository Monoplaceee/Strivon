// The FULL plan page. Only reachable through a member's personal link (/api/waitlist?myplan=TOKEN),
// and only for the plan that member chose. Never indexed.
import { PLANS } from './plans-data.js';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = { calisthenics: 'calisthenics', gym: 'gym', weight_loss: 'weight_loss' };
export function planPage(key, name) {
  const p = PLANS.find((x) => x.key === KEY[key]); if (!p) return null;
  const list = (a) => `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const days = p.schedule.map((d) => `<section class="pl-day"><h3>${esc(d.day)}</h3><div class="pl-tw"><table><thead><tr><th scope="col">Exercise</th><th scope="col">Sets</th><th scope="col">Reps or time</th></tr></thead><tbody>${d.rows.map((r) => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div></section>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="color-scheme" content="dark"><title>Your ${esc(p.name)} | STRIVON</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap"><link rel="stylesheet" href="/css/plans.css"></head>
<body class="pl"><header class="pl-top"><div class="pl-wrap pl-bar"><a class="pl-brand" href="/">STRIVON</a></div></header>
<main class="pl-wrap pl-art"><p class="pl-kick">Your plan${name ? ', ' + esc(name) : ''}</p><h1>${esc(p.name)}</h1><p class="pl-lead">${esc(p.intro)}</p>
<dl class="pl-facts"><div><dt>Schedule</dt><dd>${esc(p.days)}</dd></div><div><dt>Session length</dt><dd>${esc(p.time)}</dd></div><div><dt>Level</dt><dd>${esc(p.level)}</dd></div><div><dt>You need</dt><dd>${esc(p.gear)}</dd></div></dl>
${p.care ? `<aside class="pl-care"><h2>Before you start</h2><p>${esc(p.care)}</p></aside>` : ''}
<h2>Your week</h2>${days}<h2>How to train</h2>${list(p.rules)}${p.food ? `<h2>Food basics</h2>${list(p.food)}` : ''}<h2>How to progress</h2>${list(p.progress)}
<p class="pl-small">This is your personal link. Please do not share it. General fitness guidance, not medical advice. Stop if something hurts and see a professional.</p></main></body></html>`;
}
