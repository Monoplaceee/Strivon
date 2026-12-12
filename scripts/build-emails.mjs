// Generates the six Supabase Auth email templates in supabase/email-templates/ from one shared layout.
// Paste each file into Supabase: Authentication -> Emails -> Templates. Run: node scripts/build-emails.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('supabase/email-templates', { recursive: true });

const F = "font-family:Inter,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";
const W = '#F2F2F2';
const p = (t, extra = '') => `<p style="margin:0 0 18px;${F};font-size:16px;line-height:1.65;color:#BDBDBD;${extra}">${t}</p>`;
const small = (t) => `<p style="margin:0 0 8px;${F};font-size:13px;line-height:1.6;color:#8A8A8A">${t}</p>`;
const kicker = (t) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 14px"><tr><td width="26" style="border-top:2px solid #FFFFFF;font-size:0;line-height:0">&nbsp;</td><td style="padding-left:10px;${F};font-size:12px;letter-spacing:.2em;font-weight:700;color:#9A9A9A">${t}</td></tr></table>`;
const button = (label) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 26px"><tr><td align="center" bgcolor="${W}" style="border-radius:14px;background:${W}"><a href="{{ .ConfirmationURL }}" style="display:block;padding:18px 24px;${F};font-size:16px;font-weight:800;letter-spacing:.01em;color:#0A0A0A;text-decoration:none;border-radius:14px">${label}&nbsp;&nbsp;&rarr;</a></td></tr></table>`;
const fallback = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0"><tr><td style="border-top:1px solid #232323;padding-top:18px">${small('Button not working? Copy this link into your browser:')}<a href="{{ .ConfirmationURL }}" style="${F};font-size:12px;line-height:1.5;color:#A8A8A8;word-break:break-all">{{ .ConfirmationURL }}</a></td></tr></table>`;
const callout = (t) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 4px"><tr><td bgcolor="#0B0B0B" style="background:#0B0B0B;border:1px solid #262626;border-left:3px solid #FFFFFF;border-radius:10px;padding:14px 16px;${F};font-size:13px;line-height:1.6;color:#A8A8A8">${t}</td></tr></table>`;
const step = (n, h, t) => `<td width="33%" valign="top" style="padding:0 6px 0 0"><div style="${F};font-size:30px;font-weight:900;letter-spacing:-.03em;color:#3A3A3A;line-height:1">${n}</div><div style="${F};font-size:14px;font-weight:800;color:#FFFFFF;margin:8px 0 4px">${h}</div><div style="${F};font-size:12px;line-height:1.5;color:#8A8A8A">${t}</div></td>`;
const check = (t) => `<tr><td width="30" valign="top" style="padding:7px 0"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="22" height="22" align="center" bgcolor="#F2F2F2" style="width:22px;height:22px;border-radius:11px;background:#F2F2F2;${F};font-size:13px;font-weight:900;line-height:22px;color:#0A0A0A">&#10003;</td></tr></table></td><td valign="top" style="padding:7px 0;${F};font-size:14px;line-height:1.55;color:#D6D6D6">${t}</td></tr>`;

