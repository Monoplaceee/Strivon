/* Training helpers: deload weeks and warm-up ramps. (Weekly volume per muscle lives in volume.js.) */
(function () {
  var F = (window.FORGE = window.FORGE || {});

  /* Every 4th week in a row of training is an easier "deload" week: one set fewer, about 10% lighter.
     That is how lifters keep recovering while the plan keeps progressing. */
  /* Where this person is in the 4-week block: weeks in a row they trained before this one decide it. */
  F.blockWeek = function () {
    var ss = F.store.get().sessions, out = { week: 1, deload: false, streak: 0 };
    if (!ss.length) return out;
    var weeks = {};
    ss.forEach(function (s) { weeks[F.startOfWeek(s.endedAt).getTime()] = true; });
    var w = F.startOfWeek(); w.setDate(w.getDate() - 7);
    var c = 0;
    while (weeks[w.getTime()]) { c++; w.setDate(w.getDate() - 7); }
    out.streak = c; out.week = (c % 4) + 1; out.deload = c >= 3 && c % 4 === 3;
    return out;
  };
  F.isDeloadWeek = function () { return F.blockWeek().deload; };
  F.deloadKg = function (kg) { return kg ? Math.max(0.5, Math.round(kg * 0.9 * 2) / 2) : kg; };

  /* Warm-up ramp for a heavy working weight: [{kg, reps}], empty when it is light. */
  F.warmupSets = function (kg, unit) {
    if (!kg || kg < 30) return [];
    var step = unit === 'lb' ? 5 : 2.5, out = [];
    [[0.5, 8], [0.7, 5], [0.85, 3]].forEach(function (r) {
      var disp = F.units.kgToDisp(kg * r[0], unit);
      disp = Math.max(step, Math.round(disp / step) * step);
      var back = F.units.dispToKg(disp, unit);
      if (back < kg * 0.95 && (!out.length || back > out[out.length - 1].kg)) out.push({ kg: back, reps: r[1] });
    });
    return out;
  };
})();
