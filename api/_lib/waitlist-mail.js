// Emails for the early-access waitlist, sent over SMTP (the same Foundermail mailbox the Supabase sender uses).
// Needs these env vars on Vercel: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS (and optionally MAIL_FROM).
// Nothing here is ever logged except a short error code, never the password or the recipient's address.
import nodemailer from 'nodemailer';

export const PLANS = {
  calisthenics: { name: 'Calisthenics plan', path: '/plans/calisthenics.html', line: 'Build strength with your own body weight.' },
  gym: { name: 'Gym plan', path: '/plans/gym.html', line: 'A 4-day upper/lower split built on the main lifts.' },
  weight_loss: { name: 'Weight loss plan', path: '/plans/weight-loss.html', line: 'Strength training, daily steps and simple food habits.' }
};

export function smtpReady() { return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS); }
export const siteUrl = () => (process.env.SITE_URL || 'https://strivon.site').replace(/\/$/, '');
const from = () => process.env.MAIL_FROM || `STRIVON <${process.env.SMTP_USER}>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let tx = null;
function transport() {
  if (!tx) {
    const port = Number(process.env.SMTP_PORT || 465);
    tx = nodemailer.createTransport({ host: process.env.SMTP_HOST, port, secure: port === 465, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }, connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 25000 });
  }
  return tx;
}
export function resetTransport() { tx = null; }
export function setTransport(t) { tx = t; }   // tests only

const F = "'Segoe UI',Helvetica,Arial,sans-serif";
function layout({ preheader, banner, head, body, button, buttonUrl, foot }) {
  const S = siteUrl();
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>STRIVON</title></head>
<body style="margin:0;padding:0;background:#050505;"><span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#050505;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#0E0E0E;border:1px solid #262626;border-radius:16px;overflow:hidden;">
<tr><td><img src="${S}/img/email/${banner}.jpg" width="600" alt="STRIVON" style="display:block;width:100%;height:auto;border:0;"></td></tr>
<tr><td style="padding:34px 32px 8px;font-family:${F};color:#FFFFFF;"><div style="font-size:30px;line-height:1.1;font-weight:900;letter-spacing:-.5px;text-transform:uppercase;">${head}</div></td></tr>
<tr><td style="padding:8px 32px 8px;font-family:${F};color:#B8B8B8;font-size:15px;line-height:1.65;">${body}</td></tr>
<tr><td style="padding:18px 32px 12px;"><a href="${esc(buttonUrl)}" style="display:block;background:#F2F2F2;color:#0A0A0A;text-align:center;text-decoration:none;font-family:${F};font-weight:800;font-size:16px;padding:17px 20px;border-radius:12px;">${esc(button)} &rarr;</a></td></tr>
<tr><td style="padding:6px 32px 30px;font-family:${F};color:#7A7A7A;font-size:12px;line-height:1.6;">${foot}</td></tr>
</table>
<p style="font-family:${F};color:#6B6B6B;font-size:12px;margin:16px 0 0;">STRIVON &middot; <a href="${S}" style="color:#8A8A8A;">strivon.site</a> &middot; <a href="mailto:contact@strivon.site" style="color:#8A8A8A;">contact@strivon.site</a></p>
</td></tr></table></body></html>`;
}

const PERKS = `<ul style="margin:14px 0 0;padding:0 0 0 18px;color:#D9D9D9;"><li style="margin:6px 0;">A <strong style="color:#fff;">founding-member discount</strong> when paid features launch</li><li style="margin:6px 0;">Early access to the app on release day</li><li style="margin:6px 0;">Your chosen training plan, right after you confirm your email</li><li style="margin:6px 0;">Early access lasts 7 days from sign-up. To keep your account after that you choose a paid plan</li></ul>`;

export function confirmEmail({ name, plan, confirmUrl, unsubUrl }) {
  const p = PLANS[plan], S = siteUrl();
  return {
    subject: 'Confirm your STRIVON early-access spot',
    text: `Hi ${name},\n\nConfirm your email to join the STRIVON early-access list: ${confirmUrl}\n\nYour plan: ${p.name} (${S}${p.path})\nYou get a founding-member discount when paid features launch, and early access on release day.\n\nIf you did not apply, ignore this email and nothing will happen. The link works for 48 hours.\n\nUnsubscribe: ${unsubUrl}\n`,
    html: layout({ preheader: 'One tap to confirm your spot and get your plan.', banner: 'welcome', head: `You are almost in,<br>${esc(name)}.`,
      body: `<p style="margin:0 0 12px;">Confirm your email to join the STRIVON early-access list. Until you confirm, your spot is not saved.</p><p style="margin:0;">Your plan: <strong style="color:#fff;">${esc(p.name)}</strong>. <a href="${S}${p.path}" style="color:#fff;">Read it now</a>.</p>${PERKS}`,
      button: 'Confirm my spot', buttonUrl: confirmUrl,
      foot: `By confirming, you agree to receive an email when STRIVON launches. The link works for 48 hours. If you did not apply, ignore this email and nothing happens.<br><a href="${unsubUrl}" style="color:#8A8A8A;">Unsubscribe</a>` })
  };
}