function layout({ title, pre, art, kick, h1, body, note }) {
  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${title}</title>
<style>@media only screen and (max-width:520px){.pad{padding:26px 20px!important}.h1{font-size:26px!important}}</style></head>
<body style="margin:0;padding:0;background:#050505;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#050505">${pre}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#050505" style="background:#050505"><tr><td align="center" style="padding:28px 12px 40px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#101010;border:1px solid #262626;border-radius:22px;overflow:hidden">
<tr><td style="line-height:0;font-size:0"><img src="{{ .SiteURL }}/img/email/${art}.jpg" width="600" alt="STRIVON" style="display:block;width:100%;max-width:600px;height:auto;border:0;background:#080808"></td></tr>
<tr><td class="pad" style="padding:34px 36px 36px">
${kicker(kick)}
<h1 class="h1" style="margin:0 0 18px;${F};font-size:31px;line-height:1.12;font-weight:900;letter-spacing:-.025em;text-transform:uppercase;color:#FFFFFF">${h1}</h1>
${body}
</td></tr>
<tr><td bgcolor="#0B0B0B" style="background:#0B0B0B;border-top:1px solid #232323;padding:24px 36px;text-align:center;${F};font-size:12px;line-height:1.75;color:#6F6F6F">
${note}<br>
<a href="{{ .SiteURL }}/legal/terms-of-service.html" style="color:#9A9A9A">Terms</a> &nbsp;&middot;&nbsp; <a href="{{ .SiteURL }}/legal/privacy-policy.html" style="color:#9A9A9A">Privacy</a> &nbsp;&middot;&nbsp; <a href="{{ .SiteURL }}/legal/cookie-policy.html" style="color:#9A9A9A">Cookies</a> &nbsp;&middot;&nbsp; <a href="{{ .SiteURL }}/legal/refund-policy.html" style="color:#9A9A9A">Refunds</a><br>
<a href="mailto:contact@strivon.site" style="color:#9A9A9A">contact@strivon.site</a> &nbsp;&middot;&nbsp; <a href="{{ .SiteURL }}" style="color:#9A9A9A">strivon.site</a><br>
<span style="letter-spacing:.14em">&copy; 2026 STRIVON &nbsp;&middot;&nbsp; BUILT TO PROGRESS</span>
</td></tr>
</table></td></tr></table></body></html>
`;
}

const T = {
  'confirm-signup': layout({
    title: 'Confirm your STRIVON account',
    pre: 'One last step: confirm your email and accept our terms to open STRIVON.',
    art: 'welcome', kick: 'WELCOME',
    h1: 'You are one tap<br>from STRIVON.',
    body: p('Thanks for creating your account. Review what you agreed to, then press the button to confirm your email and open the app.')
      + button('I accept and open STRIVON')
      + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 26px"><tr>${step('01', 'Set your goal', 'Tell us how you train and what you want.')}${step('02', 'Get your plan', 'A routine built around your week.')}${step('03', 'Track progress', 'Log sets, food and sleep.')}</tr></table>`
      + kicker('WHAT YOU ACCEPTED')
      + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px"><tr><td bgcolor="#0B0B0B" style="background:#0B0B0B;border:1px solid #262626;border-radius:14px;padding:10px 18px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">`
      + check('<a href="{{ .SiteURL }}/legal/terms-of-service.html" style="color:#FFFFFF">Terms of Service</a>')
      + check('<a href="{{ .SiteURL }}/legal/privacy-policy.html" style="color:#FFFFFF">Privacy Policy</a>')
      + check('<a href="{{ .SiteURL }}/legal/cookie-policy.html" style="color:#FFFFFF">Cookie Policy</a>')
      + check('<a href="{{ .SiteURL }}/legal/refund-policy.html" style="color:#FFFFFF">Refund Policy</a>')
      + check('Health and fitness disclaimer: STRIVON gives general information, not medical advice, and you train and eat at your own risk')
      + check('Explicit consent to process the health and fitness data you enter, so the app can work for you')
      + check('You are at least 15 years old and what you told us is true')
      + `</table></td></tr></table>`
      + p('By pressing the button you confirm that you have read and understood these documents and accept all of them fully, including the limits of our responsibility and your own responsibility for your training and nutrition choices. Your acceptance is recorded with its date and version ({{ .Data.legal_version }}). Your legal rights as a consumer are not affected.', 'font-size:13px;color:#8A8A8A')
      + fallback
      + `<p style="margin:16px 0 0;${F};font-size:12px;line-height:1.6;color:#8A8A8A">If you do not agree with any of these documents, do not press the button. Your account will not be activated.</p>`,
    note: 'You received this because someone used this address to create a STRIVON account.<br>If that was not you, you can ignore this email.'
  }),
  'reset-password': layout({
    title: 'Reset your STRIVON password',
    pre: 'Use this link to choose a new password. It works once and expires soon.',
    art: 'lock', kick: 'PASSWORD RESET',
    h1: 'Reset your<br>password.',
    body: p('We received a request to reset the password for your STRIVON account. Press the button to choose a new one. The link works once and expires soon.')
      + button('Choose a new password') + fallback
      + `<div style="height:18px;line-height:18px;font-size:0">&nbsp;</div>` + callout('<strong style="color:#FFFFFF">Did not ask for this?</strong> You can ignore this email. Your password stays the same until you use the link.'),
    note: 'This is a security email from your STRIVON account.'
  }),
  'magic-link': layout({
    title: 'Your STRIVON sign-in link',
    pre: 'Your one-time link to sign in to STRIVON.',
    art: 'signin', kick: 'SECURE SIGN-IN',
    h1: 'Sign in to<br>STRIVON.',
    body: p('Press the button to sign in. The link works once and expires soon, so use it now.')
      + button('Sign in') + fallback
      + `<div style="height:18px;line-height:18px;font-size:0">&nbsp;</div>` + callout('<strong style="color:#FFFFFF">Did not ask to sign in?</strong> Ignore this email. Nobody can sign in without this link.'),
    note: 'This is a security email from your STRIVON account.'
  }),
  'change-email': layout({
    title: 'Confirm your new STRIVON email',
    pre: 'Confirm the new email address for your STRIVON account.',
    art: 'mail', kick: 'EMAIL CHANGE',
    h1: 'Confirm your<br>new email.',
    body: p('You asked to change the email on your STRIVON account to <strong style="color:#FFFFFF">{{ .NewEmail }}</strong>. Press the button to confirm the change.')
      + button('Confirm new email') + fallback
      + `<div style="height:18px;line-height:18px;font-size:0">&nbsp;</div>` + callout('<strong style="color:#FFFFFF">Did not ask for this?</strong> Do not press the button, and change your password to keep your account safe.'),
    note: 'This is a security email from your STRIVON account.'
  }),
  'invite': layout({
    title: 'You are invited to STRIVON',
    pre: 'You have been invited to create a STRIVON account.',
    art: 'welcome', kick: 'INVITATION',
    h1: 'You are<br>invited.',
    body: p('You have been invited to STRIVON: your training, progress and performance in one place. Press the button to accept the invitation and create your account.')
      + button('Accept invitation')
      + callout('You will be asked to accept our Terms, Privacy, Cookie and Refund policies when you set up your account.')
      + `<div style="height:18px;line-height:18px;font-size:0">&nbsp;</div>` + fallback,
    note: 'You received this because someone invited this address to STRIVON.<br>If that was not expected, you can ignore this email.'
  }),
  'reauthentication': layout({
    title: 'Your STRIVON security code',
    pre: 'Your security code to confirm a sensitive change.',
    art: 'lock', kick: 'SECURITY CODE',
    h1: 'Confirm<br>it is you.',
    body: p('Enter this code to confirm a sensitive change to your STRIVON account.')
      + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 24px"><tr><td align="center" bgcolor="#0B0B0B" style="background:#0B0B0B;border:1px solid #2A2A2A;border-radius:16px;padding:22px 16px;${F};font-size:38px;letter-spacing:12px;font-weight:900;color:#FFFFFF">{{ .Token }}</td></tr></table>`
      + callout('The code works once and expires soon. STRIVON will never ask you to share it. If you did not ask for it, ignore this email and consider changing your password.'),
    note: 'This is a security email from your STRIVON account.'
  })
};
for (const [name, html] of Object.entries(T)) writeFileSync(`supabase/email-templates/${name}.html`, html);
console.log('email templates built:', Object.keys(T).join(', '));
