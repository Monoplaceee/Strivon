// Reminder notifications. GET = the public key the browser needs. POST = save this device's subscription (or send a test).
// DELETE = stop reminders on this device. All writes need a signed-in user and go through database functions.
import { allow, sameOrigin, send, bearer, logError } from '../_lib/http.js';
import { limit } from '../_lib/ratelimit.js';
import { getUser, rpcService } from '../_lib/supa.js';
import { allowedEndpoint, sendPush } from '../_lib/webpush.js';

const vapid = () => ({ publicKey: process.env.VAPID_PUBLIC_KEY || '', privateKey: process.env.VAPID_PRIVATE_KEY || '', subject: process.env.VAPID_SUBJECT || 'mailto:Monoplaceee@gmail.com' });
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
/** Whitelists the notification choices; returns null for anything malformed so nothing odd reaches the database. */
function cleanPrefs(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  const on = (o, d) => (o && typeof o.on === 'boolean' ? o.on : d);
  const time = (o, d) => (o && o.time !== undefined ? (typeof o.time === 'string' && TIME.test(o.time) ? o.time : null) : d);
  const w = p.workout || {}, m = p.meals || {}, al = p.alarm || {};
  let days = [0, 1, 2, 3, 4, 5, 6];
  if (w.days !== undefined) { if (!Array.isArray(w.days) || !w.days.length || w.days.length > 7 || w.days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) return null; days = [...new Set(w.days)].sort(); }
  let adays = [0, 1, 2, 3, 4, 5, 6];
  if (al.days !== undefined) { if (!Array.isArray(al.days) || !al.days.length || al.days.length > 7 || al.days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) return null; adays = [...new Set(al.days)].sort(); }
  const wt = time(w, '18:00'), mt = time(m, '19:30'), at = time(al, '07:00');
  if (wt === null || mt === null || at === null) return null;
  return { workout: { on: on(w, true), time: wt, days }, meals: { on: on(m, false), time: mt }, water: { on: on(p.water, false) }, streak: { on: on(p.streak, true) }, account: { on: on(p.account, true) }, weekly: { on: on(p.weekly, true) }, alarm: { on: on(al, false), time: at, days: adays, repeat: al.repeat === undefined ? true : al.repeat === true } };
}
const b64 = (s, min, max) => typeof s === 'string' && /^[A-Za-z0-9_-]+$/.test(s) && s.length >= min && s.length <= max;

export default async function handler(req, res) {
  if (!allow(req, res, ['GET', 'POST', 'DELETE'])) return;
  if (!sameOrigin(req, res)) return;
  const v = vapid();
  if (req.method === 'GET') {
    if (!v.publicKey || !v.privateKey) return send(res, 503, { error: 'Notifications are not set up on this server yet.' });
    return send(res, 200, { publicKey: v.publicKey });
  }
  try {
    const user = await getUser(bearer(req));
    if (!user) return send(res, 401, { error: 'Please sign in again.' });
    if (!(await limit(req, 'push', 30, 3600, { who: user.id }))) return send(res, 429, { error: 'Too many requests. Try again later.' });
    const b = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch { return null; } })() : req.body;
    if (!b || typeof b !== 'object') return send(res, 400, { error: 'That request was not valid.' });

    if (req.method === 'DELETE') {
      if (!allowedEndpoint(b.endpoint)) return send(res, 400, { error: 'That request was not valid.' });
      await rpcService('push_remove', { p_user: user.id, p_endpoint: b.endpoint });
      return send(res, 200, { ok: true });
    }

    if (b.action === 'alarm-done') {            // the person is up: stop today's repeats on this device
      if (!allowedEndpoint(b.endpoint)) return send(res, 400, { error: 'That request was not valid.' });
      await rpcService('push_alarm_done', { p_user: user.id, p_endpoint: b.endpoint });
      return send(res, 200, { ok: true });
    }

    if (b.action === 'test') {
      if (!(await limit(req, 'push-test', 3, 3600, { who: user.id }))) return send(res, 429, { error: 'You can send 3 test notifications an hour.' });
      const subs = await rpcService('push_for_user', { p_user: user.id });
      if (!subs.ok || !subs.data || !subs.data.length) return send(res, 404, { error: 'Turn notifications on first.' });
      let sent = 0;
      for (const s of subs.data) {
        const r = await sendPush(s, { title: 'Notifications are on', body: 'Reminders will show up here. See you at your next workout.', url: '/app/', kind: 'test' }, v).catch(() => ({ ok: false }));
        if (r.ok) sent++; else if (r.gone) await rpcService('push_remove', { p_user: user.id, p_endpoint: s.endpoint });
      }
      return send(res, sent ? 200 : 502, sent ? { ok: true, sent } : { error: 'The test could not be delivered.' });
    }

    const sub = b.subscription || {}, keys = sub.keys || {};
    const prefs = cleanPrefs(b.prefs || { workout: { on: true, time: b.time, days: b.days } });
    if (!allowedEndpoint(sub.endpoint) || !b64(keys.p256dh, 80, 100) || !b64(keys.auth, 16, 40) || !prefs
      || typeof b.tz !== 'string' || b.tz.length > 60 || !/^[A-Za-z0-9_+\-/]+$/.test(b.tz)) return send(res, 400, { error: 'That request was not valid.' });
    const r = await rpcService('push_upsert', { p_user: user.id, p_endpoint: sub.endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth, p_tz: b.tz, p_prefs: prefs });
    if (!r.ok) return send(res, 502, { error: 'Could not save that.' });
    if (r.data !== true) return send(res, 400, { error: 'Could not save that. You can have notifications on at most 5 devices.' });
    return send(res, 200, { ok: true });
  } catch (e) { logError('push/subscribe', e); return send(res, 500, { error: 'Server error' }); }
}
