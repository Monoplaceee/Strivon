// Generates the public STRIVON landing page (public/index.html). No inline styles or scripts anywhere (strict CSP).
// Styles: public/css/landing.css. Behaviour: public/js/landing.js (nav, scroll reveal, product showcase) and early-access.js.
import { writeFileSync } from 'node:fs';

const TITLE = 'STRIVON | AI Workout Planner & Fitness Coach App';
const DESC = 'STRIVON builds a workout and meal plan around your body, equipment and week. Track progress, log food and train with an AI coach. Apply for early access.';
const CONTACT = 'mailto:contact@strivon.site';

const ico = (d) => `<svg class="ic" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ARROW = '<svg class="arr" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4"/></svg>';
const IC = {
  plan: ico('<path d="M3 15v10M8 11v18M32 11v18M37 15v10M8 20h24"/>'),
  lib: ico('<path d="M20 6L5 13l15 7 15-7z"/><path d="M5 20l15 7 15-7M5 27l15 7 15-7"/>'),
  prog: ico('<path d="M4 30l9-10 7 6 14-17"/><path d="M26 9h8v8"/>'),
  stat: ico('<path d="M5 34V24h6v10M17 34V16h6v18M29 34V6h6v28"/>'),
  food: ico('<path d="M20 12c-3-3-11-2-11 7 0 8 5 15 9 15 1 0 1.5-.5 2-.5s1 .5 2 .5c4 0 9-7 9-15 0-9-8-10-11-7z"/><path d="M20 12c0-3 1-6 4-8"/>'),
  tape: ico('<rect x="4" y="13" width="32" height="14" rx="2"/><path d="M10 13v6M16 13v4M22 13v6M28 13v4"/>')
};

const img = (name, alt, cls = '', lazy = true) =>
  `<img class="${cls}" src="/img/app/${name}.webp?v=3" width="600" height="1298" alt="${alt}"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async">`;
const phone = (name, alt, cls = '', lazy = true) => `<div class="ph ${cls}">${img(name, alt, '', lazy)}</div>`;

const SHOW = [
  ['home', 'Home', 'Your next workout, first.', 'Home puts today’s session front and centre, with your week, daily targets and what to do next in one place.', 'The STRIVON home screen showing today’s workout and the week so far'],
  ['workout', 'Training', 'Every set, planned.', 'Open a workout to see each exercise with sets, reps, rest and effort. Start it, log as you go, and shorten the session when time is tight.', 'A STRIVON workout with exercises, sets, reps and rest'],
  ['nutrition', 'Nutrition', 'Targets and a simple food log.', 'Daily calorie and macro targets estimated from your profile, a meal plan, water tracking and a searchable food log.', 'The STRIVON nutrition screen with calorie and macro targets'],
  ['progress', 'Progress', 'See the work add up.', 'A consistency map, personal records and training trends over the range you choose, built from what you actually logged.', 'The STRIVON progress screen with a consistency map and training stats'],
  ['coach', 'Coach', 'Ask, with your plan in view.', 'The coach works from your goal, schedule, equipment and logged workouts, so questions about training, food or recovery start from your data.', 'The STRIVON coach screen with suggested questions']
];

