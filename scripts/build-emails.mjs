// Generates the six Supabase Auth email templates in supabase/email-templates/ from one shared layout.
// Paste each file into Supabase: Authentication -> Emails -> Templates. Run: node scripts/build-emails.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('supabase/email-templates', { recursive: true });

const F = "font-family:Inter,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";
const p = (t, extra = '') => `<p style="margin:0 0 16px;${F};font-size:16px;line-height:1.6;color:#C7C7C7;${extra}">${t}</p>`;
const small = (t) => `<p style="margin:0 0 10px;${F};font-size:13px;line-height:1.6;color:#8A8A8A">${t}</p>`;
const button = (label) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px"><tr><td bgcolor="#F2F2F2" style="border-radius:12px"><a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:16px 32px;${F};font-size:16px;font-weight:700;color:#0A0A0A;text-decoration:none;border-radius:12px">${label}</a></td></tr></table>`;
const fallback = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 4px;border-top:1px solid #262626"><tr><td style="padding-top:18px">${small('Button not working? Copy this link into your browser:')}<a href="{{ .ConfirmationURL }}" style="${F};font-size:12px;line-height:1.5;color:#A8A8A8;word-break:break-all">{{ .ConfirmationURL }}</a></td></tr></table>`;
const label = (t) => `<p style="margin:0 0 10px;${F};font-size:12px;letter-spacing:.16em;font-weight:700;color:#8A8A8A">${t}</p>`;

