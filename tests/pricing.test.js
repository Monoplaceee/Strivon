import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLANS, PLAN_ORDER } from '../api/_lib/plans.js';

const html = readFileSync(new URL('../public/pricing.html', import.meta.url), 'utf8');

test('pricing page has exactly three plan cards in order', () => {
  const ids = [...html.matchAll(/<article class="pr-card[^"]*" id="plan-(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, PLAN_ORDER);
});

test('prices on the page equal the server price list', () => {
  for (const id of PLAN_ORDER) {
    const m = html.match(new RegExp(`id="plan-${id}"[^>]*data-month="([\\d.]+)" data-year="([\\d.]+)"`));
    assert.ok(m, id);
    assert.equal(Number(m[1]), PLANS[id].month, id + ' month');
    assert.equal(Number(m[2]), PLANS[id].year, id + ' year');
  }
});

test('AI allowances in the comparison table equal the server limits', () => {
  const row = (label) => {
    const r = html.match(new RegExp(`<th scope="row">${label}</th>(.*?)</tr>`));
    assert.ok(r, label);
    return [...r[1].matchAll(/<td[^>]*>(.*?)<\/td>/g)].map((m) => m[1]);
  };
  const check = (label, key) => {
    const cells = row(label);
    PLAN_ORDER.forEach((id, i) => { if (PLANS[id].limits[key] > 0) assert.equal(Number(cells[i]), PLANS[id].limits[key], `${label} ${id}`); else assert.match(cells[i], /pr-no/, `${label} ${id}`); });
  };
  check('AI workout plans per month', 'generate');
  check('AI coach and adjustment messages per month', 'assist');
  check('AI food photo analyses per month', 'photo');
});

test('no free tier, no fake discounts, one recommended plan', () => {
  assert.equal((html.match(/pr-flag/g) || []).length, 1);
  assert.doesNotMatch(html, /free trial|limited time|only \d+ left|hurry|% off|founding/i);
});

test('pricing page respects the strict CSP: no inline scripts or style attributes', () => {
  assert.doesNotMatch(html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, ''), /<script(?![^>]*\bsrc=)[^>]*>/);
  assert.doesNotMatch(html, /\sstyle=/);
  assert.doesNotMatch(html, /\son\w+=/i);
});

test('yearly is about a third cheaper than monthly, as the page says', () => {
  for (const id of PLAN_ORDER) assert.ok(Math.abs(1 - PLANS[id].year / (PLANS[id].month * 12) - 0.33) < 0.02, id);
});
