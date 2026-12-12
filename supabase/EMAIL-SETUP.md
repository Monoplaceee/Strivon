# STRIVON e-mail (sign-up confirmation, password reset)

All account e-mails are sent by **Supabase Auth**, so the sender name/address is a Supabase setting, not app code.
The branded templates are in `supabase/email-templates/` (dark STRIVON look, no tracking, plain links).

## 1. Sender on your own domain (needs the new domain)
1. Create an SMTP account with a transactional provider (Resend, Postmark, Brevo...). Add your new domain there and add the DNS records they show (SPF, DKIM, and a DMARC record). Wait until the provider says "verified".
2. Supabase Dashboard -> Authentication -> **Emails -> SMTP Settings** -> turn on **Custom SMTP**:
   * **Sender email:** `no-reply@YOUR-NEW-DOMAIN`
   * **Sender name:** `STRIVON`
   * Host / port / username / password: from the provider (use the provider's API-key style SMTP password).
3. Authentication -> **Rate limits**: raise "emails sent per hour" (the built-in limit is tiny; custom SMTP lifts it).

## 2. Templates
Dashboard -> Authentication -> **Emails -> Templates**. For each one paste the matching file's HTML and set the subject:
| Template | File | Subject |
|---|---|---|
| Confirm sign up | `confirm-signup.html` | Confirm your STRIVON account and accept our terms |
| Reset password | `reset-password.html` | Reset your STRIVON password |
| Magic link | `magic-link.html` | Your STRIVON sign-in link |
| Change email address | `change-email.html` | Confirm your new STRIVON email |
| Invite user | `invite.html` | You are invited to STRIVON |
| Reauthentication | `reauthentication.html` | Your STRIVON security code |

## 3. URLs
Authentication -> **URL Configuration**: Site URL = `https://YOUR-NEW-DOMAIN`; Redirect URLs = `https://YOUR-NEW-DOMAIN/reset.html` (no wildcards).
The templates load the logo from `{{ .SiteURL }}/app/icons/logo-email.png`, so the Site URL must be the new domain.

## 4. Test
Sign up with a fresh address and request a password reset. Check it arrives in the inbox (not spam) as "STRIVON <no-reply@...>".
