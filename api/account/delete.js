// Permanent, self-service account + data deletion.
// Requires the password again (so a stolen session alone cannot delete the account) and an explicit typed confirmation.
import { allow, sameOrigin, send, bearer, clearSessionCookie, logError } from '../_lib/http.js';
import { limit } from '../_lib/ratelimit.js';
import { getUser, isAdmin, verifyPassword, deleteAuthUser, hashId, audit } from '../_lib/supa.js';

export const CONFIRM_PHRASE = 'DELETE MY ACCOUNT';

export default async function handler(req, res) {
  if (!allow(req, res, ['POST'])) return;
  if (!sameOrigin(req, res)) return;
  if (!(await limit(req, 'delete', 5, 3600, { strict: true }))) return send(res, 429, { error: 'Too many attempts. Try again later.' });
  try {
    const token = bearer(req);
    const user = await getUser(token);
    if (!user) return send(res, 401, { error: 'Please sign in again.' });
    const { password, confirm } = req.body || {};
    if (confirm !== CONFIRM_PHRASE) return send(res, 400, { error: `Type ${CONFIRM_PHRASE} to confirm.` });
    if (typeof password !== 'string' || !password) return send(res, 400, { error: 'Enter your password.' });
    if (await isAdmin(token)) return send(res, 409, { error: 'The owner account cannot be deleted from the app. Remove the admin role in the database first.' });
    if (!(await verifyPassword(user.email, password))) return send(res, 403, { error: 'That password is not correct.' });
    if (!(await deleteAuthUser(user.id))) return send(res, 502, { error: 'Deletion failed. Nothing was changed. Try again.' });
    await audit(hashId(user.id), 'account_deleted');       // hashed id only, no personal data
    clearSessionCookie(res);
    return send(res, 200, { ok: true });
  } catch (e) { logError('account/delete', e); return send(res, 500, { error: 'Server error' }); }
}
