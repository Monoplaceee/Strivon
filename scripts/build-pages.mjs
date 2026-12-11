// Generates the static HTML pages from small templates, so header/footer/skip-link stay identical everywhere.
import { writeFileSync, mkdirSync } from 'node:fs';
const SITE = 'https://forgeai.us.mw';
const DESC = 'A workout and meal plan built around your body, your equipment and your week. AI workouts, nutrition, progress and a coach in one app.';
const SOCIAL = `<meta name="description" content="${DESC}"><meta name="theme-color" content="#090A0C"><meta property="og:type" content="website"><meta property="og:site_name" content="STRIVON"><meta property="og:title" content="STRIVON: Train smarter. Build stronger."><meta property="og:description" content="${DESC}"><meta property="og:image" content="${SITE}/img/og-image.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="STRIVON logo and the words Train smarter. Build stronger."><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="STRIVON: Train smarter. Build stronger."><meta name="twitter:description" content="${DESC}"><meta name="twitter:image" content="${SITE}/img/og-image.png">`;
const head = (title, extra = '') => `<!doctype html>
<html lang="en"${extra}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | STRIVON</title><meta name="color-scheme" content="dark">${SOCIAL}<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600;700&display=swap"><link rel="stylesheet" href="/css/app.css"></head><body>
<a class="skip" href="#main">Skip to main content</a>
<header class="site"><a class="brand" href="/" aria-label="STRIVON home"><span class="mark logo"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true"><rect width="48" height="48" rx="11" fill="#111318"/><rect x=".5" y=".5" width="47" height="47" rx="10.5" fill="none" stroke="#292D36"/><g transform="translate(-1.2 0) skewX(-12) translate(5.2 0)"><path d="M32.6 13.6H20.6a5 5 0 0 0 0 10h6.8a5 5 0 0 1 0 10H14.6" fill="none" stroke="#F5F5F7" stroke-width="5.4"/><path d="M34 10.9h4.6v5.4H34z" fill="#E43B4F"/></g></svg></span><span class="word wm">STRIVON<i class="wm-tab" aria-hidden="true"></i></span></a>
<nav aria-label="Main"><a href="/">Home</a> <a href="/account.html">Account</a></nav></header>`;
const foot = (scripts) => `<footer class="site"><nav aria-label="Legal"><a href="/legal/privacy-policy.html">Privacy</a> <a href="/legal/terms-of-service.html">Terms</a> <a href="/legal/refund-policy.html">Refunds</a> <a href="/legal/cookie-policy.html">Cookies</a></nav>
<button type="button" class="linkish" data-cookie-settings>Cookie settings</button></footer>
<script src="/js/config.js"></script><script src="/js/supabase-lite.js"></script><script src="/js/util.js"></script><script src="/js/cookie-consent.js" defer></script>${scripts}</body></html>`;
const out = (p, html) => { mkdirSync(p.split('/').slice(0, -1).join('/') || '.', { recursive: true }); writeFileSync(p, html); };

