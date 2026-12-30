// The three paid plans. There is NO free plan. Prices here are what the pricing page shows (USD); the amount actually charged is the price of the
// matching product in the payment provider (Creem), so the two must be kept equal (tests/billing.test.js checks the page against this file).
export const PLAN_ORDER = ['starter', 'pro', 'elite'];

export const PLANS = {
  starter: { name: 'Starter', month: 4.99, year: 39.99, limits: { generate: 0, assist: 0, photo: 0 } },
  pro:     { name: 'Pro',     month: 9.99, year: 79.99, limits: { generate: 20, assist: 100, photo: 30 } },
  elite:   { name: 'Elite',   month: 14.99, year: 119.99, limits: { generate: 50, assist: 300, photo: 100 } }
};

export const INTERVALS = ['month', 'year'];
export const AI_KINDS = ['generate', 'assist', 'photo'];

/** Billing is switched on for real only when BILLING_ENFORCE=1. Until then the app behaves exactly as before the paid plans existed. */
export function enforcing() { return process.env.BILLING_ENFORCE === '1'; }

/** Server-side product ids (Creem), set in Vercel as CREEM_PRODUCT_<PLAN>_<MONTH|YEAR>. Never sent to the browser. */
export function productId(plan, interval) {
  return (process.env[`CREEM_PRODUCT_${String(plan).toUpperCase()}_${String(interval).toUpperCase()}`] || '').trim();
}
export function planFromProduct(id) {
  if (!id) return null;
  for (const p of PLAN_ORDER) for (const i of INTERVALS) if (productId(p, i) === id) return { plan: p, interval: i };
  return null;
}
export function paymentsConfigured() {
  return !!(process.env.CREEM_API_KEY && process.env.CREEM_WEBHOOK_SECRET && PLAN_ORDER.every((p) => INTERVALS.every((i) => productId(p, i))));
}