const FAQ = [
  ['What is STRIVON?', 'STRIVON is a fitness web app that builds a personalized workout plan and meal plan around your goal, schedule and equipment, then tracks your training, food and progress in one place. It also includes an AI coach that answers using your plan and logged workouts.'],
  ['Is STRIVON an AI workout planner?', 'Yes. Training plans are built by AI from your goal, experience level, available equipment and weekly schedule. You can swap an exercise or switch a session to a shorter version when time is tight.'],
  ['Can I track nutrition and food with STRIVON?', 'Yes. STRIVON estimates daily calorie and macro targets from your profile and includes a searchable food log, water tracking and a meal photo scan to speed up logging.'],
  ['Does STRIVON have an exercise library?', 'Yes. Exercises come with clear instructions, and selected movements have a rotatable 3D demonstration with the working muscles highlighted.'],
  ['Is STRIVON available now?', 'STRIVON is in early access. Apply on this page, choose a plan and confirm your email. Early access lasts 7 days, then you choose a paid plan to keep your account.'],
  ['Is STRIVON medical advice?', 'No. STRIVON gives general fitness guidance only. Talk to a doctor before starting a new training or nutrition programme, and stop if something hurts.']
];
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FAQ_HTML = `<section class="faq" id="faq" aria-labelledby="h-faq"><div class="wrap faq-in"><header class="sec-head rv"><p class="kick">Questions</p><h2 id="h-faq">About STRIVON.</h2></header><div class="faq-list rv">${FAQ.map(([q, a]) => `<details class="faq-q"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></div></section>
`;

export function buildLanding({ SITE, MARK, outFile = 'public/index.html' }) {
  const LD = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': `${SITE}/#org`, name: 'STRIVON', url: `${SITE}/`, logo: { '@type': 'ImageObject', url: `${SITE}/app/icons/icon-512.png`, width: 512, height: 512 }, image: `${SITE}/img/og-strivon.jpg`, description: 'STRIVON is a fitness platform with AI-built workout plans, nutrition tracking and progress tracking.', email: 'contact@strivon.site', contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: 'contact@strivon.site' } },
      { '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: 'STRIVON', description: DESC, inLanguage: 'en', publisher: { '@id': `${SITE}/#org` } },
      { '@type': 'WebPage', '@id': `${SITE}/#webpage`, url: `${SITE}/`, name: TITLE, description: DESC, isPartOf: { '@id': `${SITE}/#website` }, about: { '@id': `${SITE}/#app` }, primaryImageOfPage: { '@type': 'ImageObject', url: `${SITE}/img/og-strivon.jpg` }, inLanguage: 'en' },
      { '@type': 'WebApplication', '@id': `${SITE}/#app`, name: 'STRIVON', url: `${SITE}/`, description: DESC, applicationCategory: 'HealthApplication', operatingSystem: 'Web', browserRequirements: 'Requires JavaScript and a modern browser', image: `${SITE}/img/og-strivon.jpg`, publisher: { '@id': `${SITE}/#org` }, featureList: ['AI-generated personalized workout plans', 'Custom training programs', 'Exercise library with instructions and 3D demonstrations', 'Nutrition tracking with calorie and macro targets', 'Meal photo scan for food logging', 'Fitness progress tracking, personal records and streaks', 'AI fitness coach that uses your plan and logged workouts'] },
      { '@type': 'FAQPage', '@id': `${SITE}/#faq`, mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
    ]
  });
  const brand = `<a class="brand" href="/" aria-label="STRIVON home"><span class="mark">${MARK.replace(/^<span[^>]*>|<\/span>$/g, '')}</span><span class="word">STRIVON</span></a>`;

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${TITLE}</title><meta name="description" content="${DESC}"><meta name="color-scheme" content="dark"><meta name="theme-color" content="#080808">
<meta property="og:type" content="website"><meta property="og:site_name" content="STRIVON"><meta property="og:title" content="${TITLE}"><meta property="og:description" content="${DESC}"><meta property="og:url" content="${SITE}/"><meta property="og:image" content="${SITE}/img/og-strivon.jpg"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="STRIVON: Build your stronger self. Training, progress and performance in one app.">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${TITLE}"><meta name="twitter:description" content="${DESC}"><meta name="twitter:image" content="${SITE}/img/og-strivon.jpg">
<meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${SITE}/">
<link rel="icon" type="image/svg+xml" href="/img/logo.svg"><link rel="icon" type="image/png" sizes="192x192" href="/app/icons/icon-192.png"><link rel="apple-touch-icon" href="/app/icons/icon-180.png"><link rel="manifest" href="/app/manifest.webmanifest">
<meta name="msvalidate.01" content="DEBAE18C74FBC8481CC6AFD438D0DFDB">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap"><link rel="stylesheet" href="/css/landing.css">
<script src="/js/landing.js"></script><script type="application/ld+json">${LD}</script></head>
<body class="lp">
<a class="skip" href="#main">Skip to main content</a>
<header class="top" id="top"><div class="wrap bar">${brand}
<nav class="nav" id="nav" aria-label="Main"><a href="#features">Features</a><a href="#how">How it works</a><a href="#about">About</a><a href="/plans/">Plans</a><a class="nav-in" href="/login.html" data-auth="out">Sign in</a><a class="nav-in" href="/app/" data-auth="in" hidden>Open STRIVON</a></nav>
<div class="acts"><a class="link-in" href="/login.html" data-auth="out">Sign in</a><a class="btn solid sm" href="/signup.html" data-auth="out">Get started</a><a class="btn solid sm" href="/app/" data-auth="in" hidden>Open STRIVON</a>
<button class="burger" type="button" aria-label="Menu" aria-expanded="false" aria-controls="nav"><span></span><span></span></button></div></div></header>

