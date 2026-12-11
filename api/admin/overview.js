// Example admin-only endpoint. Protected twice: Edge middleware (hides it with a 404) AND this check.
import { allow, send, bearer, logError } from '../_lib/http.js';
import { limit } from '../_lib/ratelimit.js';
import { getUser, isAdmin, restService } from '../_lib/supa.js';

function notFound(res) { return send(res, 404, { error: 'Not found' }); }

export default async function handler(req, res) {
  if (!allow(req, res, ['GET'])) return;
  if (!(await limit(req, 'admin', 60, 60))) return send(res, 429, { error: 'Too many requests' });
  try {
    const token = bearer(req);
    const user = await getUser(token);
    if (!user || !(await isAdmin(token))) return notFound(res);   // same answer as a missing route
    const count = async (table) => {
      const r = await restService(`${table}?select=count`, { headers: { Prefer: 'count=exact', Range: '0-0' } });
      const m = /\/(\d+)$/.exec(r.headers.get('content-range') || '');
      return m ? Number(m[1]) : 0;
    };
    // Aggregate numbers only. The admin panel does not browse users' private documents.
    return send(res, 200, { profiles: await count('profiles'), documents: await count('user_documents'), marketing_optins: await (async () => {
      const r = await restService('email_preferences?marketing_email=eq.true&select=count', { headers: { Prefer: 'count=exact', Range: '0-0' } });
      const m = /\/(\d+)$/.exec(r.headers.get('content-range') || ''); return m ? Number(m[1]) : 0; })() });
  } catch (e) { logError('admin/overview', e); return notFound(res); }
}
