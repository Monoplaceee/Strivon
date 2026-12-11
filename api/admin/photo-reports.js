// Owner-only review of flagged food photos. Hidden by the edge middleware (404 for everybody else) AND re-checked here.
//   GET  -> { reports: [...] }       newest first, with the person's email and how many times they were flagged
//   POST { id, action: 'dismiss' | 'warn' | 'ban', days?: 1..365 (omit = permanent), note?: string }
// The picture is never stored, so a report holds only the verdict, one neutral sentence and the time.
import { allow, send, bearer, logError, sameOrigin } from '../_lib/http.js';
import { limit } from '../_lib/ratelimit.js';
import { getUser, isAdmin, restService } from '../_lib/supa.js';
import { cfg } from '../_lib/config.js';

const notFound = (res) => send(res, 404, { error: 'Not found' });
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

async function emailOf(uid) {
  try {
    const h = { apikey: cfg.service }; if (!String(cfg.service).startsWith('sb_secret_')) h.Authorization = `Bearer ${cfg.service}`;
    const r = await fetch(`${cfg.url}/auth/v1/admin/users/${encodeURIComponent(uid)}`, { headers: h, signal: AbortSignal.timeout(5000) });
    if (!r.ok) return '';
    const u = await r.json(); return (u && u.email) || '';
  } catch { return ''; }
}
const rows = async (path) => { const r = await restService(path); return r.ok ? r.json() : null; };

export default async function handler(req, res) {
  if (!allow(req, res, ['GET', 'POST'])) return;
  if (req.method === 'POST' && !sameOrigin(req, res)) return;
  if (!(await limit(req, 'admin-photo', 120, 60))) return send(res, 429, { error: 'Too many requests' });
  try {
    const token = bearer(req), admin = await getUser(token);
    if (!admin || !(await isAdmin(token))) return notFound(res);

    if (req.method === 'GET') {
      const list = await rows('photo_reports?select=*&order=created_at.desc&limit=100');
      if (!list) return send(res, 502, { error: 'Database error' });
      const uids = [...new Set(list.map((x) => x.user_id))].slice(0, 40);
      const emails = {}; await Promise.all(uids.map(async (u) => { emails[u] = await emailOf(u); }));
      const counts = {}; for (const x of list) { const c = counts[x.user_id] || (counts[x.user_id] = { total: 0, day: 0 }); c.total++; if (Date.parse(x.created_at) > Date.now() - 86400000) c.day++; }
      return send(res, 200, { reports: list.map((x) => ({ id: x.id, uid: x.user_id, email: emails[x.user_id] || '(unknown)', verdict: x.verdict, note: x.note, status: x.status, actionNote: x.action_note, at: Date.parse(x.created_at), decidedAt: x.decided_at ? Date.parse(x.decided_at) : null, flags: counts[x.user_id] })) });
    }

    let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }
    const id = b && Number.isInteger(b.id) ? b.id : 0, action = b && b.action, note = clean(b && b.note, 300);
    if (!id || !['dismiss', 'warn', 'ban'].includes(action)) return send(res, 400, { error: 'That request was not valid.' });
    const got = await rows(`photo_reports?id=eq.${id}&select=*`); const rep = got && got[0];
    if (!rep) return send(res, 404, { error: 'That report no longer exists.' });
    if (rep.status !== 'open') return send(res, 409, { error: 'That report was already handled.' });
    const patch = (status, ids) => restService(`photo_reports?${ids}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status, action_note: note || null, decided_at: new Date().toISOString() }) });

    if (action === 'dismiss') { await patch('dismissed', `id=eq.${id}`); return send(res, 200, { ok: true }); }

    if (action === 'warn') {
      await restService('push_outbox', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ user_id: rep.user_id, title: 'A warning from STRIVON', body: 'Please only send photos of food. Repeated misuse can lead to a ban.', url: '/app/' }) });
      await patch('warned', `id=eq.${id}`); return send(res, 200, { ok: true });
    }

    // ban: write the same ban document the admin panel writes, so the app, the database and the appeal flow all treat it normally
    if (rep.user_id === admin.id) return send(res, 400, { error: 'You cannot ban your own account.' });
    if (note.length < 5) return send(res, 400, { error: 'Write a short note (at least 5 characters). The person sees it.' });
    let until = null;
    if (b.days !== undefined && b.days !== null && b.days !== '') { const d = Number(b.days); if (!Number.isInteger(d) || d < 1 || d > 365) return send(res, 400, { error: 'Days must be a whole number from 1 to 365.' }); until = Date.now() + d * 86400000; }
    const email = await emailOf(rep.user_id);
    const record = { v: 3, uid: rep.user_id, key: null, scope: 'account', category: rep.verdict === 'not_food' ? 'misuse' : 'abuse', reason: note, bannedAt: Date.now(), until, by: admin.id, emails: email ? [email] : [], names: [] };
    const w = await restService('docs?on_conflict=coll,id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ coll: 'bans', id: rep.user_id, owner: admin.id, data: record }) });
    if (!w.ok) { logError('admin/photo-reports', new Error('ban write ' + w.status)); return send(res, 502, { error: 'Could not write the ban. Nothing was changed.' }); }
    await patch('banned', `user_id=eq.${rep.user_id}&status=eq.open`);
    return send(res, 200, { ok: true });
  } catch (e) { logError('admin/photo-reports', e); return send(res, 500, { error: 'Server error' }); }
}
