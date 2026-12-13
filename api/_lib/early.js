// Early-access gate. While STRIVON is "coming soon", only people who entered the secret code can open the app.
// The code lives ONLY in the server env var EARLY_ACCESS_CODE. The browser gets an HttpOnly cookie holding an
// HMAC derived from the code (never the code itself). Changing the env var signs everyone out of early access.
export const EA_COOKIE = 'strivon_ea';
export const EA_MAX_AGE = 60 * 60 * 24 * 90;   // 90 days

export async function eaToken(code) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(code), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode('strivon-early-access-v1')));
  return Array.from(sig, b => b.toString(16).padStart(2, '0')).join('');
}

export function sameStr(a, b) {               // constant-time for equal lengths
  a = String(a); b = String(b);
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}

// Waitlist pass: handed out only by /api/waitlist after an approved member opens their personal link. It opens the
// sign-up / sign-in pages and the app, but NOT the AI routes, and accounts made with it are limited to tier "waitlist".
export const WL_COOKIE = 'strivon_wl';
export async function wlToken(code) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(code), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode('strivon-waitlist-v1')));
  return Array.from(sig, b => b.toString(16).padStart(2, '0')).join('');
}
export function readCookie(header, name) {
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) { try { return decodeURIComponent(part.slice(i + 1).trim()); } catch { return ''; } }
  }
  return '';
}
/** 'full' (secret code), 'waitlist' (approved member pass) or null. */
export async function accessLevel(cookieHeader) {
  const secret = (process.env.EARLY_ACCESS_CODE || '').toUpperCase();
  if (!secret) return null;
  try {
    if (sameStr(readCookie(cookieHeader, EA_COOKIE), await eaToken(secret))) return 'full';
    const w = readCookie(cookieHeader, WL_COOKIE);
    if (w && sameStr(w, await wlToken(secret))) return 'waitlist';
  } catch { /* closed */ }
  return null;
}
