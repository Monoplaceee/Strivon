// Checks every library exercise that has a pattern animation (sane limb lengths, never clamped, never below the floor) and can rewrite the data-side MAPPED list.
//   node tools/anim-sweep.mjs          -> report
//   node tools/anim-sweep.mjs --write  -> also rewrite MAPPED in public/app/js/x3d-data.js
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
const root = new URL('../public/app/js/', import.meta.url);
const ctx = { window: {}, console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['data.js', 'x3d-data.js']) { try { vm.runInContext(readFileSync(new URL(f, root), 'utf8'), ctx, { filename: f }); } catch (e) { if (f !== 'data.js') throw e; } }
const F = ctx.FORGE;
const { DIM, ANIMS } = await import(new URL('x3d/anims.js', root));
const { getAnim } = await import(new URL('x3d/families.js', root));
const nominal = { uarm: DIM.uarm, farm: DIM.farm, thigh: DIM.thigh, shin: DIM.shin };
const ok = [], bad = [];
/* body segments must not pass through benches, seats or steps: sample along each segment, shrink the box by 3 cm so resting on a surface is fine */
function insideBox(boxes, sg, nm) {
  for (const b of boxes || []) {
    const r = (b.rotX || 0) * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r), m = 0.03;
    for (let k = 0; k <= 8; k++) {
      const x = sg.a.x + (sg.b.x - sg.a.x) * k / 8 - b.c[0], y = sg.a.y + (sg.b.y - sg.a.y) * k / 8 - b.c[1], z = sg.a.z + (sg.b.z - sg.a.z) * k / 8 - b.c[2];
      const ly = y * cs + z * sn, lz = -y * sn + z * cs;
      if (Math.abs(x) < b.s[0] / 2 - m && Math.abs(ly) < b.s[1] / 2 - m && Math.abs(lz) < b.s[2] / 2 - m) return 'box ' + b.col;
    }
  }
  return '';
}
for (const e of F.EXERCISES) {
  const a = getAnim(e.id, e); if (!a) continue;
  if (ANIMS[e.id]) { ok.push(e.id); continue; }
  let why = '';
  try {
    for (let i = 0; i <= 24 && !why; i++) {
      const p = a.pose(i / 24);
      if (p.clamped) { why = 'reach clamped at ' + i; break; }
      for (const [nm, sg] of Object.entries(p.segs)) {
        if (![sg.a, sg.b, sg.front].every((v) => Number.isFinite(v.x + v.y + v.z))) { why = 'NaN ' + nm; break; }
        const base = nm.replace(/[LR]$/, '');
        if (nominal[base] && Math.abs(sg.a.distanceTo(sg.b) / nominal[base] - 1) >= 0.03) { why = 'length ' + nm + ' at ' + i; break; }
        if (/foot|shin|thigh|hand/.test(base) && Math.min(sg.a.y, sg.b.y) <= -0.01) { why = 'below floor ' + nm + ' at ' + i; break; }
        const hit = insideBox(p.equip && p.equip.boxes, sg, nm); if (hit) { why = 'inside equipment box ' + nm + ' at ' + i + ' (' + hit + ')'; break; }
      }
    }
  } catch (err) { why = 'error ' + err.message; }
  (why ? bad : ok).push(why ? e.id + ': ' + why : e.id);
}
console.log('mapped ok', ok.length, 'failing', bad.length, 'of', F.EXERCISES.length);
bad.forEach((b) => console.log('  BAD', b));
if (process.argv.includes('--write')) {
  if (bad.length) { console.log('not writing: fix failures first'); process.exit(1); }
  const p = new URL('x3d-data.js', root); let s = readFileSync(p, 'utf8');
  const a = s.indexOf("  ('"), b = s.indexOf(").split(' ').forEach(function (i) { if (i) MAPPED[i] = 1; });");
  const lines = []; let cur = '';
  for (const id of ok.sort()) { if ((cur + id).length > 100) { lines.push(cur); cur = ''; } cur += id + ' '; }
  lines.push(cur);
  const body = "  ('" + lines.map((l, i) => (i ? "    '" : '') + l + (i < lines.length - 1 ? "' +\n" : "'\n  ")).join('');
  s = s.slice(0, a) + body + s.slice(b);
  writeFileSync(p, s); console.log('MAPPED rewritten with', ok.length, 'ids');
}