function layout({ title, pre, h1, body, note }) {
  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#050505;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#050505">${pre}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#050505" style="background:#050505"><tr><td align="center" style="padding:36px 16px 40px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 6px 22px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td valign="middle"><img src="{{ .SiteURL }}/app/icons/logo-email.png" width="44" height="44" alt="STRIVON" style="display:block;border:0;border-radius:11px"></td><td valign="middle" style="padding-left:14px;${F};font-size:17px;font-weight:700;letter-spacing:.32em;color:#FFFFFF">STRIVON</td></tr></table></td></tr>
<tr><td bgcolor="#101010" style="background:#101010;border:1px solid #262626;border-radius:20px;padding:36px 32px">
<h1 style="margin:0 0 16px;${F};font-size:28px;line-height:1.2;font-weight:800;letter-spacing:-.02em;color:#FFFFFF">${h1}</h1>
${body}
</td></tr>
<tr><td style="padding:22px 8px 0;text-align:center;${F};font-size:12px;line-height:1.7;color:#6F6F6F">
${note}<br>
<a href="{{ .SiteURL }}/legal/terms-of-service.html" style="color:#9A9A9A">Terms</a> &middot; <a href="{{ .SiteURL }}/legal/privacy-policy.html" style="color:#9A9A9A">Privacy</a> &middot; <a href="{{ .SiteURL }}/legal/cookie-policy.html" style="color:#9A9A9A">Cookies</a> &middot; <a href="{{ .SiteURL }}/legal/refund-policy.html" style="color:#9A9A9A">Refunds</a><br>
Questions? <a href="mailto:contact@strivon.site" style="color:#9A9A9A">contact@strivon.site</a><br>
&copy; 2026 STRIVON. Build your stronger self.
</td></tr>
</table></td></tr></table></body></html>
`;
}

const T = {
  'confirm-signup': layout({
    title: 'Confirm your STRIVON account',
    pre: 'One last step: confirm your email and accept our terms to open STRIVON.',
    h1: 'Welcome to STRIVON.',
    body: p('One last step. Check what you agreed to when you created your account, then press the button to confirm your email and open the app.')
      + label('WHAT YOU ACCEPTED')
      + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px"><tr><td bgcolor="#0A0A0A" style="background:#0A0A0A;border:1px solid #2A2A2A;border-radius:14px;padding:18px 20px;${F};font-size:14px;line-height:1.75;color:#D6D6D6">
&#10003;&nbsp; <a href="{{ .SiteURL }}/legal/terms-of-service.html" style="color:#FFFFFF">Terms of Service</a><br>
&#10003;&nbsp; <a href="{{ .SiteURL }}/legal/privacy-policy.html" style="color:#FFFFFF">Privacy Policy</a><br>
&#10003;&nbsp; <a href="{{ .SiteURL }}/legal/cookie-policy.html" style="color:#FFFFFF">Cookie Policy</a><br>
&#10003;&nbsp; <a href="{{ .SiteURL }}/legal/refund-policy.html" style="color:#FFFFFF">Refund Policy</a><br>
&#10003;&nbsp; Health and fitness disclaimer: STRIVON gives general information, not medical advice, and you train and eat at your own risk<br>
&#10003;&nbsp; Explicit consent to process the health and fitness data you enter, so the app can work for you<br>
&#10003;&nbsp; You are at least 15 years old and what you told us is true
</td></tr></table>`
      + p('By pressing the button you confirm that you have read and understood these documents and accept all of them fully, including the limits of our responsibility and your own responsibility for your training and nutrition choices. Your acceptance is recorded with its date and version ({{ .Data.legal_version }}). Your legal rights as a consumer are not affected.', 'font-size:14px;color:#A8A8A8')
      + button('I accept and open STRIVON') + fallback
      + `<p style="margin:16px 0 0;${F};font-size:12px;line-height:1.6;color:#8A8A8A">If you do not agree with any of these documents, do not press the button. Your account will not be activated.</p>`,
    note: 'You received this because someone used this address to create a STRIVON account. If that was not you, ignore this email.'
  }),
  'reset-password': layout({
    title: 'Reset your STRIVON password',
    pre: 'Use this link to choose a new password. It works once and expires soon.',
    h1: 'Reset your password.',
    body: p('We received a request to reset the password for your STRIVON account. Press the button to choose a new one. The link works once and expires soon.')
      + button('Choose a new password') + fallback
      + `<p style="margin:16px 0 0;${F};font-size:13px;line-height:1.6;color:#8A8A8A"><strong style="color:#C7C7C7">Did not ask for this?</strong> You can ignore this email. Your password stays the same until you use the link.</p>`,
    note: 'This is a security email from your STRIVON account.'
  }),
  'magic-link': layout({
    title: 'Your STRIVON sign-in link',
    pre: 'Your one-time link to sign in to STRIVON.',
    h1: 'Sign in to STRIVON.',
    body: p('Press the button to sign in. The link works once and expires soon, so use it now.')
      + button('Sign in') + fallback
      + `<p style="margin:16px 0 0;${F};font-size:13px;line-height:1.6;color:#8A8A8A">If you did not ask to sign in, ignore this email. Nobody can sign in without this link.</p>`,
    note: 'This is a security email from your STRIVON account.'
  }),
  'change-email': layout({
    title: 'Confirm your new STRIVON email',
    pre: 'Confirm the new email address for your STRIVON account.',
    h1: 'Confirm your new email.',
    body: p('You asked to change the email on your STRIVON account to <strong style="color:#FFFFFF">{{ .NewEmail }}</strong>. Press the button to confirm the change.')
      + button('Confirm new email') + fallback
      + `<p style="margin:16px 0 0;${F};font-size:13px;line-height:1.6;color:#8A8A8A">If you did not ask for this, do not press the button, and change your password to keep your account safe.</p>`,
    note: 'This is a security email from your STRIVON account.'
  }),
  'invite': layout({
    title: 'You are invited to STRIVON',
    pre: 'You have been invited to create a STRIVON account.',
    h1: 'You are invited.',
    body: p('You have been invited to STRIVON, your training, progress and performance in one place. Press the button to accept the invitation and create your account.')
      + p('You will be asked to accept our Terms, Privacy, Cookie and Refund policies when you set up your account.', 'font-size:14px;color:#A8A8A8')
      + button('Accept invitation') + fallback,
    note: 'You received this because someone invited this address to STRIVON. If that was not expected, ignore this email.'
  }),
  'reauthentication': layout({
    title: 'Your STRIVON security code',
    pre: 'Your security code to confirm a sensitive change.',
    h1: 'Confirm it is you.',
    body: p('Enter this code to confirm a sensitive change to your STRIVON account.')
      + `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 22px"><tr><td bgcolor="#0A0A0A" style="background:#0A0A0A;border:1px solid #2A2A2A;border-radius:14px;padding:18px 28px;${F};font-size:34px;letter-spacing:10px;font-weight:800;color:#FFFFFF">{{ .Token }}</td></tr></table>`
      + `<p style="margin:0;${F};font-size:13px;line-height:1.6;color:#8A8A8A">The code works once and expires soon. STRIVON will never ask you to share it. If you did not ask for it, ignore this email and consider changing your password.</p>`,
    note: 'This is a security email from your STRIVON account.'
  })
};
for (const [name, html] of Object.entries(T)) writeFileSync(`supabase/email-templates/${name}.html`, html);
console.log('email templates built:', Object.keys(T).join(', '));