<main id="main">
<section class="hero" aria-labelledby="h-hero"><div class="wrap hero-grid">
<div class="hero-copy">
<p class="kick rise">Training &middot; Progress &middot; Performance</p>
<h1 id="h-hero" class="rise"><span>Build your</span> <span>stronger</span> <span>self.</span></h1>
<p class="lead rise">Your training, progress and performance. Everything you need to move forward, in one place.</p>
<div class="cta rise"><a class="btn solid big" href="/signup.html" data-auth="out">Get started ${ARROW}</a><a class="btn solid big" href="/app/" data-auth="in" hidden>Open STRIVON ${ARROW}</a><a class="btn line big" href="#features">Explore STRIVON</a></div>
<ul class="hero-meta rise" aria-label="What is inside"><li>Training plans</li><li>Exercise library</li><li>Progress analytics</li><li>Nutrition</li></ul>
</div>
<div class="hero-vis" aria-hidden="false">${phone('progress', 'The STRIVON progress screen with a consistency map and training stats', 'ph-back', false)}${phone('home', 'The STRIVON home screen showing today’s workout and the week so far', 'ph-front', false)}<span class="vis-line" aria-hidden="true"></span></div>
</div></section>

<section class="intro" aria-labelledby="h-intro"><div class="wrap intro-grid">
<h2 id="h-intro" class="rv"><span>Your training.</span><span>Your progress.</span><span class="hot">Your STRIVON.</span></h2>
<div class="intro-copy rv"><p>STRIVON is an AI workout planner and fitness coach that turns scattered training into one clear routine. You set a goal, get a personalized workout plan built around your week and your equipment, and log each session as you go.</p><p>Alongside training it handles nutrition tracking and body measurements, so fitness progress lives in one place: how consistent you have been, what you have lifted and where you are improving. No noise, just what moves you forward.</p></div>
</div></section>

<section class="feat" id="features" aria-labelledby="h-feat"><div class="wrap">
<header class="sec-head rv"><p class="kick">Features</p><h2 id="h-feat">Built around how you actually train.</h2></header>
<div class="bento">
<article class="cell c-plan rv"><div class="cell-txt">${IC.plan}<h3>Personalized training</h3><p>Plans structured around your goal, experience level, schedule and the equipment you have. Swap an exercise, or switch to a shorter version when time is tight.</p></div>${phone('workouts', 'A STRIVON weekly training plan', 'ph-crop')}</article>
<article class="cell c-lib rv"><div class="cell-txt">${IC.lib}<h3>Exercise library</h3><p>Clear instructions for every exercise, with a rotatable 3D demonstration and highlighted working muscles on selected movements, plus a 3D anatomy explorer.</p></div><ul class="chips" aria-label="Muscle groups"><li>Chest</li><li>Back</li><li>Shoulders</li><li>Arms</li><li>Core</li><li>Legs</li></ul></article>
<article class="cell c-prog rv"><div class="cell-txt">${IC.prog}<h3>Progress tracking</h3><p>Log every set. Keep your streak, a consistency map and your personal records in one place.</p></div><div class="mini-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></article>
<article class="cell c-stat rv"><div class="cell-txt">${IC.stat}<h3>Performance analytics</h3><p>Training volume, time and strength trends across a week, a month, three months or all time.</p></div>${phone('progress', 'STRIVON training statistics', 'ph-crop')}</article>
<article class="cell c-food rv"><div class="cell-txt">${IC.food}<h3>Nutrition tracking</h3><p>Daily calorie and macro targets estimated from your profile, a searchable food log, meal photo scan and water tracking.</p></div>${phone('nutrition', 'STRIVON nutrition targets and water tracking', 'ph-crop')}</article>
<article class="cell c-body rv"><div class="cell-txt">${IC.tape}<h3>Measurements</h3><p>Record bodyweight and body measurements, then watch how they change over time.</p></div></article>
</div></div></section>

