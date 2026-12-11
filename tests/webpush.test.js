import test from 'node:test';
import assert from 'node:assert/strict';
import { createECDH, createDecipheriv, createVerify, createPublicKey, hkdfSync, randomBytes } from 'node:crypto';
import { encrypt, generateVapidKeys, allowedEndpoint, sendPush } from '../api/_lib/webpush.js';
import { mockFetch } from './helpers.js';

// A browser's side of RFC 8291: derive the same keys from ITS private key and decrypt.
function browserDecrypt(body, ua, authSecret) {
  const salt = body.subarray(0, 16), idlen = body[20], asPub = body.subarray(21, 21 + idlen), ct = body.subarray(21 + idlen);
  const uaPub = ua.getPublicKey(), secret = ua.computeSecret(asPub);
  const ikm = Buffer.from(hkdfSync('sha256', secret, authSecret, Buffer.concat([Buffer.from('WebPush: info\0'), uaPub, asPub]), 32));
  const cek = Buffer.from(hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
  const d = createDecipheriv('aes-128-gcm', cek, nonce); d.setAuthTag(ct.subarray(ct.length - 16));
  const pt = Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]);
  assert.equal(pt[pt.length - 1], 2);
  return pt.subarray(0, pt.length - 1).toString();
}
const mkSub = () => { const ua = createECDH('prime256v1'); ua.generateKeys(); const auth = randomBytes(16); return { ua, auth, sub: { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', p256dh: ua.getPublicKey().toString('base64url'), auth: auth.toString('base64url') } }; };

test('webpush: a browser can decrypt what we encrypt (RFC 8291 layout)', () => {
  const { ua, auth, sub } = mkSub();
  const msg = JSON.stringify({ title: 'Time to train', body: 'Ünïcode ok 💪' });
  const body = encrypt(msg, sub.p256dh, sub.auth);
  assert.equal(body.readUInt32BE(16), 4096); assert.equal(body[20], 65);
  assert.equal(browserDecrypt(body, ua, auth), msg);
});
test('webpush: wrong auth secret cannot decrypt', () => {
  const { ua, sub } = mkSub(); const body = encrypt('secret', sub.p256dh, sub.auth);
  assert.throws(() => browserDecrypt(body, ua, randomBytes(16)));
});
test('webpush: rejects bad keys and oversize payloads', () => {
  const { sub } = mkSub();
  assert.throws(() => encrypt('x', 'AAAA', sub.auth)); assert.throws(() => encrypt('x'.repeat(4000), sub.p256dh, sub.auth));
});
test('webpush: only real push services are allowed as targets', () => {
  for (const u of ['https://fcm.googleapis.com/fcm/send/x', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://web.push.apple.com/x', 'https://wns2-par02p.notify.windows.com/w/?token=x']) assert.equal(allowedEndpoint(u), true, u);
  for (const u of ['http://fcm.googleapis.com/x', 'https://evil.com/x', 'https://169.254.169.254/x', 'https://fcm.googleapis.com.evil.com/x', 'https://localhost/x', 'https://fcm.googleapis.com:8443/x', 'nonsense']) assert.equal(allowedEndpoint(u), false, u);
});
test('webpush: the VAPID signature verifies with the public key and names the push service', async () => {
  const keys = generateVapidKeys(); const { sub } = mkSub();
  const calls = mockFetch([(u) => u.startsWith('https://fcm.googleapis.com') ? new Response(null, { status: 201 }) : undefined]);
  const r = await sendPush(sub, { title: 'x' }, { ...keys, subject: 'mailto:a@b.co' });
  assert.equal(r.ok, true);
  const h = calls[0].init.headers, m = /^vapid t=([^,]+), k=(.+)$/.exec(h.Authorization); assert.ok(m); assert.equal(m[2], keys.publicKey);
  const [hd, bd, sg] = m[1].split('.'); const claims = JSON.parse(Buffer.from(bd, 'base64url'));
  assert.equal(claims.aud, 'https://fcm.googleapis.com'); assert.ok(claims.exp > Date.now() / 1000);
  const pub = Buffer.from(keys.publicKey, 'base64url');
  const pk = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') }, format: 'jwk' });
  assert.equal(createVerify('SHA256').update(`${hd}.${bd}`).verify({ key: pk, dsaEncoding: 'ieee-p1363' }, Buffer.from(sg, 'base64url')), true);
  assert.equal(h['Content-Encoding'], 'aes128gcm');
});
test('webpush: 404/410 means the subscription is gone', async () => {
  const keys = generateVapidKeys(); const { sub } = mkSub();
  mockFetch([() => new Response(null, { status: 410 })]);
  assert.deepEqual(await sendPush(sub, {}, { ...keys, subject: 'mailto:a@b.co' }), { ok: false, status: 410, gone: true });
});
