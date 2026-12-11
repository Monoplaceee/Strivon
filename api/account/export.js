// GDPR/portability: sends the signed-in user a JSON file with everything we hold about them.
import { allow, send, bearer, logError } from '../_lib/http.js';
import { limit } from '../_lib/ratelimit.js';
import { getUser, rpcAsUser } from '../_lib/supa.js';

export default async function handler(req, res) {
  if (!allow(req, res, ['GET'])) return;
  if (!(await limit(req, 'export', 5, 3600, { strict: true }))) return send(res, 429, { error: 'Too many requests' });
  try {
    const token = bearer(req);
    const user = await getUser(token);
    if (!user) return send(res, 401, { error: 'Please sign in again.' });
    const r = await rpcAsUser(token, 'export_my_data');   // runs as the user: RLS applies
    if (!r.ok) return send(res, 502, { error: 'Export failed' });
    const data = { account: { id: user.id, email: user.email, created_at: user.created_at }, ...r.data };
    res.setHeader('Content-Disposition', 'attachment; filename="my-data.json"');
    return send(res, 200, data);
  } catch (e) { logError('account/export', e); return send(res, 500, { error: 'Server error' }); }
}