/* ---------- First page (before sign-in) ---------- */
const MARK = head('x').match(/<span class="mark logo">[\s\S]*?<\/span>/)[0];
const MARK2 = MARK;
const ico = (d, extra = '') => `<svg class="lp-ic" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;
const I = {
  dumbbell: ico('<path d="M3 15v10M8 11v18M32 11v18M37 15v10M8 20h24M13 14v12M27 14v12"/>'),
  apple: ico('<path d="M20 12c-3-3-11-2-11 7 0 8 5 15 9 15 1 0 1.5-.5 2-.5s1 .5 2 .5c4 0 9-7 9-15 0-9-8-10-11-7z"/><path d="M20 12c0-3 1-6 4-8"/>'),
  bars: ico('<path d="M5 34V24h6v10M17 34V16h6v18M29 34V6h6v28"/><path d="M3 34h34"/>'),
  bolt: ico('<path d="M23 3L8 23h10l-2 14 15-21H21z"/>'),
  shield: ico('<path d="M20 4l13 5v9c0 9-6 15-13 18-7-3-13-9-13-18V9z"/><path d="M14 20l4 4 8-8"/>'),
  person: ico('<circle cx="20" cy="13" r="6.5"/><path d="M7 35c1-8 6-12 13-12s12 4 13 12z"/>')
};
const ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4"/></svg>';
const card = (ic, t, d) => `<div class="lp-card">${I[ic]}<h3>${t}</h3><p>${d}</p></div>`;
const faq = (q, a) => `<details><summary>${q}</summary><p>${a}</p></details>`;
const LD = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'STRIVON', url: `${SITE}/`, description: DESC, applicationCategory: 'HealthApplication', operatingSystem: 'Web', image: `${SITE}/img/og-image.png`, featureList: ['AI workout plans', 'Meal ideas and food log', 'Meal photo scan', 'Progress tracking and streaks', 'AI coach'] });
const lpHead = head('AI Workout Planner & Fitness Coach').split('<a class="skip"')[0].replace('</head>', `<meta name="msvalidate.01" content="DEBAE18C74FBC8481CC6AFD438D0DFDB"><link rel="canonical" href="${SITE}/"><script type="application/ld+json">${LD}</script><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"><link rel="stylesheet" href="/css/landing.css"></head>`).replace('<body>', '<body class="lp">');
out('public/index.html', lpHead + `<a class="skip" href="#main">Skip to main content</a>
<header class="lp-top"><div class="lp-wrap"><a class="lp-brand" href="/" aria-label="STRIVON home">${MARK}<span class="word wm">STRIVON<i class="wm-tab" aria-hidden="true"></i></span></a>
<nav class="lp-nav" aria-label="Main"><a href="#features">Features</a><a href="#how">How it works</a><a href="#faq">FAQ</a></nav>
<div class="lp-cta"><a class="lp-btn is-primary" href="#early-access">Early access</a></div></div></header>
<main id="main">
<section class="lp-hero"><img class="lp-hero-img" src="/img/hero.jpg" alt="Athlete in a black tank top in a gym, beside a wall sign reading Discipline builds freedom" width="1272" height="1020" fetchpriority="high"><div class="lp-wrap">
<span class="lp-pill"><b>New name.</b> Coming soon</span>
<h1><span>Train smarter.</span><span class="is-orange">Build stronger.</span></h1>
<p class="lp-lead">FORGE AI is now <b>STRIVON</b>. The new app is coming soon: personalized AI workout plans, exercise education, 3D anatomy and performance tracking in one platform.</p>
<p class="lp-saved">${I.shield}<span><b>Already have an account?</b> Your profile, workouts, progress and food log are saved. Everything will be waiting for you in the new app.</span></p>
<form class="lp-access" id="early-access" action="/api/early-access" method="post" novalidate><label for="ea-code">Early access</label><div class="lp-access-row"><input id="ea-code" name="code" type="password" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Enter your access code" required maxlength="64"><button class="lp-btn is-primary is-big" type="submit">Unlock ${ARROW}</button></div><p class="lp-access-msg" id="ea-msg" role="status" aria-live="polite"></p></form>
<div class="lp-feats" id="features">${card('dumbbell', 'AI-Powered Workouts', 'Custom plans built around your goal, equipment and week.')}${card('apple', 'Nutrition Guidance', 'Meal ideas, a food log and a photo scan for your meals.')}${card('bars', 'Track Your Progress', 'Records, streaks and clear charts of what you did.')}${card('bolt', 'Reach Your Goals', 'A coach that knows your plan and helps you stay on it.')}</div>
</div></section>
<section class="lp-how" id="how"><div class="lp-wrap"><div><span class="lp-kick">How it works</span><h2>Get started in <span class="is-orange is-nowrap">3 simple steps.</span></h2><p class="lp-sub">Your journey to a healthier, stronger you is just a few clicks away.</p></div>
<ol class="lp-steps"><li class="lp-step" data-n="1">${I.person}<h3>Tell us about yourself</h3><p>Share your goals, fitness level and preferences.</p></li><li class="lp-step" data-n="2">${I.bolt}<h3>Get your personalized plan</h3><p>Our AI builds a plan around you, not a template.</p></li><li class="lp-step" data-n="3">${I.bars}<h3>Train, track and improve</h3><p>Follow your plan and watch your progress grow.</p></li></ol></div></section>
<section class="lp-faq" id="faq"><div class="lp-wrap"><span class="lp-kick">Questions</span><h2>Good to know</h2>
${faq('What happened to FORGE AI?', 'FORGE AI is now called STRIVON. Same app and same team, with a new name and a new look. The new app opens soon.')}
${faq('Is my data still there?', 'Yes. Every account, profile, workout, progress entry and food log is saved and carries over to STRIVON. You will not need to sign up again.')}
${faq('When can I use STRIVON?', 'Very soon. Right now only people with an early-access code can open the app.')}
${faq('Do I need a gym or equipment?', 'No. You choose what you have, from nothing at all to a full gym, and your plan is built from that.')}
${faq('Is the plan written by a person?', 'Your plan is created by AI from your answers. It is general fitness guidance and not medical advice, so check with a doctor first if you have a health condition or an injury.')}
${faq('What happens to my data?', 'Your account data is stored securely and is only visible to you. You can export it or delete your account whenever you like. See the Privacy Policy for details.')}
${faq('How old do I have to be?', 'You must be at least 15 years old to create an account.')}</div></section>
<div class="lp-wrap"><section class="lp-banner"><img src="/img/cta.jpg" alt="Dumbbell and black shaker bottle on a gym floor" width="1016" height="376" loading="lazy"><div><h2>STRIVON is <span class="is-orange">coming soon.</span></h2><p>Train smarter. Build stronger. Your data is saved and ready for the new app.</p><a class="lp-btn is-primary is-big" href="#early-access">I have an access code ${ARROW}</a></div></section></div>
</main>
<footer class="lp-foot"><div class="lp-wrap"><a class="lp-brand" href="/" aria-label="STRIVON home">${MARK2}<span class="word wm">STRIVON<i class="wm-tab" aria-hidden="true"></i></span></a>
<nav aria-label="Footer"><a href="#features">Features</a><a href="#how">How it works</a><a href="#faq">FAQ</a><a href="/legal/privacy-policy.html">Privacy</a><a href="/legal/terms-of-service.html">Terms</a><a href="/legal/cookie-policy.html">Cookies</a></nav>
<button type="button" data-cookie-settings>Cookie settings</button></div></footer>
<script src="/js/config.js"></script><script src="/js/supabase-lite.js"></script><script src="/js/util.js"></script><script src="/js/cookie-consent.js" defer></script><script src="/js/home.js" defer></script><script src="/js/early-access.js" defer></script></body></html>`);

