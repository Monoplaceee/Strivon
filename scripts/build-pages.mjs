// Generates the static HTML pages from small templates, so header/footer/skip-link stay identical everywhere.
import { writeFileSync, mkdirSync } from 'node:fs';
const SITE = (process.env.SITE_URL || 'https://strivon.site').replace(/\/$/, '');
const DESC = 'A workout and meal plan built around your body, your equipment and your week. AI workouts, nutrition, progress and a coach in one app.';
const SOCIAL = `<meta name="description" content="${DESC}"><meta name="theme-color" content="#090A0C"><meta property="og:type" content="website"><meta property="og:site_name" content="STRIVON"><meta property="og:title" content="STRIVON: Train smarter. Build stronger."><meta property="og:description" content="${DESC}"><meta property="og:image" content="${SITE}/img/og-strivon.jpg"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="STRIVON: Build your stronger self. Training, progress and performance in one app."><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="STRIVON: Train smarter. Build stronger."><meta name="twitter:description" content="${DESC}"><meta name="twitter:image" content="${SITE}/img/og-strivon.jpg">`;
const head = (title, extra = '') => `<!doctype html>
<html lang="en"${extra}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | STRIVON</title><meta name="color-scheme" content="dark"><meta name="robots" content="noindex,follow">${SOCIAL}<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600;700&display=swap"><link rel="stylesheet" href="/css/app.css"></head><body>
<a class="skip" href="#main">Skip to main content</a>
<header class="site"><a class="brand" href="/" aria-label="STRIVON home"><span class="mark logo"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true"><rect width="48" height="48" rx="11" fill="#111318"/><rect x=".5" y=".5" width="47" height="47" rx="10.5" fill="none" stroke="#292D36"/><g transform="translate(-1.2 0) skewX(-12) translate(5.2 0)"><path d="M32.6 13.6H20.6a5 5 0 0 0 0 10h6.8a5 5 0 0 1 0 10H14.6" fill="none" stroke="#F5F5F7" stroke-width="5.4"/><path d="M34 10.9h4.6v5.4H34z" fill="#F5F5F7"/></g></svg></span><span class="word wm">STRIVON<i class="wm-tab" aria-hidden="true"></i></span></a>
<nav aria-label="Main"><a href="/">Home</a> <a href="/account.html">Account</a></nav></header>`;
const foot = (scripts) => `<footer class="site"><nav aria-label="Legal"><a href="/legal/privacy-policy.html">Privacy</a> <a href="/legal/terms-of-service.html">Terms</a> <a href="/legal/refund-policy.html">Refunds</a> <a href="/legal/cookie-policy.html">Cookies</a></nav>
<button type="button" class="linkish" data-cookie-settings>Cookie settings</button></footer>
<script src="/js/config.js"></script><script src="/js/supabase-lite.js"></script><script src="/js/util.js"></script><script src="/js/cookie-consent.js" defer></script>${scripts}</body></html>`;
const out = (p, html) => { mkdirSync(p.split('/').slice(0, -1).join('/') || '.', { recursive: true }); writeFileSync(p, html); };

/* ---------- First page (before sign-in) ---------- */
const MARK = head('x').match(/<span class="mark logo">[\s\S]*?<\/span>/)[0];
import { buildLanding } from './landing.mjs';
buildLanding({ SITE, MARK });

out('public/404.html', head('Page not found') + `
<main id="main" class="notfound"><p class="code" aria-hidden="true">404</p><h1>This page could not be found</h1>
<p class="muted">It may have moved, or you may not have access to it.</p>
<div class="row center"><a class="btn primary" href="/">Go to the home page</a><a class="btn" href="/login.html">Sign in</a></div></main>` + foot(''));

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
<p class="hint">To create an account you must accept all of the following. Your acceptance is recorded with the date and version.</p>
<label class="check" for="terms"><input id="terms" type="checkbox" required><span>I have read, understood and accept the <a href="/legal/terms-of-service.html" target="_blank" rel="noopener">Terms of Service<span class="sr-only"> (opens in a new tab)</span></a>, the <a href="/legal/privacy-policy.html" target="_blank" rel="noopener">Privacy Policy<span class="sr-only"> (opens in a new tab)</span></a>, the <a href="/legal/cookie-policy.html" target="_blank" rel="noopener">Cookie Policy<span class="sr-only"> (opens in a new tab)</span></a> and the <a href="/legal/refund-policy.html" target="_blank" rel="noopener">Refund Policy<span class="sr-only"> (opens in a new tab)</span></a>. (Required)</span></label>
<label class="check" for="health"><input id="health" type="checkbox" required><span>I understand STRIVON gives general fitness information and is not medical advice, that AI suggestions can be wrong, and that I train and eat at my own risk. (Required)</span></label>
<label class="check" for="hdata"><input id="hdata" type="checkbox" required><span>I give my explicit consent to STRIVON processing the health and fitness data I enter (such as body measurements, workouts, nutrition and sleep) to run the app for me. I can withdraw this by deleting my account. (Required)</span></label>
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