export function launchEmail({ name, plan, unsubUrl }) {
  const p = PLANS[plan], S = siteUrl();
  return {
    subject: 'STRIVON is open: your early access is ready',
    text: `Hi ${name},\n\nSTRIVON is open. As an early-access member you get your founding-member discount and early access.\nOpen the app: ${S}/signup.html\nYour plan: ${p.name} (${S}${p.path})\n\nUnsubscribe: ${unsubUrl}\n`,
    html: layout({ preheader: 'Your early access is ready, with your founding-member perks.', banner: 'signin', head: `It is time,<br>${esc(name)}.`,
      body: `<p style="margin:0 0 12px;">STRIVON is open, and you were on the list. Create your account and your founding-member perks are waiting.</p>${PERKS}`,
      button: 'Open STRIVON', buttonUrl: `${S}/signup.html`,
      foot: `You are getting this because you confirmed your email for STRIVON early access.<br><a href="${unsubUrl}" style="color:#8A8A8A;">Unsubscribe</a>` })
  };
}

export function welcomeEmail({ name, plan, planUrl, unsubUrl }) {
  const p = PLANS[plan];
  return {
    subject: `You are confirmed: your ${p.name} is here`,
    text: `Hi ${name},\n\nYour email is confirmed. Your ${p.name}: ${planUrl}\n\nThis is your personal link, please do not share it. You also get a founding-member discount when paid features launch, and we email you when STRIVON opens.\n\nUnsubscribe: ${unsubUrl}\n`,
    html: layout({ preheader: `Your ${p.name} is ready.`, banner: 'mail', head: `You are in,<br>${esc(name)}.`,
      body: `<p style="margin:0 0 12px;">Your email is confirmed. Here is your <strong style="color:#fff;">${esc(p.name)}</strong>, with every exercise, set and rep.</p>${PERKS}`,
      button: 'Open my plan', buttonUrl: planUrl,
      foot: `This is your personal link, please do not share it.<br><a href="${unsubUrl}" style="color:#8A8A8A;">Unsubscribe</a>` })
  };
}

export function approvedEmail({ name, plan, accessUrl, planUrl, unsubUrl }) {
  const p = PLANS[plan];
  return {
    subject: 'You got early access to STRIVON',
    text: `Hi ${name},\n\nYou have early access to STRIVON. Open the app here and create your account with this email address: ${accessUrl}\n\nEarly-access accounts include your chosen plan (${p.name}: ${planUrl}). The AI features are for full members and are not included. Early access lasts 7 days from the day you create your account. After that your account is paused until you choose a paid plan.\n\nUnsubscribe: ${unsubUrl}\n`,
    html: layout({ preheader: 'Your early access is open.', banner: 'signin', head: `You got in,<br>${esc(name)}.`,
      body: `<p style="margin:0 0 12px;">Your early access is open. Use the button to open STRIVON, then create your account with <strong style="color:#fff;">this email address</strong>.</p><p style="margin:0 0 12px;">Your account includes your chosen plan, the <strong style="color:#fff;">${esc(p.name)}</strong>. The AI features are for full members and are not part of early access.</p><p style="margin:0 0 12px;">Early access lasts <strong style="color:#fff;">7 days</strong> from the day you create your account. After that your account is paused until you choose a paid plan.</p><p style="margin:0;"><a href="${esc(planUrl)}" style="color:#fff;">Open my plan</a></p>${PERKS}`,
      button: 'Open STRIVON', buttonUrl: accessUrl,
      foot: `This is your personal link, please do not share it.<br><a href="${unsubUrl}" style="color:#8A8A8A;">Unsubscribe</a>` })
  };
}

export async function sendMail(to, msg, unsubUrl) {
  await transport().sendMail({ from: from(), to, subject: msg.subject, text: msg.text, html: msg.html, headers: unsubUrl ? { 'List-Unsubscribe': `<${unsubUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : {} });
}
