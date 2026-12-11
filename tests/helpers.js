export function fakeRes() {
  const r = { statusCode: 200, headers: {}, body: undefined,
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }, send(b) { this.body = b; return this; } };
  return r;
}
export function fakeReq({ method = 'GET', headers = {}, body, query = {} } = {}) {
  return { method, headers: { host: 'app.test', ...headers }, body, query };
}
/** Installs a scripted fetch. routes: [(url, init) => Response | undefined]. Records calls. */
export function mockFetch(routes) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.includes('/rpc/rl_hit')) return json(globalThis.__rlAllow !== false);   // the database rate counter: allow unless a test says no
    calls.push({ url: u, init });
    for (const r of routes) { const out = await r(u, init); if (out) return out; }
    return new Response('{}', { status: 404 });
  };
  return calls;
}
export const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
