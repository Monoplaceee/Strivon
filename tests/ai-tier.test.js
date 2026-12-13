import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeReq, fakeRes, mockFetch, json } from './helpers.js';
Object.assign(process.env, { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'svc', AUDIT_PEPPER: 'p', GEMINI_API_KEY: 'k' });
delete process.env.UPSTASH_REDIS_REST_URL;
const ai = (await import('../api/ai.js')).default, photo = (await import('../api/food-photo.js')).default;
const req = (url) => fakeReq({ method: 'POST', headers: { origin: 'https://app.test', host: 'app.test', authorization: 'Bearer t', 'x-forwarded-for': '1.1.1.1' }, body: { input: 'hi', image: 'x' } });
for (const [name, h] of [['ai', ai], ['food-photo', photo]]) {
  test(`${name}: a waitlist account is refused by the server and never reaches Google`, async () => {
    const calls = mockFetch([(u) => u.includes('/auth/v1/user') ? json({ id: 'u1', app_metadata: { tier: 'waitlist' } }) : undefined]);
    const res = fakeRes(); await h(req(), res);
    assert.equal(res.statusCode, 403); assert.equal(res.body.code, 'ai_locked'); assert.ok(!calls.some((c) => c.url.includes('generativelanguage')));
  });
}
