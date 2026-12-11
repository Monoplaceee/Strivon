import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const win = { FORGE: { h() {}, wLabel: () => 'kg' } }; win.window = win;
vm.runInNewContext(readFileSync(new URL('../public/app/js/plates.js', import.meta.url), 'utf8'), win);
const P = win.FORGE.platesFor;
const txt = (r) => r.perSide.map((x) => x.n + 'x' + x.plate).join(' ');
test('plates: 100 kg on a 20 kg bar is 25+15 each side', () => { const r = P(100, 20, 'kg'); assert.equal(txt(r), '1x25 1x15'); assert.equal(r.loaded, 100); });
test('plates: 60 kg uses 20 + 0 and loads exactly', () => { const r = P(60, 20, 'kg'); assert.equal(txt(r), '1x20'); assert.equal(r.loaded, 60); });
test('plates: 225 lb on a 45 lb bar is two 45s each side', () => { const r = P(225, 45, 'lb'); assert.equal(txt(r), '2x45'); assert.equal(r.loaded, 225); });
test('plates: weights that cannot be loaded report the closest lower total', () => { const r = P(61, 20, 'kg'); assert.equal(r.loaded, 60); });
test('plates: lighter than the bar, empty bar, and nonsense', () => {
  assert.equal(P(15, 20, 'kg').short, true);
  assert.equal(P(20, 20, 'kg').perSide.length, 0);
  for (const v of [0, -5, NaN, 'abc', 99999]) assert.equal(P(v, 20, 'kg'), null);
});
