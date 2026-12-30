// One-click unsubscribe (RFC 8058) + a plain link for people. No login needed: the secret token is the proof.
//   POST /api/unsubscribe?token=...   (mail clients send "List-Unsubscribe=One-Click")  -> unsubscribes immediately
//   GET  /api/unsubscribe?token=...   -> shows a page with one button (so link scanners cannot unsubscribe people by accident)
// Put these headers on every marketing e-mail:
//   List-Unsubscribe: <https://YOUR-DOMAIN/api/unsubscribe?token=TOKEN>
//   List-Unsubscribe-Post: List-Unsubscribe=One-Click
import { allow, send, logError } from './_lib/http.js';
import { limit } from './_lib/ratelimit.js';
import { rpcService } from './_lib/supa.js';
import { waitlistHandler } from './_lib/waitlist.js';
import { billingHandler } from './_lib/billing.js';

// The body is read here (not by Vercel) so the payment webhook's signature can be checked against the exact bytes that were sent.
export const config = { api: { bodyParser: false } };
async function readBody(req) {
  if (req.body !== undefined || req.method === 'GET' || req.method === 'HEAD' || typeof req.on !== 'function') return;
  const chunks = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > 1_000_000) { req.body = undefined; return; } chunks.push(c); }
  const raw = Buffer.concat(chunks); req.rawBody = raw.toString('utf8');
  if (/json/i.test(req.headers['content-type'] || '')) { try { req.body = JSON.parse(req.rawBody); } catch { req.body = undefined; } }
  else req.body = req.rawBody;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const page = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><link rel="stylesheet" href="/css/app.css"></head><body><main id="main" class="narrow card stack"><h1>${title}</h1>${body}<p><a href="/">Back to the app</a></p></main></body></html>`;

export default async function handler(req, res) {
  await readBody(req);
  if (req.query && req.query.bill) return billingHandler(req, res);   // /api/billing is rewritten to this file too (function limit)
  if (req.query && req.query.wl) return waitlistHandler(req, res);   // /api/waitlist is rewritten to this file (function limit)
  if (!allow(req, res, ['GET', 'POST'])) return;
  if (!(await limit(req, 'unsub', 30, 3600))) return send(res, 429, { error: 'Too many requests' });
  const token = String((req.query && req.query.token) || '');
  try {
    if (req.method === 'GET') {
      const valid = UUID.test(token);
      return send(res, 200, page('Unsubscribe from emails', valid
        ? `<p>Stop receiving marketing emails? Account and service emails (like password resets) are not affected.</p><form method="post" action="/api/unsubscribe?token=${token}"><button class="btn primary" type="submit">Yes, unsubscribe me</button></form>`
        : '<p>This link is not valid. You can also turn marketing emails off in <a href="/account.html">your account</a>.</p>'));
    }
    if (UUID.test(token)) await rpcService('unsubscribe_by_token', { tok: token });
    // Same answer whether or not the token existed: no way to probe which tokens are real.
    const wantsJson = /json/.test(req.headers.accept || '') && !/html/.test(req.headers.accept || '');
    return wantsJson ? send(res, 200, { ok: true }) : send(res, 200, page('You are unsubscribed', '<p>You will not get marketing emails from us any more.</p>'));
  } catch (e) { logError('unsubscribe', e); return send(res, 500, page('Something went wrong', '<p>Please try again, or turn marketing emails off in your account.</p>')); }
}
