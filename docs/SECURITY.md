# Security guide

## What is protected, and where

| Requirement | Layer 1 (browser) | Layer 2 (Edge middleware) | Layer 3 (API route) | Layer 4 (database) |
|---|---|---|---|---|
| Admin panel only for you | `guard.js` sends non-admins to `/404.html` | `middleware.js` asks Supabase `is_admin()` with the visitor's own token; anything but `true` returns the 404 page | `/api/admin/*` re-checks `is_admin()` | `admin_users` holds **one** row, cannot be changed except via `set_owner_admin()`, invisible to every API role |
| Users see only their data | n/a | n/a | export runs **as the user** | RLS on every table (`user_id = auth.uid()`), no grants for `anon` |
| Passwords | strength meter | n/a | never logged | bcrypt in Supabase; 12+ chars with upper/lower/digit/symbol (AUTH-SETTINGS.md) |
| Private pages | redirect to login | `/account` needs a valid session | bearer/cookie validated by Supabase | RLS |

**Why the admin lock is hard to get wrong**
1. Admin status lives in a table the browser cannot read or write, never in `user_metadata` (which users can edit).
2. A unique index on a constant allows **at most one** admin row. A trigger blocks inserts, updates, deletes and `TRUNCATE` unless you run `set_owner_admin()`, which only the database owner / service role can call, and only for a *confirmed* e-mail.
3. The middleware **fails closed**: no cookie, bad token, Supabase down, timeout, missing env variables, unexpected answer → the same 404 page a missing URL shows. It never redirects, so the panel's existence is not revealed.
4. Optional **MFA lock**: `update public.app_settings set value='true' where key='admin_require_mfa';` makes `is_admin()` return false unless the session is `aal2` (authenticator-app code).

## Deploy checklist (in order)

1. **Supabase project** → SQL editor (or `supabase db push`): run the 4 files in `supabase/migrations/` in order.
2. **Auth settings**: follow `supabase/AUTH-SETTINGS.md`.
3. **Vercel** → import the GitHub repo → Environment Variables: copy `.env.example` (`SUPABASE_SERVICE_ROLE_KEY` is secret; mark it Sensitive). Framework preset: *Other*. Build command and output directory are already in `vercel.json`.
4. Edit `public/js/config.js` (URL + anon key + legal version). **Never** put the service-role key there.
5. **Create your account** on the site, confirm the e-mail, then in the Supabase SQL editor run once:
   `select public.set_owner_admin('you@example.com');`
6. (Strongly recommended) Enrol an authenticator app on your account (Supabase MFA TOTP), sign in with it, then turn on `admin_require_mfa` (above). Test in a private window that a second, normal account gets the 404 page on `/admin`.
7. **Rate limiting**: create a free Upstash Redis database and add its REST URL + token to Vercel env. Without it, routes that delete/export data refuse to run in production (fail closed) and others are unlimited. Also turn on **Vercel Firewall → Bot Protection / Attack Challenge Mode** (dashboard) for a network-level layer.
8. Visit your site with <https://securityheaders.com> and <https://observatory.mozilla.org> after deploy.
9. Fill in the legal templates (`legal/*.md`), get a lawyer to review them, redeploy.

## Rotating secrets
Anything pasted into chats, screenshots or commits must be considered leaked: revoke and re-create it (Supabase: Project Settings → API → regenerate; Vercel env → edit; OpenAI/Clerk dashboards for old keys). Use `git log -p | grep -i "sk-\|service_role"` to check history.

## Headers (see `vercel.json`)
CSP `script-src 'self'` (no inline scripts, no eval, no CDNs), `style-src 'self'`, `connect-src` only your own origin + Supabase, `frame-ancestors 'none'`, `form-action 'self'`, `object-src 'none'`; HSTS (preload), `nosniff`, `X-Frame-Options`, strict Referrer-Policy, Permissions-Policy, COOP/CORP. If you add a script from another domain (analytics, payments) you must add that domain to the CSP deliberately.

## Known limits (be honest with yourself)
* The access token also lives in `localStorage` (needed by the browser client). The strict CSP is what protects it from injected scripts; keep CSP tight and never add `unsafe-inline`.
* `fa_at` is refreshed whenever the browser refreshes its session. If the tab is closed for over an hour the cookie expires and the next page load sends you through login (by design).
* The in-code limiter is per IP; use the Vercel Firewall too for volumetric abuse.
* This kit cannot make an app "foolproof" against a compromised admin laptop or e-mail account: use a password manager, MFA on Supabase, Vercel and GitHub.
