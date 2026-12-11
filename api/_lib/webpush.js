// Web Push without dependencies: VAPID (RFC 8292) + message encryption (RFC 8291, aes128gcm).
import { createECDH, createPrivateKey, createCipheriv, createSign, hkdfSync, randomBytes } from 'node:crypto';

const b64u = (b) => Buffer.from(b).toString('base64url');
const unb64u = (s) => Buffer.from(String(s), 'base64url');

// Only real browser push services are allowed as targets (stops anyone pointing the server at an internal address).
const HOSTS = [/(^|\.)fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/];
export function allowedEndpoint(url) {
  try { const u = new URL(url); return u.protocol === 'https:' && !u.port && u.href.length <= 800 && HOSTS.some((r) => r.test(u.hostname)); } catch { return false; }
}

export function generateVapidKeys() {
  const e = createECDH('prime256v1'); e.generateKeys();
  return { publicKey: b64u(e.getPublicKey()), privateKey: b64u(e.getPrivateKey()) };
}

function vapidJwt(audience, subject, publicKey, privateKey) {
  const pub = unb64u(publicKey);
  const key = createPrivateKey({ key: { kty: 'EC', crv: 'P-256', x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33, 65)), d: privateKey }, format: 'jwk' });
  const head = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const body = b64u(JSON.stringify({ aud: audience, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject }));
  const sig = createSign('SHA256').update(`${head}.${body}`).sign({ key, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${b64u(sig)}`;
}

/** Encrypts a payload for one subscription (p256dh = browser public key, auth = browser secret, both base64url). */
export function encrypt(payload, p256dh, auth, { salt = randomBytes(16), ephemeral } = {}) {
  const uaPub = unb64u(p256dh), authSecret = unb64u(auth);
  if (uaPub.length !== 65 || uaPub[0] !== 4 || authSecret.length < 16) throw new Error('bad subscription keys');
  const as = createECDH('prime256v1'); if (ephemeral) as.setPrivateKey(ephemeral); else as.generateKeys();
  const asPub = as.getPublicKey();
  const secret = as.computeSecret(uaPub);
  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0'), uaPub, asPub]);
  const ikm = Buffer.from(hkdfSync('sha256', secret, authSecret, keyInfo, 32));
  const cek = Buffer.from(hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
  const data = Buffer.concat([Buffer.from(payload), Buffer.from([2])]);        // 0x02 = last (only) record
  if (data.length > 3900) throw new Error('payload too large');
  const c = createCipheriv('aes-128-gcm', cek, nonce);
  const ct = Buffer.concat([c.update(data), c.final(), c.getAuthTag()]);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([asPub.length]), asPub, ct]);
}

/** Sends one push. Returns { ok, status, gone } where gone = the subscription no longer exists (delete it). */
export async function sendPush(sub, payloadObj, { publicKey, privateKey, subject }, { ttl = 3600 } = {}) {
  if (!allowedEndpoint(sub.endpoint)) return { ok: false, status: 0, gone: true };
  const body = encrypt(JSON.stringify(payloadObj), sub.p256dh, sub.auth);
  const jwt = vapidJwt(new URL(sub.endpoint).origin, subject, publicKey, privateKey);
  const r = await fetch(sub.endpoint, {
    method: 'POST',
    headers: { Authorization: `vapid t=${jwt}, k=${publicKey}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: 'normal' },
    body, signal: AbortSignal.timeout(8000), redirect: 'manual'
  });
  return { ok: r.status >= 200 && r.status < 300, status: r.status, gone: r.status === 404 || r.status === 410 };
}
