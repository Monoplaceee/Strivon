/* STRIVON onboarding artwork. One art direction for everything: dark charcoal athletes with a thin orange rim light on a
   black studio floor, drawn in code (SVG) so it is sharp on every phone and loads instantly. No stock photos, no text inside images.
   Gradients live in one shared <defs> block (F.obDefs) because the page's security policy forbids inline styles. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;
  var OR = '#F2F2F2', OR2 = '#FFFFFF';

  F.obDefs = function () {
    return h('div', { class: 'ob-defs', 'aria-hidden': 'true', html:
      '<svg width="0" height="0" focusable="false"><defs>' +
      '<linearGradient id="obBody" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a707c"/><stop offset=".55" stop-color="#363a42"/><stop offset="1" stop-color="#1d2025"/></linearGradient>' +
      '<linearGradient id="obMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4d8df"/><stop offset=".35" stop-color="#7d838f"/><stop offset=".7" stop-color="#2d3036"/><stop offset="1" stop-color="#51565f"/></linearGradient>' +
      '<linearGradient id="obPlate" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a4f58"/><stop offset=".45" stop-color="#2a2d33"/><stop offset="1" stop-color="#16181b"/></linearGradient>' +
      '<radialGradient id="obGlow" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#F2F2F2" stop-opacity=".42"/><stop offset="1" stop-color="#F2F2F2" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="obFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2F2F2" stop-opacity=".35"/><stop offset="1" stop-color="#F2F2F2" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="obRing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2F2F2"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient>' +
      '</defs></svg>' });
  };

  function svg(vb, body, label) {
    return '<svg viewBox="' + vb + '" role="img" aria-label="' + (label || '') + '" focusable="false" xmlns="http://www.w3.org/2000/svg">' + body + '</svg>';
  }
  function stage(inner) {   /* orange glow + studio floor shared by every scene */
    return '<ellipse cx="100" cy="86" rx="86" ry="64" fill="url(#obGlow)"/><ellipse cx="100" cy="148" rx="62" ry="6" fill="url(#obFloor)"/>' + inner;
  }
  function pts(a) { return a.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ' ' + p[1]; }).join(' '); }
  function limb(a, w) {   /* a limb with a thin orange rim light on its upper-left edge */
    var d = pts(a);
    return '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '" stroke="' + OR2 + '" stroke-opacity=".8" stroke-width="' + w + '" transform="translate(-1.3 -1.3)"/><path d="' + d + '" stroke="url(#obBody)" stroke-width="' + w + '"/></g>';
  }
  function head(x, y, r) {
    return '<circle cx="' + (x - 1.2) + '" cy="' + (y - 1.2) + '" r="' + (r || 10) + '" fill="' + OR2 + '" fill-opacity=".8"/><circle cx="' + x + '" cy="' + y + '" r="' + (r || 10) + '" fill="url(#obBody)"/>';
  }
  function person(o) {   /* o: head [x,y], torso [[x,y],[x,y]], arms [[...]], legs [[...]] */
    var s = '';
    (o.legs || []).forEach(function (l) { s += limb(l, 12); });
    s += limb(o.torso, o.tw || 20);
    s += head(o.head[0], o.head[1], o.hr);
    (o.arms || []).forEach(function (a) { s += limb(a, 9); });
    return s;
  }
  function db(x, y, w) {   /* dumbbell centred on x,y */
    w = w || 18; var hw = w / 2;
    return '<g><rect x="' + (x - hw) + '" y="' + (y - 1.8) + '" width="' + w + '" height="3.6" rx="1.8" fill="url(#obMetal)"/>' +
      '<rect x="' + (x - hw - 4) + '" y="' + (y - 6.5) + '" width="6" height="13" rx="2" fill="url(#obPlate)" stroke="' + OR + '" stroke-opacity=".6" stroke-width=".8"/>' +
      '<rect x="' + (x + hw - 2) + '" y="' + (y - 6.5) + '" width="6" height="13" rx="2" fill="url(#obPlate)" stroke="' + OR + '" stroke-opacity=".6" stroke-width=".8"/></g>';
  }
  function bar(x1, x2, y, plates) {
    var s = '<rect x="' + x1 + '" y="' + (y - 1.8) + '" width="' + (x2 - x1) + '" height="3.6" rx="1.8" fill="url(#obMetal)"/>';
    for (var i = 0; i < plates; i++) {
      var w = 6 - i * 0.6, hh = 30 - i * 4, off = 10 + i * 7;
      [x1 + off, x2 - off - w].forEach(function (px) { s += '<rect x="' + px + '" y="' + (y - hh / 2) + '" width="' + w + '" height="' + hh + '" rx="2" fill="url(#obPlate)" stroke="' + OR + '" stroke-opacity="' + (0.75 - i * 0.12) + '" stroke-width=".9"/>'; });
    }
    return s;
  }
  var base = { legs: [[[93, 92], [91, 118], [90, 144]], [[107, 92], [109, 118], [110, 144]]], torso: [[100, 50], [100, 92]], head: [100, 30] };
  function stand(extra) { var o = {}; Object.keys(base).forEach(function (k) { o[k] = base[k]; }); Object.keys(extra).forEach(function (k) { o[k] = extra[k]; }); return o; }
  function motion(x, y) { return '<g stroke="' + OR + '" stroke-opacity=".55" stroke-linecap="round" stroke-width="2"><path d="M' + x + ' ' + y + 'h-22M' + (x + 4) + ' ' + (y + 10) + 'h-30M' + x + ' ' + (y + 20) + 'h-18"/></g>'; }

  var VB = '0 0 200 160';
  var A = { goal: {}, activity: {}, venue: {}, type: {}, exp: {}, equip: {} };

  /* ---- main goal ---- */
  A.goal.muscle = svg(VB, stage(person(stand({ arms: [[[111, 54], [118, 76], [117, 98]], [[89, 54], [80, 76], [88, 56]]] })) + db(117, 98, 16) + db(86, 54, 16)), 'Athlete curling a dumbbell');
  A.goal.strength = svg(VB, stage(person(stand({ arms: [[[89, 54], [76, 44], [74, 22]], [[111, 54], [124, 44], [126, 22]]] })) + bar(34, 166, 20, 3)), 'Athlete pressing a barbell overhead');
  A.goal.athletic = svg(VB, stage(motion(70, 50) + person({ head: [108, 30], torso: [[104, 50], [92, 90]], tw: 18,
    legs: [[[92, 90], [118, 102], [112, 130]], [[92, 90], [74, 112], [50, 122]]], arms: [[[104, 54], [120, 64], [128, 46]], [[104, 54], [86, 62], [76, 76]]] })), 'Athlete sprinting');
  A.goal.fitness = svg(VB, stage(person({ head: [100, 34], torso: [[100, 56], [100, 98]], legs: [[[92, 100], [70, 116], [66, 144]], [[108, 100], [130, 116], [134, 144]]],
    arms: [[[90, 60], [86, 76], [98, 76]], [[110, 60], [114, 76], [102, 76]]] }) + '<g><path d="M94 76 q6 -12 12 0" fill="none" stroke="' + OR2 + '" stroke-width="2.4" stroke-linecap="round"/><circle cx="100" cy="85" r="9" fill="url(#obMetal)" stroke="' + OR + '" stroke-opacity=".7" stroke-width="1"/></g>'), 'Athlete doing a goblet squat');

  /* ---- daily activity ---- */
  A.activity.sedentary = svg(VB, stage('<path d="M58 62V112M58 100H132" stroke="#3a3e46" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M60 114V140M130 100V140" stroke="#292D36" stroke-width="5" stroke-linecap="round"/>' +
    '<rect x="132" y="82" width="52" height="5" rx="2" fill="#292D36"/><path d="M146 82l6-16h26l2 16" fill="#1c1f23" stroke="' + OR + '" stroke-opacity=".6"/>' +
    person({ head: [96, 30], torso: [[92, 52], [88, 92]], tw: 18, legs: [[[88, 94], [128, 96], [130, 138]]], arms: [[[94, 56], [112, 76], [134, 80]]] })), 'Person sitting at a desk');
  A.activity.light = svg(VB, stage('<path d="M30 146h140" stroke="' + OR + '" stroke-opacity=".25" stroke-dasharray="3 6" stroke-width="2"/>' +
    person(stand({ legs: [[[100, 92], [110, 118], [114, 144]], [[100, 92], [94, 118], [84, 142]]], arms: [[[100, 54], [106, 74], [110, 94]], [[100, 54], [94, 74], [90, 92]]] }))), 'Person walking');
  A.activity.moderate = svg(VB, stage(motion(66, 60) + person(stand({ legs: [[[100, 92], [116, 116], [126, 142]], [[100, 92], [88, 120], [72, 140]]], arms: [[[100, 54], [116, 66], [122, 50]], [[100, 54], [86, 66], [80, 82]]] }))), 'Person walking briskly');
  A.activity.high = svg(VB, stage('<g stroke="' + OR + '" stroke-opacity=".5" stroke-width="2" stroke-linecap="round" fill="none"><path d="M44 40q-8 20 0 40M156 40q8 20 0 40"/></g>' +
    person(stand({ legs: [[[95, 92], [72, 118], [58, 142]], [[105, 92], [128, 118], [142, 142]]], arms: [[[90, 54], [72, 40], [60, 20]], [[110, 54], [128, 40], [140, 20]]] }))), 'Person doing a star jump');

  /* ---- where you train ---- */
  var wall = '<path d="M16 142H184" stroke="#292D36" stroke-width="3"/>';
  A.venue.commercial = svg(VB, stage(wall +
    '<g fill="#17191c" stroke="' + OR + '" stroke-opacity=".6" stroke-width="1.2"><rect x="22" y="40" width="22" height="102" rx="3"/><rect x="48" y="30" width="6" height="112"/><rect x="60" y="82" width="50" height="14" rx="3"/><rect x="66" y="96" width="38" height="46" rx="4"/></g>' +
    '<g stroke="#3a3e46" stroke-width="3"><path d="M26 52h14M26 62h14M26 72h14M26 82h14M26 92h14"/></g>' +
    '<path d="M54 36h26" stroke="' + OR2 + '" stroke-width="2.4" stroke-linecap="round"/><circle cx="82" cy="36" r="3.4" fill="' + OR + '"/>' +
    '<g stroke="#3a3e46" stroke-width="5" stroke-linecap="round"><path d="M122 144l30-52h22M138 144h40"/></g><path d="M152 92l-6-24" stroke="' + OR + '" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>' +
    '<g>' + db(126, 120, 12) + db(126, 132, 12) + '</g>'), 'Commercial gym with machines');
  A.venue.homegym = svg(VB, stage(wall +
    '<g fill="none" stroke="#3a3e46" stroke-width="6" stroke-linecap="round"><path d="M44 142V40M110 142V40"/></g><g stroke="' + OR + '" stroke-opacity=".75" stroke-width="2"><path d="M44 40V142M110 40V142" fill="none" transform="translate(-2.5 0)"/></g>' +
    bar(30, 124, 64, 2) + '<rect x="120" y="106" width="58" height="12" rx="4" fill="url(#obBody)"/><path d="M130 118v24M168 118v24" stroke="#292D36" stroke-width="5"/>' +
    '<rect x="30" y="140" width="60" height="5" rx="2" fill="#1c1f23" stroke="' + OR + '" stroke-opacity=".5"/>'), 'Home gym with rack and bench');
  A.venue.dumbbells = svg(VB, stage('<rect x="120" y="30" width="46" height="62" rx="4" fill="#171A20" stroke="#292D36" stroke-width="2"/><path d="M143 30v62M120 61h46" stroke="#292D36"/>' + wall +
    '<rect x="26" y="130" width="148" height="10" rx="5" fill="#1b1d21" stroke="' + OR + '" stroke-opacity=".5"/>' + db(70, 112, 38).replace(/<g>/, '<g transform="scale(1.1) translate(-6 -10)">') + db(130, 118, 38)), 'Pair of dumbbells at home');
  A.venue.bodyweight = svg(VB, stage('<path d="M20 142h160" stroke="#292D36" stroke-width="3"/>' +
    person({ head: [48, 94], hr: 9, torso: [[60, 100], [108, 112]], tw: 18, legs: [[[108, 112], [136, 122], [162, 136]]], arms: [[[62, 104], [64, 124], [64, 140]]] })), 'Athlete doing a push-up');

  /* ---- training type ---- */
  A.type.weights = svg(VB, stage(bar(20, 180, 78, 4) + '<g stroke="' + OR + '" stroke-opacity=".5" stroke-width="2"><path d="M30 120h140"/></g>'), 'Loaded barbell');
  A.type.calisthenics = svg(VB, stage('<path d="M44 20h112" stroke="url(#obMetal)" stroke-width="5" stroke-linecap="round"/><path d="M48 20V8M152 20V8" stroke="#3a3e46" stroke-width="4"/>' +
    person({ head: [100, 52], torso: [[100, 70], [100, 110]], legs: [[[95, 110], [92, 128], [96, 146]], [[105, 110], [108, 128], [104, 146]]], arms: [[[92, 72], [84, 48], [80, 22]], [[108, 72], [116, 48], [120, 22]]] })), 'Athlete doing a pull-up');
  A.type.hybrid = svg(VB, stage('<g transform="translate(-8 4)"><path d="M70 60q0-22 24-22t24 22" fill="none" stroke="url(#obMetal)" stroke-width="7" stroke-linecap="round"/><circle cx="94" cy="88" r="26" fill="url(#obPlate)" stroke="' + OR + '" stroke-opacity=".8" stroke-width="1.4"/><circle cx="94" cy="88" r="10" fill="none" stroke="#3a3e46" stroke-width="3"/></g>' +
    '<g transform="rotate(-24 128 100)">' + db(138, 112, 34) + '</g><g stroke="' + OR + '" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M150 40l10 8-10 8M164 40l10 8-10 8"/></g>'), 'Kettlebell and dumbbell');
  A.type.athletic = svg(VB, stage('<rect x="122" y="104" width="48" height="38" rx="3" fill="#17191c" stroke="' + OR + '" stroke-opacity=".7" stroke-width="1.4"/><path d="M122 116h48" stroke="#292D36"/>' +
    person({ head: [84, 40], torso: [[88, 58], [80, 90]], tw: 18, legs: [[[80, 90], [106, 88], [98, 112]], [[80, 90], [102, 102], [94, 126]]], arms: [[[88, 62], [106, 62], [118, 50]], [[88, 62], [70, 66], [58, 56]]] }) + motion(56, 64)), 'Athlete box jumping');

  /* ---- experience (a barbell that gets heavier) ---- */
  [1, 2, 3].forEach(function (n, i) { A.exp[['beginner', 'intermediate', 'advanced'][i]] = svg('0 0 120 60', '<ellipse cx="60" cy="30" rx="50" ry="26" fill="url(#obGlow)"/>' + bar(14, 106, 30, n).replace(/height="(\d+)"/g, function (m, v) { return 'height="' + Math.round(v * 0.8) + '"'; }), ['Light', 'Medium', 'Heavy'][i] + ' barbell'); });

  /* ---- equipment icons (single colour, transparent background) ---- */
  function icon(inner, label) { return '<svg viewBox="0 0 48 48" role="img" aria-label="' + label + '" focusable="false" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>'; }
  A.equip.dumbbells = icon('<path d="M10 17v14M15 13v22M33 13v22M38 17v14M15 24h18"/>', 'Dumbbell');
  A.equip.barbell = icon('<path d="M3 24h42M9 14v20M14 10v28M34 10v28M39 14v20"/>', 'Barbell');
  A.equip.machines = icon('<rect x="8" y="6" width="14" height="36" rx="2"/><path d="M12 14h6M12 20h6M12 26h6M22 12h14l4 8M36 20v14"/><circle cx="36" cy="38" r="3"/>', 'Weight machine');
  A.equip.bands = icon('<path d="M14 36c-8-8-8-20 2-24s18 4 22 12-2 14-8 14-8-6-4-10"/>', 'Resistance band');
  A.equip.pullup_bar = icon('<path d="M6 12h36M10 12v26M38 12v26M16 12v6M24 12v6M32 12v6"/>', 'Pull-up bar');
  A.equip.bench = icon('<rect x="6" y="20" width="36" height="8" rx="3"/><path d="M12 28v12M36 28v12M4 40h8M36 40h8"/>', 'Bench');
  A.equip.none = icon('<circle cx="24" cy="24" r="16"/><path d="M13 35L35 13"/>', 'No equipment');
  A.equip.cables = icon('<rect x="8" y="6" width="10" height="36" rx="2"/><path d="M13 14h0M18 12h14c4 0 6 3 6 6v4M38 22v8"/><circle cx="38" cy="34" r="4"/>', 'Cable machine');
  A.equip.kettlebell = icon('<path d="M16 18c0-8 16-8 16 0"/><path d="M24 17c-9 0-14 6-14 13 0 5 4 9 14 9s14-4 14-9c0-7-5-13-14-13z"/>', 'Kettlebell');
  A.equip.rings = icon('<path d="M8 4h32M16 4v10M32 4v10"/><circle cx="16" cy="26" r="9"/><circle cx="32" cy="26" r="9"/>', 'Gym rings');
  A.equip.backpack = icon('<path d="M16 14c0-5 16-5 16 0M12 16h24v24a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2zM18 28h12v8H18z"/>', 'Loaded backpack');

  /* ---- body-part icons (focus areas) ---- */
  A.body = function (zone) {
    var on = function (z) { return zone === 'full' || zone === z; };
    var f = function (z) { return on(z) ? OR : '#2a2d33'; };
    var o = function (z) { return on(z) ? 1 : 0.9; };
    var s = '<circle cx="32" cy="9" r="6" fill="#2a2d33"/>' +
      '<path d="M20 20h24l3 16-5 3-2 14H24l-2-14-5-3z" fill="' + (zone === 'back' ? OR : '#23262b') + '" opacity="' + (zone === 'back' ? 0.9 : 1) + '"/>' +
      '<ellipse cx="26.5" cy="26" rx="6" ry="4.6" fill="' + f('chest') + '" opacity="' + o('chest') + '"/><ellipse cx="37.5" cy="26" rx="6" ry="4.6" fill="' + f('chest') + '" opacity="' + o('chest') + '"/>' +
      '<circle cx="17.5" cy="21" r="5" fill="' + f('shoulders') + '"/><circle cx="46.5" cy="21" r="5" fill="' + f('shoulders') + '"/>' +
      '<rect x="12" y="27" width="7" height="18" rx="3.5" fill="' + f('arms') + '"/><rect x="45" y="27" width="7" height="18" rx="3.5" fill="' + f('arms') + '"/>' +
      '<rect x="25" y="33" width="14" height="14" rx="3" fill="' + f('core') + '"/>' +
      '<rect x="22" y="49" width="9" height="13" rx="3.5" fill="' + f('legs') + '" transform="translate(0 -1)"/><rect x="33" y="49" width="9" height="13" rx="3.5" fill="' + f('legs') + '" transform="translate(0 -1)"/>';
    return '<svg viewBox="0 0 64 64" role="img" aria-label="' + zone + '" focusable="false" xmlns="http://www.w3.org/2000/svg">' + s + '</svg>';
  };

  /* ---- clock (workout length) ---- */
  A.clock = function (min) {
    var frac = Math.min(1, min / 60), C = 2 * Math.PI * 18;
    return '<svg viewBox="0 0 48 48" role="img" aria-label="' + min + ' minutes" focusable="false" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="18" fill="none" stroke="#2f333a" stroke-width="4"/>' +
      '<circle cx="24" cy="24" r="18" fill="none" stroke="' + OR + '" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + (C * frac).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 24 24)"/>' +
      (min > 60 ? '<path d="M24 17v14M17 24h14" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>' : '<path d="M24 14v10l6 4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>') + '</svg>';
  };

  F.obArt = A;
  F.obArtEl = function (markup, cls) { return h('span', { class: cls || 'ob-art', html: markup }); };
})();