<section class="show" id="product" aria-labelledby="h-show"><div class="wrap show-grid">
<div class="show-copy"><p class="kick rv">The product</p><h2 id="h-show" class="rv">See STRIVON in use.</h2>
<div class="tabs" role="tablist" aria-label="App screens">
${SHOW.map((s, i) => `<button class="tab${i === 0 ? ' on' : ''}" type="button" role="tab" id="tab-${s[0]}" aria-selected="${i === 0}" aria-controls="shot-${s[0]}" data-i="${i}"><span class="tab-n">0${i + 1}</span><span class="tab-b"><strong>${s[1]}</strong><em>${s[2]}</em><span class="tab-d">${s[3]}</span></span><span class="tab-bar" aria-hidden="true"></span></button>`).join('\n')}
</div></div>
<div class="show-vis rv"><div class="show-ph ph" role="tabpanel" aria-live="polite">${SHOW.map((s, i) => `<img class="${i === 0 ? 'on' : ''}" id="shot-${s[0]}" src="/img/app/${s[0]}.webp?v=3" width="600" height="1298" alt="${s[4]}" loading="lazy" decoding="async">`).join('')}</div></div>
</div></section>

<section class="how" id="how" aria-labelledby="h-how"><div class="wrap">
<header class="sec-head rv"><p class="kick">How it works</p><h2 id="h-how">Three steps. Then keep moving.</h2></header>
<ol class="steps">
<li class="step rv"><span class="num" aria-hidden="true">01</span><h3><span class="sr">Step 01: </span>Define your goals</h3><p>Set your training objectives and preferences.</p></li>
<li class="step rv"><span class="num" aria-hidden="true">02</span><h3><span class="sr">Step 02: </span>Build your routine</h3><p>Organize your training around your goals.</p></li>
<li class="step rv"><span class="num" aria-hidden="true">03</span><h3><span class="sr">Step 03: </span>Track your progress</h3><p>Monitor your consistency and performance.</p></li>
</ol></div></section>

<section class="why" id="about" aria-labelledby="h-why"><div class="wrap why-grid">
<div class="why-img rv"><img src="/img/hero.jpg" width="1272" height="1020" alt="Athlete in a black tank top in a gym, beside a wall sign reading Discipline builds freedom" loading="lazy" decoding="async"></div>
<div class="why-copy"><p class="kick rv">Why STRIVON</p><h2 id="h-why" class="rv">Less guesswork.<br><span class="hot">More progress.</span></h2>
<p class="why-lead rv">Training works when it is structured, written down and repeated. STRIVON keeps all three in one place, so you spend your energy on the work.</p>
<ul class="why-list">
<li class="rv"><strong>Structured training</strong><span>A plan with a clear order, not a pile of exercises.</span></li>
<li class="rv"><strong>Better organization</strong><span>Workouts, food, water and sleep in one app.</span></li>
<li class="rv"><strong>Consistency</strong><span>Streaks and a consistency map show whether you showed up.</span></li>
<li class="rv"><strong>Meaningful progress</strong><span>Personal records and trends based on what you logged.</span></li>
<li class="rv"><strong>Performance tracking</strong><span>Volume, time and strength over the range you choose.</span></li>
</ul></div>
</div></section>

