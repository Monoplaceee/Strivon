/* Stretch and recovery: guided, timed routines with an animated demo for every move. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h, K = F.demoKit;
  if (!K) return;
  var mk = K.mk, stand = K.stand, sup = K.sup, quad = K.quad, prone = K.prone;

  /* demos: tiny movements so the pose reads as a held stretch */
  var lungeUp = { h: [46, 76], s: [46, 50], f: [66, 90], f2: [24, 90], hd: [46, 74] };
  K.def('st_child', [quad({ h: [30, 80], s: [62, 76], f: [12, 88], hd: [90, 88] }), quad({ h: [30, 80], s: [62, 77], f: [12, 88], hd: [90, 88] })], { hold: true });
  K.def('st_catcow', [quad({ s: [60, 60] }), quad({ s: [60, 70], h: [34, 66] })]);
  K.def('st_quad', [stand(50, { hd: [40, 64], f2: [36, 66] }), stand(50, { hd: [38, 66], f2: [32, 66] })], { hold: true });
  K.def('st_hamstring', [{ h: [40, 56], s: [66, 44], f: [48, 90], hd: [70, 68] }, { h: [40, 56], s: [68, 50], f: [48, 90], hd: [72, 74] }], { hold: true });
  K.def('st_hipflexor', [lungeUp, mk(lungeUp, { h: [48, 78], hd: [46, 20] })], { hold: true });
  K.def('st_chest', [stand(46, { hd: [62, 30] }), stand(46, { hd: [64, 30], s: [44, 28] })], { hold: true, props: { wall: 70 } });
  K.def('st_cobra', [prone({ s: [64, 76], hd: [66, 90] }), prone({ s: [62, 70], hd: [66, 90] })], { hold: true });
  K.def('st_glute', [sup({ f: [60, 66], f2: [62, 62] }), sup({ f: [58, 66], f2: [60, 62] })], { hold: true });
  K.def('st_forwardfold', [{ h: [40, 84], s: [64, 66], f: [78, 88], hd: [78, 84] }, { h: [40, 84], s: [66, 70], f: [78, 88], hd: [80, 86] }], { hold: true });
  K.def('st_calf', [{ h: [42, 54], s: [58, 30], f: [28, 90], f2: [58, 90], hd: [76, 34] }, { h: [44, 56], s: [60, 32], f: [28, 90], f2: [58, 90], hd: [76, 34] }], { hold: true, props: { wall: 82 } });
  K.def('st_triceps', [stand(50, { hd: [46, 14] }), stand(50, { hd: [44, 18] })], { hold: true, tall: true });
  K.def('st_overhead', [stand(50, { hd: [54, 2] }), stand(50, { hd: [56, 0] })], { hold: true, tall: true });
  K.def('st_squat', [{ h: [38, 80], s: [48, 55], f: [50, 90], hd: [62, 80] }, { h: [38, 81], s: [48, 56], f: [50, 90], hd: [62, 80] }], { hold: true });
  K.def('st_spine', [sup({ f: [66, 90], f2: [50, 70], hd: [20, 80] }), sup({ f: [66, 90], f2: [34, 84], hd: [20, 80] })]);
  K.def('st_neck', [stand(50, {}), stand(50, { s: [49, 28] })], { hold: true });


  /* ---------- warm-up moves ---------- */
  K.alias('wu_jacks', 'jumping_jack'); K.alias('wu_squat', 'bodyweight_squat', { fast: false }); K.alias('wu_inchworm', 'inchworm'); K.alias('wu_catcow', 'st_catcow', {});
  K.alias('wu_highknees', 'high_knees'); K.alias('wu_buttkicks', 'butt_kicks'); K.alias('wu_bridge', 'glute_bridge'); K.alias('wu_birddog', 'bird_dog');
  K.alias('wu_scap', 'scap_pushup'); K.alias('wu_march', 'high_knees', { fast: false }); K.alias('wu_lunge', 'forward_lunge'); K.alias('wu_good_morning', 'good_morning_bw');
  K.alias('wu_reach', 'st_overhead', { hold: false }); K.alias('wu_calf', 'calf_raise'); K.alias('wu_pushup', 'knee_pushup');
  K.def('wu_arm_circles', [K.fr(54, 8, 90), K.fr(54, 8, 70)], { v: 'front', fast: true });
  K.def('wu_leg_swing', [stand(50, { hd: [66, 40], f2: [36, 70] }), stand(50, { hd: [66, 40], f2: [68, 68] })], { fast: true });
  K.def('wu_hip_circle', [K.fr(54, 12, 20), K.fr(56, 18, 20, { shift: 1 })], { v: 'front' });
  K.def('wu_twist', [K.fr(54, 12, 80), K.fr(54, 12, 60, { shift: 1 })], { v: 'front' });

  var S = {
    st_child: ['Child\'s pose', 40, 'Sit your hips back toward your heels and reach your arms forward. Breathe slowly.'],
    st_catcow: ['Cat-cow', 40, 'On hands and knees, round your back up, then let it sink and lift your chest. Move with your breath.'],
    st_quad: ['Standing quad stretch', 30, 'Hold your ankle behind you, knees together. Stay tall and squeeze your glute. Switch legs halfway.'],
    st_hamstring: ['Hamstring stretch', 30, 'Hinge forward with a flat back and a soft knee until you feel the back of your thigh.'],
    st_hipflexor: ['Hip flexor lunge', 40, 'Kneel or lunge, tuck your pelvis under and press the hips forward gently. Switch sides halfway.'],
    st_chest: ['Chest and shoulder opener', 30, 'Hand on a wall behind shoulder height, turn your body away until the front of your chest stretches.'],
    st_cobra: ['Cobra stretch', 30, 'Lie face down, press up with your hands and lift your chest. Keep your hips on the floor and relax your shoulders.'],
    st_glute: ['Figure-4 glute stretch', 40, 'On your back, cross one ankle over the opposite knee and pull the leg toward you. Switch halfway.'],
    st_forwardfold: ['Seated forward fold', 40, 'Sit with legs straight and hinge at the hips, reaching toward your feet. No bouncing.'],
    st_calf: ['Calf stretch', 30, 'Hands on a wall, one leg back with the heel down and the knee straight. Switch halfway.'],
    st_triceps: ['Triceps stretch', 30, 'Raise one arm, bend the elbow and drop your hand behind your head. Use the other hand to ease it down.'],
    st_overhead: ['Overhead reach', 25, 'Interlace your fingers, press your palms up and reach tall. Breathe into your ribs.'],
    st_squat: ['Deep squat hold', 40, 'Sit into a deep squat with heels down and push your knees out with your elbows.'],
    st_spine: ['Lying spinal twist', 40, 'Lie on your back, drop both knees to one side and look the other way. Switch halfway.'],
    wu_jacks: ['Jumping jacks', 30, 'Jump your feet apart and arms overhead, then back. Stay light on your toes. Step out instead if you prefer low impact.'],
    wu_arm_circles: ['Arm circles', 30, 'Arms out to the sides, make big circles. Go forward for half the time, then backward.'],
    wu_leg_swing: ['Leg swings', 30, 'Hold a wall and swing one leg forward and back in a smooth arc. Switch legs halfway.'],
    wu_hip_circle: ['Hip circles', 30, 'Hands on hips, draw big slow circles with your hips. Change direction halfway.'],
    wu_twist: ['Torso twists', 30, 'Arms out, rotate gently from side to side keeping your hips facing forward.'],
    wu_squat: ['Bodyweight squats', 40, 'Squat down smoothly to a comfortable depth. Keep your chest up and your heels down.'],
    wu_inchworm: ['Inchworm', 40, 'Fold forward, walk your hands out to a plank, walk back and stand. Keep your legs as straight as you can.'],
    wu_catcow: ['Cat-cow', 30, 'On hands and knees, round and arch your back slowly with your breath.'],
    wu_highknees: ['High knees', 30, 'Run in place bringing your knees up. Land softly.'],
    wu_buttkicks: ['Butt kicks', 30, 'Jog in place, kicking your heels toward your glutes.'],
    wu_bridge: ['Glute bridges', 30, 'Lie on your back and lift your hips, squeezing your glutes. Slow and smooth.'],
    wu_birddog: ['Bird dog', 40, 'Reach one arm and the opposite leg out, then switch. Keep your hips still.'],
    wu_scap: ['Scapular push-ups', 30, 'In a plank with straight arms, let your chest sink then push the floor away.'],
    wu_march: ['Marching', 30, 'March in place, swinging your arms, getting your heart rate up gently.'],
    wu_lunge: ['Walking lunges', 40, 'Step forward into a lunge and alternate legs. Keep your torso tall.'],
    wu_good_morning: ['Good mornings', 30, 'Hands behind your head, hinge at your hips with a flat back and stand tall.'],
    wu_reach: ['Overhead reach', 25, 'Reach tall, then fold forward to touch your toes. Repeat smoothly.'],
    wu_calf: ['Calf raises', 30, 'Rise onto your toes and lower slowly. Hold a wall if you need balance.'],
    wu_pushup: ['Easy push-ups', 30, 'Push-ups on your knees or against a wall. Smooth, easy reps to wake up the chest and arms.'],
    st_neck: ['Neck release', 30, 'Sit or stand tall, drop one ear toward your shoulder and breathe. Switch halfway. Go gently.']
  };
  F.STRETCHES = S;

  var WARMUPS = [
    { id: 'warm_full', name: 'Full-body warm-up', blurb: 'Before any workout', ids: ['wu_march', 'wu_arm_circles', 'wu_hip_circle', 'wu_squat', 'wu_inchworm', 'wu_lunge', 'wu_catcow', 'wu_jacks'], warm: true },
    { id: 'warm_lower', name: 'Lower-body warm-up', blurb: 'Before squats, lunges and leg day', ids: ['wu_march', 'wu_leg_swing', 'wu_hip_circle', 'wu_squat', 'wu_good_morning', 'wu_bridge', 'wu_calf', 'wu_lunge'], warm: true },
    { id: 'warm_upper', name: 'Upper-body warm-up', blurb: 'Before pushing and pulling', ids: ['wu_jacks', 'wu_arm_circles', 'wu_twist', 'wu_catcow', 'wu_scap', 'wu_pushup', 'wu_birddog'], warm: true },
    { id: 'warm_quick', name: '3-minute primer', blurb: 'When you are short on time', ids: ['wu_march', 'wu_arm_circles', 'wu_squat', 'wu_inchworm', 'wu_jacks'], warm: true }
  ];
  var ROUTINES = [
    { id: 'cooldown', name: 'Full-body cooldown', blurb: 'After any workout', ids: ['st_forwardfold', 'st_quad', 'st_hipflexor', 'st_glute', 'st_chest', 'st_triceps', 'st_child', 'st_spine'] },
    { id: 'lower', name: 'Legs and hips', blurb: 'After squats, lunges and runs', ids: ['st_calf', 'st_quad', 'st_hamstring', 'st_hipflexor', 'st_glute', 'st_squat', 'st_spine'] },
    { id: 'upper', name: 'Upper body and posture', blurb: 'After pushing and pulling', ids: ['st_chest', 'st_triceps', 'st_overhead', 'st_cobra', 'st_catcow', 'st_child', 'st_neck'] },
    { id: 'morning', name: 'Morning wake-up', blurb: 'Loosen up in 5 minutes', ids: ['st_overhead', 'st_catcow', 'st_squat', 'st_hipflexor', 'st_hamstring', 'st_cobra'] },
    { id: 'desk', name: 'Desk reset', blurb: 'Quick fix for sitting all day', ids: ['st_neck', 'st_chest', 'st_triceps', 'st_hipflexor', 'st_hamstring', 'st_overhead'] }
  ];
  ROUTINES = WARMUPS.concat(ROUTINES);
  F.warmupFor = function (type) { return type === 'lower' || type === 'legs' ? 'warm_lower' : (type === 'upper' || type === 'push' || type === 'pull') ? 'warm_upper' : 'warm_full'; };
  function total(r) { return r.ids.reduce(function (a, id) { return a + S[id][1]; }, 0); }
  function mins(r) { return Math.max(1, Math.round((total(r) + r.ids.length * 5) / 60)); }

  F.views.stretch = function (params) {
    var root = h('div', { class: 'stack lg' });
    root.appendChild(F.pageHead('Warm-up and stretch', 'Guided, timed routines with a demo for every move.', function () { F.go('home'); }));
    function card(r) {
      return h('button', { class: 'card stretch-card', onclick: function () { F.go('stretchrun', { id: r.id }); } },
        h('div', { class: 'stack tight' }, h('h3', null, r.name), h('p', { class: 'muted' }, r.blurb + '  ·  ' + mins(r) + ' min  ·  ' + r.ids.length + ' moves')),
        h('span', { class: 'stretch-go' }, F.icon('play', 18)));
    }
    root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, 'Warm up')));
    ROUTINES.filter(function (r) { return r.warm; }).forEach(function (r) { root.appendChild(card(r)); });
    root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, 'Stretch and recover')));
    ROUTINES.filter(function (r) { return !r.warm; }).forEach(function (r) { root.appendChild(card(r)); });
    root.appendChild(h('div', { class: 'hint' }, 'Not medical advice. If something hurts, ease off or skip it.'));
    return root;
  };

  F.views.stretchrun = function (params) {
    var r = ROUTINES.filter(function (x) { return x.id === params.id; })[0] || ROUTINES[0];
    var root = h('div', { class: 'stack lg stretch-run' });
    var idx = -1, left = 0, prep = 5, phase = 'prep', timer = null, paused = false, t = 0;
    var body = h('div', { class: 'stack' });
    root.appendChild(F.pageHead(r.name, r.ids.length + ' moves', function () { F.go('stretch'); }));
    root.appendChild(body);

    function fmt(n) { return Math.floor(n / 60) + ':' + ('0' + (n % 60)).slice(-2); }
    function side(id, secs, remaining) { return /halfway/.test(S[id][2]) ? (remaining > secs / 2 ? 'First side' : 'Switch sides') : ''; }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    root._cleanup = stop;

    function paint() {
      body.textContent = '';
      if (phase === 'done') {
        body.appendChild(h('div', { class: 'card stack center-t' }, h('h2', null, 'Nicely done'), h('p', { class: 'muted' }, (r.warm ? 'Warm-up done (' + r.ids.length + ' moves). You are ready to train.' : 'You finished ' + r.name.toLowerCase() + ' (' + r.ids.length + ' stretches). Drink some water and let your body recover.')),
          h('div', { class: 'row gap' }, h('button', { class: 'btn primary', onclick: function () { F.go(r.warm ? 'workouts' : 'home'); } }, r.warm ? 'Go train' : 'Back to home'), h('button', { class: 'btn', onclick: function () { F.go('stretch'); } }, 'More routines'))));
        return;
      }
      var id = r.ids[Math.max(0, idx)], secs = S[id][1];
      var dm = F.demoView(id, { small: true });
      var tick = h('div', { class: 'st-clock', 'aria-live': 'off' });
      var label = h('p', { class: 'eyebrow' });
      var title = h('h2');
      var cue = h('p', { class: 'muted' });
      var sd = h('p', { class: 'st-side' });
      var pb = h('button', { class: 'btn' }, F.icon('pause', 16), 'Pause');
      pb.onclick = function () { paused = !paused; pb.textContent = ''; pb.appendChild(F.icon(paused ? 'play' : 'pause', 16)); pb.appendChild(document.createTextNode(paused ? 'Resume' : 'Pause')); };
      var skip = h('button', { class: 'btn', onclick: function () { next(); } }, 'Skip', F.icon('next', 16));
      var prev = h('button', { class: 'btn', onclick: function () { idx = Math.max(0, idx - 1); begin(); } }, F.icon('back', 16), 'Back');
      var prog = h('div', { class: 'st-prog' }, r.ids.map(function (x, i) { return h('i', { class: i < idx || (i === idx && phase === 'hold' && false) ? 'on' : i === idx ? 'cur' : '' }); }));
      body.appendChild(h('div', { class: 'card stack' }, prog, label, title, dm ? dm : null, tick, sd, cue));
      body.appendChild(h('div', { class: 'row gap center-t' }, prev, pb, skip));
      paint.upd = function () {
        if (phase === 'prep') { label.textContent = idx <= 0 ? 'Get ready' : 'Next up'; title.textContent = S[id][0]; tick.textContent = String(left); sd.textContent = ''; cue.textContent = S[id][2]; }
        else { label.textContent = (r.warm ? 'Move ' : 'Stretch ') + (idx + 1) + ' of ' + r.ids.length; title.textContent = S[id][0]; tick.textContent = fmt(left); sd.textContent = side(id, secs, left); cue.textContent = S[id][2]; }
      };
      paint.upd();
    }
    function begin() { phase = 'prep'; left = idx === 0 || idx < 0 ? 8 : 5; if (idx < 0) idx = 0; paint(); }
    function next() {
      if (idx >= r.ids.length - 1) { phase = 'done'; stop(); if (F.beep) F.beep(); try { if (navigator.vibrate) navigator.vibrate([150, 80, 150]); } catch (e) { /* optional */ } paint(); return; }
      idx += 1; begin();
    }
    timer = setInterval(function () {
      if (!root.isConnected) { stop(); return; }
      if (paused || phase === 'done') return;
      left -= 1;
      if (left <= 0) {
        if (phase === 'prep') { phase = 'hold'; left = S[r.ids[idx]][1]; if (F.beep) F.beep(); paint(); }
        else next();
      } else if (paint.upd) {
        if (phase === 'hold' && left === Math.floor(S[r.ids[idx]][1] / 2) && /halfway/.test(S[r.ids[idx]][2])) { if (F.beep) F.beep(); }
        paint.upd();
      }
    }, 1000);
    idx = 0; begin();
    return root;
  };
})();
