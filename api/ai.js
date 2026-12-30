// AI proxy: the browser never sees the Google API key. It lives ONLY in the GEMINI_API_KEY environment variable.
//   POST /api/ai  { messages: [{role:'user'|'assistant', content:string}] | input:string, json?:boolean, stream?:boolean }
//   -> { text }                          (json:true asks Gemini for strict JSON; stream:false)
//   -> application/x-ndjson lines {"d":"delta"} ... {"done":true}   (stream:true, used by the coach chat)
// Protections: signed-in users only, same-origin only, per-user + per-IP rate limits, size caps, nothing logged.
import { allow, send, sameOrigin, bearer, logError, clientIp } from './_lib/http.js';
import { limit, memLimit } from './_lib/ratelimit.js';
import { getUser } from './_lib/supa.js';
import { takeAiUse } from './_lib/entitlements.js';

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const MAX_CHARS = 120000, MAX_MSGS = 30, MAX_MSG_CHARS = 100000;   // the biggest real prompt is far smaller; huge ones only cost money
const SYSTEM = 'You are the assistant inside STRIVON, a fitness, training and nutrition app. Give practical, safe, encouraging guidance. ' +
  'You are not a doctor: do not diagnose or treat medical conditions, and tell people to see a professional for pain, injury, illness, pregnancy, eating disorders or medication questions. ' +
  'Never help with extreme dieting, dangerous training or performance-enhancing drugs. Follow the output format the request asks for exactly.';

export function models(plan) {
  const first = ((plan === 'elite' && process.env.GEMINI_MODEL_ELITE) || process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim();   // Elite may use a stronger model (optional env var)
  return [...new Set([first, 'gemini-3.6-flash', 'gemini-3.5-flash-lite'])].filter((m) => /^[a-z0-9.\-]{3,60}$/.test(m));
}

function normalize(body) {
  let msgs = body && body.messages;
  if (!msgs && body && typeof body.input === 'string') msgs = [{ role: 'user', content: body.input }];
  if (!Array.isArray(msgs) || msgs.length === 0 || msgs.length > MAX_MSGS) return null;
  let total = 0; const out = [];
  for (const m of msgs) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string' || !m.content.trim() || m.content.length > MAX_MSG_CHARS) return null;
    total += m.content.length;
    out.push({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] });
  }
  if (total > MAX_CHARS || out[out.length - 1].role !== 'user') return null;
  return out;
}

async function callGemini(model, key, payload, stream, signal) {
  const url = `${BASE}/${model}:${stream ? 'streamGenerateContent?alt=sse' : 'generateContent'}`;
  return fetch(url, { method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal });
}
const textOf = (j) => ((j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map((p) => (p && p.text) || '').join('');

export default async function handler(req, res) {
  if (!allow(req, res, ['POST'])) return;
  if (!sameOrigin(req, res)) return;
  const key = process.env.GEMINI_API_KEY;
  if (!key) return send(res, 503, { error: 'The AI is not set up on this server yet.' });
  try {
    const token = bearer(req);
    const user = await getUser(token);
    if (!user) return send(res, 401, { error: 'Please sign in again.' });
    if (user.app_metadata && user.app_metadata.tier === 'waitlist') return send(res, 403, { error: 'The AI features are for full members. Your early-access account includes your chosen training plan.', code: 'ai_locked' });
    const ipOk = await limit(req, 'ai-ip', 120, 3600, { who: clientIp(req) });
    const userOk = (await limit(req, 'ai-user', 60, 3600, { who: user.id })) && (await limit(req, 'ai-day', 250, 86400, { who: user.id })) && (await limit(req, 'ai-burst', 8, 60, { who: user.id }));
    const floor = memLimit('ai', user.id, 60, 3600);
    if (!ipOk || !userOk || !floor) return send(res, 429, { error: 'You have used a lot of AI today. Please try again later.' });

    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
    const contents = normalize(body);
    if (!contents) return send(res, 400, { error: 'That request was not valid.' });
    const wantJson = body.json === true, stream = body.stream === true && !wantJson;
    // plan builds (JSON) and assistant/coach messages are counted separately against the monthly allowance of the person's plan
    const use = await takeAiUse(user.id, wantJson ? 'generate' : 'assist');
    if (!use.ok) return send(res, use.status, { error: use.error, code: use.code });
    const payload = {
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents,
      generationConfig: { temperature: wantJson ? 0.5 : 0.7, maxOutputTokens: wantJson ? 12000 : 4000, thinking_level: 'low', ...(wantJson ? { responseMimeType: 'application/json' } : {}) }
    };
    const t0 = Date.now(); const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 55000);
    try {
      let up = null;
      for (const m of models(use.plan)) {
        up = await callGemini(m, key, payload, stream, ctl.signal);
        if (up.status === 400) {                // some models reject a thinking level: retry once without it
          const { thinking_level: _t, ...gc } = payload.generationConfig;
          up = await callGemini(m, key, { ...payload, generationConfig: gc }, stream, ctl.signal);
        }
        if (up.status !== 404) break;          // 404 = that model name is retired: try the next one
      }
      if (!up || !up.ok) {
        const st = up ? up.status : 502;
        await use.release();
        logError('ai', new Error('upstream ' + st + ' after ' + (Date.now() - t0) + 'ms'));
        return send(res, st === 429 ? 429 : 502, { error: st === 429 ? 'The AI is busy right now. Try again in a minute.' : 'The AI could not answer right now.' });
      }
      if (!stream) {
        const text = textOf(await up.json());
        if (!text) { await use.release(); return send(res, 502, { error: 'The AI returned an empty answer. Try again.' }); }
        return send(res, 200, { text });
      }
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, no-transform');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      const dec = new TextDecoder(); let buf = '', any = false;
      for await (const chunk of up.body) {
        buf += dec.decode(chunk, { stream: true });
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          if (!line.startsWith('data:')) continue;
          try { const d = textOf(JSON.parse(line.slice(5))); if (d) { any = true; res.write(JSON.stringify({ d }) + '\n'); } } catch { /* partial line */ }
        }
      }
      if (!any) await use.release();
      res.write(JSON.stringify(any ? { done: true } : { error: 'The AI returned an empty answer. Try again.' }) + '\n');
      return res.end();
    } finally { clearTimeout(timer); }
  } catch (e) {
    logError('ai', e);
    if (res.headersSent) { try { res.write(JSON.stringify({ error: 'The AI stopped unexpectedly.' }) + '\n'); res.end(); } catch { /* closed */ } return; }
    return send(res, 500, { error: 'Server error' });
  }
}