out('public/404.html', head('Page not found') + `
<main id="main" class="notfound"><p class="code" aria-hidden="true">404</p><h1>This page could not be found</h1>
<p class="muted">It may have moved, or you may not have access to it.</p>
<div class="row center"><a class="btn primary" href="/">Go to the home page</a><a class="btn" href="/login.html">Sign in</a></div></main>` + foot(''));

/* Shown on the OLD FORGE AI address (forgeai.us.mw): middleware.js rewrites every page there to this one. */
out('public/ended.html', head('This app has ended').replace('<meta name="color-scheme"', '<meta name="robots" content="noindex,nofollow"><meta name="color-scheme"').replace(/<nav aria-label="Main">[\s\S]*?<\/nav>/, '') + `
<main id="main" class="notfound"><p class="code" aria-hidden="true" style="font-size:clamp(2.4rem,10vw,4.5rem)">Coming soon</p><h1>FORGE AI has ended</h1>
<p class="muted">This app is now <b>STRIVON</b>. The new app is coming soon and your saved data will be there.</p>
<p class="muted">For questions about your account or your data, please contact the owner.</p>
<div class="row center"><a class="btn primary" href="mailto:Monoplaceee@gmail.com">Contact the owner</a></div>
<p class="muted small">Monoplaceee@gmail.com</p></main>
<footer class="site"><p class="muted small">&copy; STRIVON</p></footer></body></html>`);

out('public/login.html', head('Sign in') + `
<main id="main" class="narrow"><h1>Sign in</h1>
<p id="resume" class="muted" role="status" hidden>Signing you back in...</p>
<form id="f" class="card stack" novalidate>
<div role="alert" id="msg" class="err"></div>
<div><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" required></div>
<div><label for="pw">Password</label><input id="pw" name="password" type="password" autocomplete="current-password" required></div>
<label class="check" for="keep"><input id="keep" type="checkbox" checked><span>Keep me signed in on this device</span></label>
<button class="btn primary" type="submit" id="go">Sign in</button>
<p><a href="/forgot.html">Forgot your password?</a></p>
</form><p>New here? <a href="/signup.html">Create an account</a></p></main>` + foot('<script src="/js/login.js" defer></script>'));

