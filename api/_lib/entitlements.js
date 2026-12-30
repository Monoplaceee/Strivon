// What a signed-in person may use, decided ONLY on the server from the subscriptions table (the browser's word is never trusted).
import { rpcService } from './supa.js';
import { PLANS, enforcing } from './plans.js';

/** { plan: 'starter'|'pro'|'elite'|null, status, ... }. A database failure answers plan null (closed), never a free upgrade. */
export async function getEntitlement(userId) {
  try {
    const r = await rpcService('entitlement', { p_user: userId });
    if (r.ok && r.data && typeof r.data === 'object') return r.data;
  } catch { /* closed */ }
  return { plan: null, status: 'error' };
}

export async function getUsage(userId) {
  try { const r = await rpcService('ai_usage_now', { p_user: userId }); return r.ok && r.data && typeof r.data === 'object' ? r.data : {}; } catch { return {}; }
}

/**
 * Decides whether one AI use may go ahead and, if so, counts it.
 * Returns { ok:true, release() } or { ok:false, status, code, error }.
 * release() gives the use back when the AI call failed on our side.
 * While BILLING_ENFORCE is not '1' nothing is counted or refused (the app works as it did before paid plans).
 */
export async function takeAiUse(userId, kind) {
  if (!enforcing()) return { ok: true, release: async () => {} };
  const ent = await getEntitlement(userId);
  const plan = ent.plan && PLANS[ent.plan] ? ent.plan : null;
  const limit = plan ? PLANS[plan].limits[kind] : 0;
  if (!plan || limit <= 0) {
    return { ok: false, status: 403, code: 'plan_required', error: plan ? 'This AI feature is part of Pro and Elite. You can upgrade on the plans page.' : 'The AI features need a Pro or Elite plan. See the plans page.' };
  }
  let used = -1;
  try { const r = await rpcService('ai_consume', { p_user: userId, p_kind: kind, p_limit: limit }); used = r.ok && typeof r.data === 'number' ? r.data : -2; } catch { used = -2; }
  if (used === -2) return { ok: false, status: 503, code: 'usage_unavailable', error: 'We could not check your AI allowance just now. Please try again in a moment.' };
  if (used < 0) return { ok: false, status: 429, code: 'quota', error: `You have used all ${limit} of this month's AI ${kind === 'photo' ? 'food photo analyses' : kind === 'generate' ? 'plan builds' : 'messages'} on your ${PLANS[plan].name} plan. It resets on the 1st${plan === 'elite' ? '' : ', or you can upgrade for more'}.` };
  return { ok: true, plan, release: async () => { try { await rpcService('ai_refund', { p_user: userId, p_kind: kind }); } catch { /* best effort */ } } };
}
