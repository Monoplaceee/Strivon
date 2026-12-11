# Compliance checklist

> Not legal advice. Laws differ (EU GDPR, Serbian Law on Personal Data Protection, UK GDPR, US COPPA/CCPA...). Have a lawyer review before launch.

| Requirement | Where it is implemented |
|---|---|
| Unchecked opt-in boxes | `signup.html`: terms and marketing boxes start unticked; marketing is optional and stored off by default (`email_preferences.marketing_email default false`) |
| Proof of consent | `consents` table (append-only; users cannot edit or delete history) |
| Data minimisation | Only email, optional name, an "age confirmed" timestamp, your app data. **No date of birth stored** (the sign-up trigger removes it), no IP in the database |
| Age gate / COPPA / GDPR-K | Browser pre-check + **database trigger** `before_user_created` refuses under `app_settings.min_age` (default 15) |
| One-click unsubscribe | `api/unsubscribe.js` (RFC 8058 POST + a page with one button). Add the two `List-Unsubscribe` headers to every marketing e-mail |
| In-app permanent account + data deletion | `account.html` → `api/account/delete.js`: password re-check + typed phrase, then `auth.admin.deleteUser`; every table cascades |
| Data export / portability | `account.html` → `api/account/export.js` |
| Cookie consent | `cookie-consent.js` + `legal/cookie-policy.md`; analytics off until accepted |
| No hidden fees | Terms §6 and Refund Policy template state the full price including tax before payment. **You must also show it on your checkout screen.** |
| No fake reviews / unsupported claims | None are included. Rules: show only real, verifiable reviews; do not write "clinically proven", "lose 5 kg in 7 days" or similar unless you can prove it; keep the Terms health disclaimer visible; label AI-generated plans as AI-generated |
| Legal pages | `legal/*.md` → built to `public/legal/*.html`; linked in every footer |
| Breach readiness | Write down who you notify and how (GDPR: authority within 72 h). Keep the Supabase and Vercel logs on |
| Records | Keep a list of processors (Supabase, Vercel, e-mail, analytics, AI) and sign their DPAs (both offer standard ones) |

## Before you launch (human tasks)
1. Fill every `[BRACKET]` in `legal/*.md`; delete the blue "template" notes; get a lawyer to review.
2. Decide your minimum age and set it in both `public/js/config.js` and `app_settings.min_age`.
3. If the app handles health data (workouts, weight, sleep), ask your lawyer about **explicit consent for special-category data** and add a separate unticked consent box if advised.
4. If you send user content to an AI provider, name it in the Privacy Policy and say what is sent.
5. Add the unsubscribe headers to your email sender:
   ```
   List-Unsubscribe: <https://your-domain.com/api/unsubscribe?token=THE_USERS_unsub_token>
   List-Unsubscribe-Post: List-Unsubscribe=One-Click
   ```
   (`unsub_token` is in `email_preferences`; read it with the service role when sending.)