${FAQ_HTML}
<section class="apply" id="apply" aria-labelledby="h-apply"><div class="wrap apply-in">
<p class="kick rv">Early access</p>
<h2 id="h-apply" class="rv">Get in early.<br><span class="hot">Pick your plan.</span></h2>
<p class="apply-lead rv">Apply for early access, choose the plan that fits your goal, and confirm your email. Confirmed members get the full plan they chose, a founding-member discount when paid features launch, and an email the moment STRIVON opens. Early access lasts 7 days, then you choose a paid plan to keep your account. Every plan is the same for everyone.</p>
<form class="apply-form rv" id="apply-form" novalidate>
<fieldset class="apply-plans"><legend>Choose your plan</legend>
<label class="plan-opt"><input type="radio" name="plan" value="calisthenics"><span class="plan-card"><b>Calisthenics</b><small>Bodyweight strength, 4 days a week</small></span></label>
<label class="plan-opt"><input type="radio" name="plan" value="gym"><span class="plan-card"><b>Gym</b><small>Upper/lower split, 4 days a week</small></span></label>
<label class="plan-opt"><input type="radio" name="plan" value="weight_loss"><span class="plan-card"><b>Weight loss</b><small>Strength, walking and food basics</small></span></label>
<p class="plan-links"><a href="/plans/calisthenics.html">About the Calisthenics plan</a><a href="/plans/gym.html">About the Gym plan</a><a href="/plans/weight-loss.html">About the Weight loss plan</a></p>
</fieldset>
<div class="apply-row"><div class="fld"><label for="ap-name">Your name</label><input id="ap-name" name="name" type="text" autocomplete="given-name" maxlength="60" required placeholder="First name"></div>
<div class="fld"><label for="ap-email">Email</label><input id="ap-email" name="email" type="email" autocomplete="email" maxlength="254" required placeholder="you@example.com"></div></div>
<label class="apply-consent"><input id="ap-consent" type="checkbox" name="consent" required><span>I agree to get emails about my STRIVON early access, including a launch notice. I can unsubscribe any time. See the <a href="/legal/privacy-policy.html">Privacy Policy</a>.</span></label>
<button class="btn solid big" id="ap-go" type="submit">Apply for early access ${ARROW}</button>
<p class="access-msg" id="ap-msg" role="status" aria-live="polite"></p>
</form></div></section>

<section class="final" id="start" aria-labelledby="h-final"><div class="wrap final-in">
<h2 id="h-final" class="rv">Your progress<br><span class="hot">starts here.</span></h2>
<p class="rv">Build your routine. Stay consistent. Keep moving forward.</p>
<div class="cta rv"><a class="btn solid big" href="/signup.html" data-auth="out">Get started ${ARROW}</a><a class="btn solid big" href="/app/" data-auth="in" hidden>Open STRIVON ${ARROW}</a></div>
<form class="access rv" id="early-access" action="/api/early-access" method="post" novalidate><label for="ea-code">Early-access code</label><div class="access-row"><input id="ea-code" name="code" type="password" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Enter your code" required maxlength="64"><button class="btn line" type="submit">Unlock</button></div><p class="access-msg" id="ea-msg" role="status" aria-live="polite"></p></form>
</div></section>
</main>

<footer class="foot"><div class="wrap foot-grid">
<div class="foot-brand">${brand}<p>Your training, progress and performance in one place. Built to progress.</p></div>
<nav class="foot-col" aria-label="Website"><h3>Website</h3><a href="#features">Features</a><a href="#how">How it works</a><a href="#about">About</a><a href="${CONTACT}">Contact</a></nav>
<nav class="foot-col" aria-label="Account"><h3>Account</h3><a href="/login.html">Sign in</a><a href="/signup.html">Get started</a></nav>
<nav class="foot-col" aria-label="Legal"><h3>Legal</h3><a href="/legal/privacy-policy.html">Privacy Policy</a><a href="/legal/terms-of-service.html">Terms of Service</a><a href="/legal/cookie-policy.html">Cookie Policy</a><a href="/legal/refund-policy.html">Refund Policy</a><button type="button" class="linkish" data-cookie-settings>Cookie settings</button></nav>
</div><div class="wrap foot-base"><p>&copy; ${new Date().getFullYear()} STRIVON. All rights reserved.</p><p class="sig">STRIVON. Built to progress.</p></div></footer>
<script src="/js/config.js"></script><script src="/js/supabase-lite.js"></script><script src="/js/util.js"></script><script src="/js/cookie-consent.js" defer></script><script src="/js/home.js" defer></script><script src="/js/early-access.js" defer></script><script src="/js/waitlist.js" defer></script></body></html>`;
  writeFileSync(outFile, html);
}
