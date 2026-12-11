# STRIVON: the complete app for Vercel + Supabase

The full STRIVON fitness app (in `public/app/`) wired to **Supabase** (real sign-up/login, every user's data in a database with Row Level Security) and **Vercel** (hosting + server routes), with **Google Gemini** generating workouts, meal plans, day plans, weekly reviews and the Coach chat through a server route. It includes the security / legal / accessibility kit described below.

## Deploy in 7 steps
1. **Supabase**: create a project. SQL Editor -> run the 5 files in `supabase/migrations/` in order (001 to 005). Follow `supabase/AUTH-SETTINGS.md` (password length 12+, email confirmation on).
2. **Edit `public/js/config.js`**: your Supabase URL and the *anon/publishable* key (public by design). Fill the `[...]` placeholders in `legal/*.md`.
3. **GitHub**: push this folder as a repo. **Vercel**: Add New Project -> import it (no framework; the build command and output folder come from `vercel.json`).
4. **Vercel -> Settings -> Environment Variables** (Production): `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `AUDIT_PEPPER` (long random text), `SITE_URL` (your https domain), `GEMINI_API_KEY` (from https://aistudio.google.com/apikey), and recommended `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (free Upstash Redis, for rate limits). Optional `GEMINI_MODEL` if Google retires the default model name. Redeploy after saving.
5. Sign up on your site, confirm the email, then in the Supabase SQL editor run `select public.set_owner_admin('you@example.com');` -- only that account can open the admin panel and the in-app Owner tools.
6. Supabase -> Authentication -> URL Configuration: set Site URL to your domain and add `https://your-domain/reset.html` to redirect URLs.
7. Check: open `/app/` signed out (you are sent to login), sign up, build a plan (AI), ask the Coach something, refresh (your data is still there), and with a second account confirm `/admin` shows a 404.

**Keys:** the Gemini key and the service-role key live only in Vercel environment variables. They are never in the repo or in any browser file. Rotate any key that was ever pasted into a chat or committed to git.

**AI notes:** requests are limited per user (60/hour, 250/day) and per IP, need a signed-in user, and are capped in size. AI text you send is processed by Google; mention this in your Privacy Policy (the template already does). Use a billing-enabled key if you do not want requests used to improve Google's products (check Google's current terms for your plan).

**How the app stores data:** `public/app/js/claude-shim.js` keeps the app's storage, identity and AI calls on Supabase (`docs` table, migration 005) and `/api/ai`. `public/app/js/auth-sb.js` makes the Supabase session the app's login. Users cannot read each other's data (tests prove it); the owner can see the user directory, appeals and Coach chat logs but not private user data.

---
# STRIVON secure kit (details)

A drop-in security, privacy-compliance and accessibility layer for a static web app deployed from GitHub to Vercel with Supabase for the database and sign-in. Plain HTML/JS, no framework, **no runtime dependencies except `@vercel/functions`**.

```
middleware.js              Edge guard: /admin/** and /api/admin/** -> only YOUR account, else 404. /account -> login.
vercel.json                CSP + security headers, build settings
api/                       Serverless routes: ai (Gemini), auth/session, account/delete, account/export, unsubscribe, admin/overview
  _lib/                    Supabase REST helpers, rate limiter (Upstash), CSRF/origin checks
supabase/migrations/       001 schema · 002 RLS · 003 single-admin lock + sign-up/age rules · 004 export/unsubscribe · 005 app documents
supabase/tests/            SQL test suite (67 checks) + a stub of Supabase's auth schema
supabase/AUTH-SETTINGS.md  Password policy and other dashboard settings
public/                    Pages: home, login, signup, forgot/reset password, account (export, delete, marketing opt-out),
                           admin, 404, legal/*.html, cookie banner, accessible CSS
legal/                     Privacy, Terms (limitation of liability), Refund, Cookie policy templates (Markdown)
docs/                      SECURITY.md (deploy checklist), ACCESSIBILITY-AUDIT.md, COMPLIANCE-CHECKLIST.md
tests/                     Node tests (middleware + API) and a browser test (CSP, keyboard, forms, guards)
scripts/                   build-pages.mjs, build-legal.mjs, contrast.py, test-sql.sh
```

## Start here
1. Read **`docs/SECURITY.md`** and follow the numbered deploy checklist (about 30 minutes).
2. Fill in **`legal/*.md`** and **`public/js/config.js`**, then push to GitHub and import the repo in Vercel.
3. Before launch, work through **`docs/COMPLIANCE-CHECKLIST.md`**.

## Run the tests
```bash
npm test                                         # middleware + API + AI route, 39 tests, no network needed
PGHOST=... PGUSER=postgres ./scripts/test-sql.sh # SQL/RLS suite against a THROWAWAY local Postgres 14+ (never a real project)
node tests/e2e/pages.e2e.mjs                     # site pages; also tests/e2e/app.e2e.mjs for the app. needs: npm i -D playwright && npx playwright install chromium
python3 scripts/contrast.py                      # colour contrast
```
These were run before packaging (results in the hand-over message). They use a local Postgres with a stand-in for Supabase's `auth` schema and mocked Supabase/Vercel calls. **Nothing here has been run against a real Supabase project or a real Vercel deployment**, so do the manual checks in `docs/SECURITY.md` step 6 (second account gets a 404 on `/admin`) after you deploy.

## Replacing the mini client
`public/js/supabase-lite.js` is a 70-line fetch wrapper so the strict CSP needs no CDN. You can swap in `@supabase/supabase-js` (bundle it into your own file); the pages only call `sb.signIn / signUp / signOut / recover / updatePassword / rest / api / ensure / session`.
