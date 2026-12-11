// Called every 5 minutes by the database scheduler (pg_cron). Sends the reminders that are due. Protected by a shared secret.
import { timingSafeEqual } from 'node:crypto';
import { allow, send, logError } from '../_lib/http.js';
import { rpcService } from '../_lib/supa.js';
import { sendPush } from '../_lib/webpush.js';

const BY_KIND = {
  meals: [['Log your meals', 'Add what you ate today so your plan stays accurate.'], ['Dinner time', 'Log your meals and see how your day adds up.']],
  water: [['Drink some water', 'A glass now keeps your energy up.'], ['Hydration check', 'Time for a glass of water.']],
  streak: [['Your streak is at risk', 'You have not trained today. Even a short session keeps it alive.'], ['Do not break the chain', 'A quick workout tonight keeps your streak going.']]
};
const NUDGE = [['Still in bed?', 'Get up now. Your day will not wait.'], ['Time to get up', 'Open STRIVON and tap I\'m up.'], ['Wake up', 'Your alarm is still going.'], ['Up you get', 'Your plan for today is ready.'], ['Last call', 'Open STRIVON and start your day.']];
const ALARM = Object.fromEntries([['alarm', [['Good morning', 'Time to get up. Your day is ready.'], ['Rise and shine', 'Up you get. Today starts now.']]], ...Array.from({ length: 20 }, (_, i) => ['alarm' + (i + 2), [NUDGE[i % NUDGE.length]]])]);
const MESSAGES = [
  ['Time to train', 'Your workout is ready. Even 20 minutes counts.'],
  ['Keep the streak alive', 'One session today keeps your streak going.'],
  ['Show up for yourself', 'Open STRIVON and knock out today\'s plan.'],
  ['Your plan is waiting', 'Tap to start. Your coach adjusted today for you.'],
  ['Small steps, big results', 'Log a workout or a meal and keep your momentum.']
];
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

export default async function handler(req, res) {
  if (!allow(req, res, ['POST'])) return;
  const secret = process.env.CRON_SECRET || '';
  if (secret.length < 24 || !same(req.headers['x-cron-secret'] || '', secret)) return send(res, 401, { error: 'Unauthorized' });
  const v = { publicKey: process.env.VAPID_PUBLIC_KEY || '', privateKey: process.env.VAPID_PRIVATE_KEY || '', subject: process.env.VAPID_SUBJECT || 'mailto:Monoplaceee@gmail.com' };
  if (!v.publicKey || !v.privateKey) return send(res, 503, { error: 'Not configured' });
  try {
    const due = await rpcService('push_claim_due');
    if (!due.ok) return send(res, 502, { error: 'Database error' });
    const weekly = {};
    for (const s of (due.data || []).filter((x) => x.kind === 'weekly')) { const w = await rpcService('push_weekly_count', { p_sub: s.id }); weekly[s.id] = w.ok && Number.isFinite(Number(w.data)) ? Number(w.data) : null; }
    const jobs = (due.data || []).map((s) => {
      if (s.kind === 'weekly') {
        const n = weekly[s.id];
        const body = n === null ? 'Your score and next week\'s plan are ready.' : n === 0 ? 'No workouts logged this week. See your score and plan an easy restart.' : n + ' workout' + (n === 1 ? '' : 's') + ' this week. See your score and next week\'s plan.';
        return { s, msg: { title: 'Your week in review', body, url: '/app/?go=week', kind: 'weekly' }, ttl: 43200 };
      }
      const pool = ALARM[s.kind] || BY_KIND[s.kind] || (s.kind && s.kind.startsWith('water') ? BY_KIND.water : MESSAGES);
      const [title, body] = pool[Math.floor(Math.random() * pool.length)];
      const isAlarm = !!ALARM[s.kind];
      const kind = isAlarm ? 'alarm' : s.kind && s.kind.startsWith('water') ? 'water' : (s.kind || 'workout');
      return { s, msg: { title, body, url: isAlarm ? '/app/?alarm=1' : '/app/', kind, seq: isAlarm ? (+s.kind.slice(5) || 1) : 0 }, ttl: isAlarm ? 240 : 7200 };
    });
    const out = await rpcService('push_claim_outbox');                          // event notifications: ban, appeal decision, new appeal
    for (const o of (out.ok && out.data) || []) jobs.push({ s: o, msg: { title: o.title, body: o.body, url: o.url || '/app/', kind: 'account' }, ttl: 86400 });
    const list = jobs;
    let sent = 0, gone = 0, failed = 0;
    for (let i = 0; i < list.length; i += 10) {
      await Promise.all(list.slice(i, i + 10).map(async ({ s, msg, ttl }) => {
        const r = await sendPush(s, msg, v, { ttl }).catch(() => ({ ok: false, gone: false }));
        await rpcService('push_result', { p_id: s.id, p_ok: !!r.ok, p_gone: !!r.gone }).catch(() => {});
        if (r.ok) sent++; else if (r.gone) gone++; else failed++;
      }));
    }
    return send(res, 200, { due: list.length, sent, gone, failed });
  } catch (e) { logError('push/tick', e); return send(res, 500, { error: 'Server error' }); }
}
