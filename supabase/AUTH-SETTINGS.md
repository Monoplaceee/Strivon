# Supabase Auth settings (do these once, in the dashboard)

The SQL migrations protect your data. These settings protect the passwords and sign-ups.
**Dashboard → Authentication.** (Exact menu names move around; search for the setting name.)

| Where | Setting | Value |
|---|---|---|
| Sign In / Providers → Email | **Confirm email** | ON (required: the admin lock only accepts confirmed e-mails) |
| Sign In / Providers → Email | **Minimum password length** | **12** |
| Sign In / Providers → Email | **Password requirements** | lowercase + UPPERCASE + digits + symbols |
| Sign In / Providers | **Allow new users to sign up** | ON (OFF if you want an invite-only app) |
| Sign In / Providers | **Allow anonymous sign-ins** | OFF |
| Attack Protection | **Prevent use of leaked passwords** (HaveIBeenPwned) | ON (needs a Pro plan; free tier cannot) |
| Attack Protection | **CAPTCHA** (Cloudflare Turnstile / hCaptcha) | ON for sign-up and sign-in if you see bots |
| Rate Limits | sign-ups, sign-ins, OTP, password recovery | keep the defaults or lower them |
| URL Configuration | **Site URL** | `https://your-domain.com` |
| URL Configuration | **Redirect URLs** | `https://your-domain.com/reset.html` and your login URL. No wildcards. |
| Sessions | **JWT expiry** | 3600 (1 hour; the middleware cookie follows it) |
| Sessions | **Refresh token reuse detection** | ON (default) |
| Multi-Factor | **TOTP** | ON, then enrol your own admin account (see SECURITY.md step 6) |
| Email Templates | Confirm signup / Reset | Add your product name; keep the `{{ .ConfirmationURL }}` link |
| Project Settings → API | **Data API → Exposed schemas** | `public` only. Keep the `service_role` key out of every browser file. |

## Using the Supabase CLI instead (`supabase/config.toml`)
```toml
[auth]
enable_signup = true
enable_anonymous_sign_ins = false
minimum_password_length = 12
password_requirements = "lower_upper_letters_digits_symbols"
jwt_expiry = 3600
refresh_token_rotation_enabled = true
site_url = "https://your-domain.com"
additional_redirect_urls = ["https://your-domain.com/reset.html"]

[auth.email]
enable_signup = true
enable_confirmations = true
double_confirm_changes = true
secure_password_change = true    # re-authentication needed to change a password
max_frequency = "60s"
```

## How passwords are protected
* Supabase Auth hashes passwords with bcrypt on the server. Your code and database never see or store the plain text.
* The browser sends the password only to Supabase over HTTPS (and to `/api/account/delete` for re-confirmation, which forwards it to Supabase and discards it).
* Nothing in this kit logs request bodies; the API's `logError` prints only an error message.
* The sign-up page enforces the same rules in the browser for a friendly experience, but the **server-side settings above are what actually enforce them**.

## Abuse limits (Dashboard → Authentication)
- **Rate Limits**: emails sent per hour (keep it low, e.g. 10 while on Gmail SMTP), sign-ups and sign-ins per IP per 5 minutes (defaults are fine, lower if you see abuse), token refreshes and OTP/magic-link sends per hour.
- **Attack Protection**: turn on CAPTCHA (Cloudflare Turnstile is free) once you have real traffic; turn on **Leaked password protection** if your plan offers it.
- The app itself adds: AI limits per person (8 per minute, 60 per hour, 250 per day) and per IP, document size and write-rate limits in the database, sign-in lock-out after 5 wrong passwords, 60-second cooldown between reset emails.