out('public/signup.html', head('Create account') + `
<main id="main" class="narrow"><h1>Create your account</h1>
<form id="f" class="card stack" novalidate>
<div role="alert" id="msg" class="err"></div>
<div><label for="name">Name (optional)</label><input id="name" type="text" autocomplete="nickname" maxlength="20"></div>
<div><label for="email">Email</label><input id="email" type="email" autocomplete="email" required></div>
<div><label for="dob">Date of birth</label><input id="dob" type="date" autocomplete="bday" required aria-describedby="dob-h"><p class="hint" id="dob-h">Used once to confirm you are old enough. We do not store it.</p></div>
<div><label for="pw">Password</label><input id="pw" type="password" autocomplete="new-password" required aria-describedby="pw-h pw-label">
<div class="meter" aria-hidden="true"><i id="meter"></i></div><p class="hint" id="pw-label" aria-live="polite"></p>
<ul class="reqs" id="pw-h" aria-label="Password requirements"></ul></div>
<div><label for="pw2">Repeat password</label><input id="pw2" type="password" autocomplete="new-password" required></div>
<label class="check" for="terms"><input id="terms" type="checkbox" required><span>I have read and accept the <a href="/legal/terms-of-service.html" target="_blank" rel="noopener">Terms of Service<span class="sr-only"> (opens in a new tab)</span></a> and the <a href="/legal/privacy-policy.html" target="_blank" rel="noopener">Privacy Policy<span class="sr-only"> (opens in a new tab)</span></a>. (Required)</span></label>
<label class="check" for="mk"><input id="mk" type="checkbox"><span>Send me occasional product news by email. (Optional. You can unsubscribe with one click at any time.)</span></label>
<button class="btn primary" type="submit" id="go">Create account</button>
</form><p>Already have an account? <a href="/login.html">Sign in</a></p></main>` + foot('<script src="/js/password.js"></script><script src="/js/signup.js" defer></script>'));

out('public/forgot.html', head('Reset password') + `
<main id="main" class="narrow"><h1>Reset your password</h1>
<form id="f" class="card stack" novalidate><div role="alert" id="msg" class="err"></div><div role="status" id="ok" class="ok"></div>
<div><label for="email">Email</label><input id="email" type="email" autocomplete="email" required></div>
<button class="btn primary" type="submit">Send reset link</button></form></main>` + foot('<script src="/js/forgot.js" defer></script>'));

out('public/reset.html', head('Choose a new password') + `
<main id="main" class="narrow"><h1>Choose a new password</h1>
<form id="f" class="card stack" novalidate><div role="alert" id="msg" class="err"></div><div role="status" id="ok" class="ok"></div>
<div><label for="pw">New password</label><input id="pw" type="password" autocomplete="new-password" required aria-describedby="pw-h pw-label">
<div class="meter" aria-hidden="true"><i id="meter"></i></div><p class="hint" id="pw-label" aria-live="polite"></p><ul class="reqs" id="pw-h" aria-label="Password requirements"></ul></div>
<button class="btn primary" type="submit">Save new password</button></form></main>` + foot('<script src="/js/password.js"></script><script src="/js/reset.js" defer></script>'));

out('public/account.html', head('Your account', ' data-guard="user"') + `
<main id="main"><h1>Your account</h1><p id="who" class="muted"></p><div role="status" id="msg" class="ok"></div>
<section class="card stack" aria-labelledby="h-mail"><h2 id="h-mail">Email preferences</h2>
<label class="check" for="mk"><input id="mk" type="checkbox"><span>Send me occasional product news by email. Account emails (like password resets) are always sent.</span></label></section>
<section class="card stack" aria-labelledby="h-data"><h2 id="h-data">Your data</h2><p>Download everything we hold about you as a file.</p>
<div><button class="btn" type="button" id="export">Download my data</button></div></section>
<section class="card stack" aria-labelledby="h-del"><h2 id="h-del">Delete my account</h2>
<p>This permanently deletes your account and all your data. It cannot be undone, and we cannot recover it.</p>
<div><button class="btn danger" type="button" id="del-open">Delete my account...</button></div>
<form id="del" class="stack" hidden novalidate><div role="alert" id="del-msg" class="err"></div>
<div><label for="del-pw">Your password</label><input id="del-pw" type="password" autocomplete="current-password"></div>
<div><label for="del-ph">Type <strong>DELETE MY ACCOUNT</strong> to confirm</label><input id="del-ph" type="text" autocomplete="off"></div>
<div class="row"><button class="btn danger" type="submit">Permanently delete everything</button><button class="btn" type="button" id="del-cancel">Keep my account</button></div></form></section>
<p><button class="btn" type="button" id="out">Sign out</button></p></main>` + foot('<script src="/js/guard.js"></script><script src="/js/account.js" defer></script>'));

out('public/admin/index.html', head('Admin', ' data-guard="admin"').replace('<meta name="color-scheme"', '<meta name="robots" content="noindex,nofollow"><meta name="color-scheme"') + `
<main id="main"><h1>Admin</h1><div role="alert" id="msg" class="err"></div>
<section class="card stack" aria-labelledby="h-o"><h2 id="h-o">Overview</h2><table><caption class="sr-only">Totals</caption><tbody id="rows"><tr><td>Loading...</td></tr></tbody></table>
<p class="hint">Totals only. This panel does not show anyone's private data.</p></section></main>` + foot('<script src="/js/guard.js"></script><script src="/admin/panel.js" defer></script>'));
console.log('pages built');
