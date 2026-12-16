/* STRIVON exercise library.
   Each exercise lists the equipment it requires (needs). The generator only
   uses exercises whose needs are all owned by the user.
   Video links are YouTube search links built from the exercise name, so they
   always open real demonstrations of that exercise instead of a fixed video id. */
(function () {
  var F = (window.FORGE = window.FORGE || {});

  var BREATH = {
    push: 'Breathe in as you lower, breathe out as you press.',
    pull: 'Breathe out as you pull, breathe in as you return.',
    legs: 'Breathe in as you lower, breathe out as you drive up.',
    core: 'Keep breathing steadily. Do not hold your breath.'
  };
  var MIST = {
    push: ['Rushing the lowering phase', 'Letting the shoulders roll forward'],
    pull: ['Using momentum to swing the weight', 'Shrugging the shoulders toward the ears'],
    legs: ['Letting the knees cave inward', 'Cutting the range of motion short'],
    core: ['Letting the lower back sag or over-arch', 'Rushing the reps']
  };

  var list = [];
  function E(id, name, o) {
    o.id = id;
    o.name = name;
    o.needs = o.needs || [];
    if (id.indexOf('backpack_') === 0 && o.needs.indexOf('backpack') === -1) o.needs.push('backpack');
    o.lvl = o.lvl || 1;
    o.stress = o.stress || [];
    o.sec = o.sec || '';
    o.type = o.type || (o.pat === 'core' ? 'iso' : 'compound');
    o.breath = o.breath || BREATH[o.pat];
    o.mist = (o.mist || []).concat(MIST[o.pat]).slice(0, 4);
    o.video = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(name + ' exercise proper form');
    list.push(o);
  }

  /* ---------- CHEST ---------- */
  E('pushup', 'Push-Up', { m: 'chest', sec: 'Triceps, front shoulders, core', pat: 'push', lvl: 1, stress: ['wrist'],
    start: 'Hands slightly wider than shoulders, body in one straight line from head to heels.',
    steps: ['Brace your core and squeeze your glutes.', 'Lower your chest toward the floor with elbows about 45 degrees from your body.', 'Stop just above the floor.', 'Press the floor away until your arms are straight.'],
    tech: 'Keep the body rigid like a plank. Move as one piece.', mist: ['Hips sagging toward the floor'], easy: 'incline_pushup', hard: 'feet_elevated_pushup' });
  E('incline_pushup', 'Incline Push-Up', { m: 'chest', sec: 'Triceps, front shoulders', pat: 'push', lvl: 1,
    start: 'Hands on a sturdy raised surface such as a bench, sofa arm or table edge. Body straight from head to heels.',
    steps: ['Brace your core.', 'Lower your chest toward the surface.', 'Press back up to straight arms.'],
    tech: 'The higher the surface, the easier the move. Lower the surface as you get stronger.', easy: null, hard: 'pushup' });
  E('feet_elevated_pushup', 'Feet-Elevated Push-Up', { m: 'chest', sec: 'Upper chest, shoulders, triceps', pat: 'push', lvl: 2, stress: ['wrist', 'shoulder'],
    start: 'Hands on the floor, feet on a sturdy bench or step behind you. Body in a straight line.',
    steps: ['Brace your core.', 'Lower your chest to just above the floor.', 'Press up until your arms are straight.'],
    tech: 'Keep your hips level with your shoulders and feet. Do not let them pike up.', easy: 'pushup', hard: null });
  E('floor_db_press', 'Dumbbell Floor Press', { m: 'chest', sec: 'Triceps, front shoulders', pat: 'push', needs: ['dumbbells'], lvl: 1,
    start: 'Lie on your back with knees bent, a dumbbell in each hand, upper arms resting on the floor, elbows about 45 degrees from your body.',
    steps: ['Press the dumbbells straight up over your chest.', 'Pause with arms straight but not locked hard.', 'Lower slowly until your upper arms touch the floor.', 'Pause briefly, then press again.'],
    tech: 'The floor limits the range of motion, which is easy on the shoulders. Keep wrists stacked over elbows.', easy: 'pushup', hard: 'db_bench_press' });
  E('db_bench_press', 'Dumbbell Bench Press', { m: 'chest', sec: 'Triceps, front shoulders', pat: 'push', needs: ['dumbbells', 'bench'], lvl: 1, stress: ['shoulder'],
    start: 'Lie on a bench with feet flat on the floor, shoulder blades pulled back and down, dumbbells held over your chest.',
    steps: ['Lower the dumbbells until your elbows are just below bench level.', 'Keep elbows about 45 degrees from your torso.', 'Press the dumbbells up and slightly together.'],
    tech: 'Keep your shoulder blades pinned to the bench the whole set.', mist: ['Flaring the elbows straight out to the sides'], easy: 'floor_db_press', hard: 'barbell_bench_press' });
  E('barbell_bench_press', 'Barbell Bench Press', { m: 'chest', sec: 'Triceps, front shoulders', pat: 'push', needs: ['barbell', 'bench'], lvl: 2, stress: ['shoulder'],
    start: 'Lie on the bench with eyes under the bar, feet flat, shoulder blades pulled back, hands just wider than shoulders.',
    steps: ['Unrack the bar over your shoulders.', 'Lower it to the middle of your chest under control.', 'Press back up in a slight arc to straight arms.'],
    tech: 'Use a spotter or safety arms when lifting heavy.', mist: ['Bouncing the bar off the chest', 'Lifting the hips off the bench'], easy: 'db_bench_press', hard: null });
  E('machine_chest_press', 'Machine Chest Press', { m: 'chest', sec: 'Triceps, front shoulders', pat: 'push', needs: ['machines'], lvl: 1,
    start: 'Adjust the seat so the handles sit level with the middle of your chest. Back flat against the pad.',
    steps: ['Grip the handles and set your shoulder blades back.', 'Press forward until your arms are nearly straight.', 'Return slowly until you feel a stretch across the chest.'],
    tech: 'A smooth, controlled tempo works better than adding weight too quickly.', easy: 'incline_pushup', hard: 'db_bench_press' });
  E('band_chest_press', 'Resistance Band Chest Press', { m: 'chest', sec: 'Triceps, front shoulders', pat: 'push', needs: ['bands'], lvl: 1,
    start: 'Anchor the band behind you at chest height (or wrap it across your upper back). Hold the ends at chest level, one foot forward.',
    steps: ['Press both hands forward until your arms are straight.', 'Squeeze your chest for a moment.', 'Return slowly, keeping tension on the band.'],
    tech: 'Stand tall and avoid leaning forward as you press.', easy: 'incline_pushup', hard: 'pushup' });
  E('db_floor_fly', 'Dumbbell Floor Fly', { m: 'chest', sec: 'Front shoulders', pat: 'push', needs: ['dumbbells'], lvl: 1, type: 'iso', stress: ['shoulder'],
    start: 'Lie on your back with knees bent. Hold dumbbells over your chest with a slight bend in the elbows.',
    steps: ['Open your arms out to the sides in a wide arc.', 'Stop when your upper arms touch the floor.', 'Squeeze the chest to bring the dumbbells back together over your chest.'],
    tech: 'Keep the same slight elbow bend throughout. This is not a press.', easy: null, hard: 'cable_fly' });
  E('cable_fly', 'Cable Fly', { m: 'chest', sec: 'Front shoulders', pat: 'push', needs: ['cables'], lvl: 2, type: 'iso',
    start: 'Set both pulleys at chest height or above. Stand in a split stance with a handle in each hand, slight bend in the elbows.',
    steps: ['Bring your hands together in front of your chest in a hugging arc.', 'Squeeze the chest at the center.', 'Return slowly until you feel a stretch.'],
    tech: 'Keep your torso still and your elbow angle fixed.', easy: 'db_floor_fly', hard: null });

  /* ---------- SHOULDERS ---------- */
  E('db_shoulder_press', 'Dumbbell Shoulder Press', { m: 'shoulders', sec: 'Triceps, upper chest', pat: 'push', needs: ['dumbbells'], lvl: 1, stress: ['shoulder'],
    start: 'Sit or stand tall with a dumbbell in each hand at shoulder height, palms facing forward, ribs down and core braced.',
    steps: ['Press the dumbbells overhead until your arms are straight.', 'Keep the dumbbells over your shoulders, not in front of you.', 'Lower under control back to shoulder height.'],
    tech: 'Squeeze your glutes and brace your core so your lower back does not arch.', mist: ['Arching the lower back to push the weight up'], easy: 'band_shoulder_press', hard: 'barbell_overhead_press' });
  E('band_shoulder_press', 'Resistance Band Shoulder Press', { m: 'shoulders', sec: 'Triceps', pat: 'push', needs: ['bands'], lvl: 1, stress: ['shoulder'],
    start: 'Stand on the band with feet hip-width apart. Hold the ends at shoulder height, elbows under your wrists.',
    steps: ['Press your hands overhead until your arms are straight.', 'Lower slowly back to shoulder height.'],
    tech: 'Keep your ribs down and avoid leaning back.', easy: null, hard: 'db_shoulder_press' });
  E('pike_pushup', 'Pike Push-Up', { m: 'shoulders', sec: 'Triceps, upper chest', pat: 'push', lvl: 2, stress: ['shoulder', 'wrist'],
    start: 'Start in a downward-dog position: hips high, hands shoulder-width, legs straight, head between your arms.',
    steps: ['Bend your elbows and lower the top of your head toward the floor between your hands.', 'Press back up to straight arms.'],
    tech: 'The more vertical your torso, the more it works the shoulders.', easy: 'incline_pushup', hard: null });
  E('machine_shoulder_press', 'Machine Shoulder Press', { m: 'shoulders', sec: 'Triceps', pat: 'push', needs: ['machines'], lvl: 1, stress: ['shoulder'],
    start: 'Set the seat so the handles are at shoulder height. Back against the pad, feet flat.',
    steps: ['Press the handles up until your arms are nearly straight.', 'Lower slowly to the start position.'],
    tech: 'Keep your head and back against the pad.', easy: null, hard: 'db_shoulder_press' });
  E('barbell_overhead_press', 'Barbell Overhead Press', { m: 'shoulders', sec: 'Triceps, upper chest, core', pat: 'push', needs: ['barbell'], lvl: 2, stress: ['shoulder', 'back'],
    start: 'Bar at collarbone height, hands just outside the shoulders, elbows slightly in front of the bar, glutes and core tight.',
    steps: ['Press the bar straight up, moving your head slightly back then through.', 'Lock out with the bar over the middle of your feet.', 'Lower the bar back to your collarbone.'],
    tech: 'Brace hard so the load is carried by your whole body, not your lower back.', easy: 'db_shoulder_press', hard: null });
  E('db_lateral_raise', 'Dumbbell Lateral Raise', { m: 'shoulders', sec: 'Upper traps', pat: 'push', needs: ['dumbbells'], lvl: 1, type: 'iso',
    start: 'Stand tall with light dumbbells at your sides, slight bend in the elbows.',
    steps: ['Raise your arms out to the sides until they reach about shoulder height.', 'Pause briefly.', 'Lower slowly.'],
    tech: 'Lead with your elbows. Light weights with strict form work best.', mist: ['Swinging the body to lift heavier weights'], easy: 'band_lateral_raise', hard: 'cable_lateral_raise' });
  E('band_lateral_raise', 'Band Lateral Raise', { m: 'shoulders', sec: 'Upper traps', pat: 'push', needs: ['bands'], lvl: 1, type: 'iso',
    start: 'Stand on the band, holding the ends at your sides with a slight bend in the elbows.',
    steps: ['Raise your arms out to the sides to shoulder height.', 'Lower slowly, keeping tension on the band.'],
    tech: 'Stop at shoulder height. Raising higher shifts work to the neck.', easy: null, hard: 'db_lateral_raise' });
  E('cable_lateral_raise', 'Cable Lateral Raise', { m: 'shoulders', sec: 'Upper traps', pat: 'push', needs: ['cables'], lvl: 2, type: 'iso',
    start: 'Set the pulley low. Stand side-on to the machine and hold the handle with the far hand.',
    steps: ['Raise your arm out to the side to shoulder height.', 'Lower slowly under control.'],
    tech: 'The cable keeps tension at the bottom of the movement where dumbbells do not.', easy: 'db_lateral_raise', hard: null });
  E('band_face_pull', 'Band Face Pull', { m: 'shoulders', sec: 'Rear shoulders, upper back', pat: 'pull', needs: ['bands'], lvl: 1, type: 'iso',
    start: 'Anchor a band at face height. Hold the ends with palms facing down and step back until the band is taut.',
    steps: ['Pull the band toward your face, splitting your hands apart.', 'Squeeze your shoulder blades together.', 'Return slowly.'],
    tech: 'Think of pulling the band apart, not just back.', easy: null, hard: 'face_pull' });
  E('face_pull', 'Cable Face Pull', { m: 'shoulders', sec: 'Rear shoulders, upper back', pat: 'pull', needs: ['cables'], lvl: 1, type: 'iso',
    start: 'Set the rope at face height. Hold the ends with palms facing in, step back and stand tall.',
    steps: ['Pull the rope toward your face, elbows high.', 'Squeeze your shoulder blades together.', 'Return slowly.'],
    tech: 'Keep your torso still and use a weight you can control.', easy: 'band_face_pull', hard: null });

  /* ---------- TRICEPS ---------- */
  E('bench_dip', 'Bench Dip', { m: 'triceps', sec: 'Chest, front shoulders', pat: 'push', needs: ['bench'], lvl: 1, stress: ['shoulder', 'wrist'],
    start: 'Sit on the edge of a bench, hands beside your hips. Slide forward so your hips are off the bench, legs bent.',
    steps: ['Bend your elbows and lower your body until your upper arms are about parallel to the floor.', 'Press back up to straight arms.'],
    tech: 'Keep your back close to the bench. Stop if the front of your shoulder feels uncomfortable.', easy: null, hard: null });
  E('diamond_pushup', 'Diamond Push-Up', { m: 'triceps', sec: 'Chest, front shoulders', pat: 'push', lvl: 2, stress: ['wrist', 'shoulder'],
    start: 'Push-up position with hands close together under your chest, thumbs and index fingers forming a diamond.',
    steps: ['Lower your chest toward your hands, elbows tracking back.', 'Press up to straight arms.'],
    tech: 'Do it on your knees or an incline first if full reps are too hard.', easy: 'incline_pushup', hard: null });
  E('db_overhead_triceps', 'Dumbbell Overhead Triceps Extension', { m: 'triceps', sec: '', pat: 'push', needs: ['dumbbells'], lvl: 1, type: 'iso', stress: ['shoulder', 'elbow'],
    start: 'Stand or sit tall holding one dumbbell with both hands overhead, arms straight.',
    steps: ['Bend your elbows to lower the dumbbell behind your head.', 'Keep your upper arms close to your ears.', 'Straighten your arms to return.'],
    tech: 'Only your forearms move. Keep your elbows pointing forward.', easy: 'band_triceps_pushdown', hard: null });
  E('triceps_pushdown', 'Cable Triceps Pushdown', { m: 'triceps', sec: '', pat: 'push', needs: ['cables'], lvl: 1, type: 'iso',
    start: 'Stand facing a high pulley with a bar or rope, elbows pinned to your sides.',
    steps: ['Press the handle down until your arms are straight.', 'Squeeze the triceps.', 'Let it rise slowly until your forearms are just past parallel.'],
    tech: 'Keep your elbows still. Only your forearms move.', easy: 'band_triceps_pushdown', hard: null });
  E('band_triceps_pushdown', 'Band Triceps Pushdown', { m: 'triceps', sec: '', pat: 'push', needs: ['bands'], lvl: 1, type: 'iso',
    start: 'Anchor a band high (over a door or pull-up bar). Hold the ends with elbows at your sides.',
    steps: ['Push your hands down until your arms are straight.', 'Return slowly.'],
    tech: 'Keep your elbows pinned to your sides.', easy: null, hard: 'triceps_pushdown' });

  /* ---------- BACK ---------- */
  E('pullup', 'Pull-Up', { m: 'back', sec: 'Biceps, rear shoulders', pat: 'pull', needs: ['pullup_bar'], lvl: 3, stress: ['shoulder', 'elbow'],
    start: 'Hang from the bar with hands slightly wider than shoulders, palms facing away, shoulders pulled down.',
    steps: ['Pull your elbows down toward your ribs.', 'Bring your chin above the bar.', 'Lower slowly to a full hang.'],
    tech: 'Start each rep by pulling the shoulder blades down. Avoid kicking or swinging.', easy: 'chinup', hard: null });
  E('chinup', 'Chin-Up', { m: 'back', sec: 'Biceps', pat: 'pull', needs: ['pullup_bar'], lvl: 2, stress: ['elbow'],
    start: 'Hang from the bar with hands shoulder-width apart, palms facing you.',
    steps: ['Pull your chest toward the bar.', 'Bring your chin over the bar.', 'Lower slowly to a full hang.'],
    tech: 'If you cannot do a full rep, lower yourself slowly from the top (negatives).', easy: 'band_lat_pulldown', hard: 'pullup' });
  E('band_lat_pulldown', 'Band Lat Pulldown', { m: 'back', sec: 'Biceps', pat: 'pull', needs: ['bands'], lvl: 1,
    start: 'Anchor a band high. Kneel or sit facing it, holding the band with arms overhead.',
    steps: ['Pull your elbows down toward your ribs.', 'Squeeze your shoulder blades down and back.', 'Return slowly.'],
    tech: 'Lead with your elbows, not your hands.', easy: null, hard: 'chinup' });
  E('lat_pulldown', 'Lat Pulldown', { m: 'back', sec: 'Biceps, rear shoulders', pat: 'pull', needs: ['machines'], lvl: 1,
    start: 'Sit with thighs secured under the pad, hands just wider than shoulders on the bar, chest tall.',
    steps: ['Pull the bar to your upper chest, driving elbows down.', 'Squeeze your back.', 'Return slowly until your arms are straight.'],
    tech: 'Lean back only slightly and do not yank the bar.', mist: ['Pulling the bar behind the neck'], easy: 'band_lat_pulldown', hard: 'pullup' });
  E('db_row', 'One-Arm Dumbbell Row', { m: 'back', sec: 'Biceps, rear shoulders', pat: 'pull', needs: ['dumbbells'], lvl: 1, stress: ['back'],
    start: 'Place one hand and the same-side knee on a bench or sturdy chair (or stand in a split stance with one hand on a thigh). Hold a dumbbell with the other arm hanging straight down. Back flat.',
    steps: ['Pull the dumbbell toward your hip, elbow close to your body.', 'Squeeze your shoulder blade toward your spine.', 'Lower slowly until your arm is straight.'],
    tech: 'Keep your torso still. Do not twist to lift.', easy: 'band_row', hard: 'barbell_row' });
  E('band_row', 'Resistance Band Row', { m: 'back', sec: 'Biceps, rear shoulders', pat: 'pull', needs: ['bands'], lvl: 1,
    start: 'Sit on the floor with legs straight and the band looped around your feet, or anchor it at chest height. Hold the ends with arms straight.',
    steps: ['Pull your hands toward your lower ribs.', 'Squeeze your shoulder blades together.', 'Return slowly.'],
    tech: 'Sit tall and avoid leaning back as you pull.', easy: null, hard: 'db_row' });
  E('seated_cable_row', 'Seated Cable Row', { m: 'back', sec: 'Biceps, rear shoulders', pat: 'pull', needs: ['cables'], lvl: 1,
    start: 'Sit with feet on the platform, knees slightly bent, chest tall, arms straight holding the handle.',
    steps: ['Pull the handle toward your stomach.', 'Squeeze your shoulder blades together.', 'Return slowly, letting your shoulders stretch forward slightly.'],
    tech: 'Keep your torso upright and stable.', easy: 'band_row', hard: 'barbell_row' });
  E('machine_row', 'Machine Row', { m: 'back', sec: 'Biceps, rear shoulders', pat: 'pull', needs: ['machines'], lvl: 1,
    start: 'Adjust the seat so you can reach the handles with arms straight. Chest against the pad.',
    steps: ['Pull the handles back, elbows close to your sides.', 'Squeeze your shoulder blades together.', 'Return slowly.'],
    tech: 'Keep your chest on the pad and avoid shrugging.', easy: 'band_row', hard: 'db_row' });
  E('barbell_row', 'Barbell Row', { m: 'back', sec: 'Biceps, lower back, rear shoulders', pat: 'pull', needs: ['barbell'], lvl: 2, stress: ['back'],
    start: 'Hold the bar with an overhand grip, hinge at the hips until your torso is near 45 degrees, back flat, knees soft.',
    steps: ['Pull the bar toward your lower ribs.', 'Squeeze your shoulder blades together.', 'Lower under control.'],
    tech: 'Hold the hinge position firmly. If your back rounds, lower the weight.', easy: 'db_row', hard: null });
  E('superman', 'Superman', { m: 'back', sec: 'Lower back, glutes', pat: 'pull', lvl: 1, type: 'iso', stress: ['back'],
    start: 'Lie face down with your arms extended overhead and legs straight.',
    steps: ['Lift your arms, chest and legs a few centimetres off the floor.', 'Hold for a second.', 'Lower slowly.'],
    tech: 'Lift only as high as is comfortable. Keep your neck neutral.', easy: null, hard: null });

  /* ---------- BICEPS ---------- */
  E('db_curl', 'Dumbbell Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['dumbbells'], lvl: 1, type: 'iso', stress: ['elbow'],
    start: 'Stand tall with a dumbbell in each hand, arms at your sides, palms facing forward.',
    steps: ['Curl the dumbbells toward your shoulders.', 'Squeeze at the top.', 'Lower slowly to straight arms.'],
    tech: 'Keep your elbows pinned to your sides.', mist: ['Swinging the torso to lift the weight'], easy: 'band_curl', hard: 'barbell_curl' });
  E('hammer_curl', 'Hammer Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['dumbbells'], lvl: 1, type: 'iso', stress: ['elbow'],
    start: 'Stand tall with dumbbells at your sides, palms facing each other.',
    steps: ['Curl the dumbbells up, keeping palms facing in.', 'Lower slowly.'],
    tech: 'Keep your wrists straight and elbows still.', easy: 'band_curl', hard: null });
  E('band_curl', 'Band Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['bands'], lvl: 1, type: 'iso',
    start: 'Stand on the band with feet hip-width apart, holding the ends with palms facing forward.',
    steps: ['Curl your hands toward your shoulders.', 'Lower slowly, keeping tension.'],
    tech: 'Keep your elbows at your sides.', easy: null, hard: 'db_curl' });
  E('cable_curl', 'Cable Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['cables'], lvl: 1, type: 'iso',
    start: 'Face a low pulley holding a straight or EZ bar, elbows at your sides.',
    steps: ['Curl the bar to your shoulders.', 'Lower slowly.'],
    tech: 'Keep a steady tempo and still elbows.', easy: 'band_curl', hard: null });
  E('barbell_curl', 'Barbell Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['barbell'], lvl: 2, type: 'iso', stress: ['elbow'],
    start: 'Stand tall holding a barbell with an underhand grip, shoulder-width apart.',
    steps: ['Curl the bar to your shoulders.', 'Lower slowly to straight arms.'],
    tech: 'Do not lean back. Use a weight you can control.', easy: 'db_curl', hard: null });

  /* ---------- LEGS ---------- */
  E('bodyweight_squat', 'Bodyweight Squat', { m: 'quads', sec: 'Glutes, hamstrings', pat: 'legs', lvl: 1, stress: ['knee'],
    start: 'Stand with feet shoulder-width apart, toes turned out slightly, chest tall.',
    steps: ['Push your hips back and bend your knees.', 'Lower until your thighs are about parallel to the floor, or as low as you can with good form.', 'Drive through your whole foot to stand.'],
    tech: 'Keep your knees tracking in line with your toes and your heels down.', easy: null, hard: 'goblet_squat' });
  E('goblet_squat', 'Goblet Squat', { m: 'quads', sec: 'Glutes, core', pat: 'legs', needs: ['dumbbells'], lvl: 1, stress: ['knee'],
    start: 'Hold one dumbbell vertically against your chest with both hands. Feet shoulder-width apart.',
    steps: ['Sit down between your knees, keeping your chest tall.', 'Lower until your elbows touch the inside of your knees or your thighs are parallel.', 'Stand up by driving through your feet.'],
    tech: 'The weight in front helps you stay upright. A great squat for learning the pattern.', easy: 'bodyweight_squat', hard: 'barbell_squat' });
  E('band_squat', 'Band Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['bands'], lvl: 1, stress: ['knee'],
    start: 'Stand on the band with feet shoulder-width apart, holding the ends at your shoulders.',
    steps: ['Squat down, pushing your hips back.', 'Stand up against the band tension.'],
    tech: 'Keep your chest tall and the band tight on your shoulders.', easy: 'bodyweight_squat', hard: 'goblet_squat' });
  E('barbell_squat', 'Barbell Back Squat', { m: 'quads', sec: 'Glutes, hamstrings, core', pat: 'legs', needs: ['barbell'], lvl: 3, stress: ['knee', 'back'],
    start: 'Bar resting on your upper back, feet shoulder-width apart, core braced.',
    steps: ['Sit down and back, knees tracking over your toes.', 'Lower to at least parallel if your mobility allows.', 'Drive up through your whole foot.'],
    tech: 'Always use safety arms or a spotter. Learn the squat with lighter weights first.', easy: 'goblet_squat', hard: null });
  E('leg_press', 'Leg Press', { m: 'quads', sec: 'Glutes, hamstrings', pat: 'legs', needs: ['machines'], lvl: 1, stress: ['knee'],
    start: 'Sit with your back flat against the pad and feet shoulder-width apart on the platform.',
    steps: ['Lower the platform until your knees are around 90 degrees.', 'Press through your whole foot to extend your legs.'],
    tech: 'Do not lock your knees hard at the top and keep your hips on the seat.', easy: 'bodyweight_squat', hard: 'goblet_squat' });
  E('leg_extension', 'Leg Extension', { m: 'quads', sec: '', pat: 'legs', needs: ['machines'], lvl: 1, type: 'iso', stress: ['knee'],
    start: 'Sit with the pad resting on your lower shins and the knee joint lined up with the machine pivot.',
    steps: ['Straighten your legs fully.', 'Squeeze the quads at the top.', 'Lower slowly.'],
    tech: 'Use a moderate weight and controlled tempo.', easy: null, hard: null });
  E('reverse_lunge', 'Reverse Lunge', { m: 'quads', sec: 'Glutes, hamstrings', pat: 'legs', lvl: 1, stress: ['knee'],
    start: 'Stand tall with feet hip-width apart, hands on hips.',
    steps: ['Step one leg back and lower until both knees are around 90 degrees.', 'Push through the front foot to return to standing.', 'Alternate legs.'],
    tech: 'Keep your front knee above your ankle and your torso upright.', easy: 'bodyweight_squat', hard: 'bulgarian_split_squat' });
  E('bulgarian_split_squat', 'Bulgarian Split Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['bench'], lvl: 2, stress: ['knee'],
    start: 'Stand a stride in front of a bench and place the top of one foot on it behind you.',
    steps: ['Lower straight down until your front thigh is about parallel to the floor.', 'Drive through your front foot to stand.'],
    tech: 'Start with bodyweight. Add dumbbells when balance is solid.', easy: 'reverse_lunge', hard: null });
  E('step_up', 'Step-Up', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['bench'], lvl: 1, stress: ['knee'],
    start: 'Stand facing a sturdy bench or step, one foot on top.',
    steps: ['Drive through the top foot to stand on the bench.', 'Lower the other foot slowly back to the floor.', 'Finish all reps on one side, then switch.'],
    tech: 'Use the front leg to do the work. Do not push off the back foot.', easy: 'bodyweight_squat', hard: null });
  E('wall_sit', 'Wall Sit', { m: 'quads', sec: 'Glutes', pat: 'legs', lvl: 1, type: 'iso', stress: ['knee'], timed: true,
    start: 'Stand with your back against a wall and feet about 60 cm out from it.',
    steps: ['Slide down until your thighs are about parallel to the floor.', 'Hold for the target time.', 'Slide back up.'],
    tech: 'Keep your whole back against the wall and knees over ankles.', easy: null, hard: null });
  E('romanian_deadlift', 'Dumbbell Romanian Deadlift', { m: 'hamstrings', sec: 'Glutes, lower back', pat: 'legs', needs: ['dumbbells'], lvl: 1, stress: ['back'],
    start: 'Stand holding dumbbells in front of your thighs, feet hip-width apart, soft knees.',
    steps: ['Push your hips straight back and slide the dumbbells down your thighs.', 'Lower until you feel a stretch in the back of your legs, back flat.', 'Squeeze your glutes to stand tall.'],
    tech: 'It is a hip hinge, not a squat. Keep the dumbbells close to your legs.', mist: ['Rounding the lower back'], easy: 'glute_bridge', hard: 'barbell_rdl' });
  E('barbell_rdl', 'Barbell Romanian Deadlift', { m: 'hamstrings', sec: 'Glutes, lower back', pat: 'legs', needs: ['barbell'], lvl: 2, stress: ['back'],
    start: 'Stand holding a barbell at hip height, feet hip-width apart, soft knees.',
    steps: ['Push your hips back, sliding the bar down your thighs.', 'Lower until you feel a strong hamstring stretch, back flat.', 'Drive your hips forward to stand.'],
    tech: 'Keep the bar in contact with your legs the whole way.', easy: 'romanian_deadlift', hard: null });
  E('leg_curl', 'Machine Leg Curl', { m: 'hamstrings', sec: '', pat: 'legs', needs: ['machines'], lvl: 1, type: 'iso',
    start: 'Adjust the pad to sit just above your heels. Hips pressed into the seat or bench.',
    steps: ['Curl your heels toward your glutes.', 'Squeeze the hamstrings.', 'Lower slowly.'],
    tech: 'Control the lowering phase.', easy: null, hard: null });
  E('band_good_morning', 'Band Good Morning', { m: 'hamstrings', sec: 'Glutes, lower back', pat: 'legs', needs: ['bands'], lvl: 1, stress: ['back'],
    start: 'Stand on one end of the band and loop the other end over the back of your neck and shoulders.',
    steps: ['Push your hips back with a flat back.', 'Lower your torso until you feel a hamstring stretch.', 'Drive your hips forward to stand.'],
    tech: 'Keep the knees soft and hinge from the hips only.', easy: 'glute_bridge', hard: 'romanian_deadlift' });
  E('glute_bridge', 'Glute Bridge', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', lvl: 1,
    start: 'Lie on your back with knees bent and feet flat, hip-width apart.',
    steps: ['Drive through your heels and lift your hips.', 'Squeeze your glutes at the top so your body forms a straight line from shoulders to knees.', 'Lower slowly.'],
    tech: 'Do not arch your lower back. The movement comes from the hips.', easy: null, hard: 'db_hip_thrust' });
  E('db_hip_thrust', 'Dumbbell Hip Thrust', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', needs: ['dumbbells', 'bench'], lvl: 1,
    start: 'Sit on the floor with your upper back against a bench edge and a dumbbell resting on your hips.',
    steps: ['Drive through your heels to lift your hips until your torso is level.', 'Squeeze your glutes hard at the top.', 'Lower under control.'],
    tech: 'Keep your chin tucked and ribs down.', easy: 'glute_bridge', hard: null });
  E('cable_pull_through', 'Cable Pull-Through', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', needs: ['cables'], lvl: 1,
    start: 'Face away from a low pulley with a rope between your legs, feet wider than hips.',
    steps: ['Hinge your hips back letting the rope travel between your legs.', 'Drive your hips forward and squeeze your glutes to stand.'],
    tech: 'A hip hinge. Keep your back flat throughout.', easy: 'glute_bridge', hard: null });
  E('calf_raise', 'Standing Calf Raise', { m: 'calves', sec: '', pat: 'legs', lvl: 1, type: 'iso',
    start: 'Stand on the edge of a step with the balls of your feet on it and heels hanging off (hold a wall for balance).',
    steps: ['Rise up onto your toes as high as you can.', 'Pause at the top.', 'Lower your heels below the step level slowly.'],
    tech: 'Use the full range of motion. Add a dumbbell in one hand when bodyweight is easy.', easy: null, hard: null });

  /* ---------- CORE ---------- */
  E('plank', 'Plank', { m: 'core', sec: 'Shoulders, glutes', pat: 'core', lvl: 1, type: 'iso', timed: true,
    start: 'Forearms on the floor with elbows under your shoulders, body in a straight line.',
    steps: ['Brace your core and squeeze your glutes.', 'Hold the position for the target time.', 'Stop when your hips begin to sag.'],
    tech: 'Quality over time. End the set when form slips.', easy: 'dead_bug', hard: null });
  E('dead_bug', 'Dead Bug', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 1, type: 'iso',
    start: 'Lie on your back with arms pointing to the ceiling and knees bent at 90 degrees over your hips.',
    steps: ['Press your lower back gently into the floor.', 'Lower the opposite arm and leg toward the floor slowly.', 'Return and switch sides.'],
    tech: 'Keep your lower back pressed down. Move only as far as you can maintain that.', easy: null, hard: 'plank' });
  E('side_plank', 'Side Plank', { m: 'core', sec: 'Obliques, glutes', pat: 'core', lvl: 1, type: 'iso', timed: true, stress: ['shoulder'],
    start: 'Lie on your side with your forearm under your shoulder and legs stacked.',
    steps: ['Lift your hips so your body is a straight line.', 'Hold for the target time.', 'Switch sides.'],
    tech: 'Keep your hips high and body straight. Bend your knees to make it easier.', easy: null, hard: null });
  E('bicycle_crunch', 'Bicycle Crunch', { m: 'core', sec: 'Obliques', pat: 'core', lvl: 1, type: 'iso', stress: ['back'],
    start: 'Lie on your back with hands lightly behind your head and knees lifted.',
    steps: ['Bring one elbow toward the opposite knee while extending the other leg.', 'Switch sides in a smooth pedaling motion.'],
    tech: 'Rotate through the ribs and do not pull on your neck.', easy: 'dead_bug', hard: null });
  E('mountain_climber', 'Mountain Climber', { m: 'core', sec: 'Shoulders, hip flexors', pat: 'core', lvl: 1, stress: ['wrist'], cardio: true,
    start: 'High plank position with hands under shoulders.',
    steps: ['Drive one knee toward your chest.', 'Switch legs quickly, as if running in place.'],
    tech: 'Keep your hips low and your core tight.', easy: 'plank', hard: null });
  E('hanging_knee_raise', 'Hanging Knee Raise', { m: 'core', sec: 'Hip flexors, forearms', pat: 'core', needs: ['pullup_bar'], lvl: 2, stress: ['shoulder'],
    start: 'Hang from a bar with arms straight and shoulders engaged.',
    steps: ['Raise your knees toward your chest, curling your pelvis up.', 'Lower slowly without swinging.'],
    tech: 'Curl the pelvis, do not just lift the legs.', easy: 'dead_bug', hard: null });
  E('cable_crunch', 'Cable Crunch', { m: 'core', sec: '', pat: 'core', needs: ['cables'], lvl: 2, type: 'iso',
    start: 'Kneel facing a high pulley holding a rope beside your head.',
    steps: ['Curl your ribs toward your hips.', 'Hold briefly.', 'Return slowly.'],
    tech: 'Move through the spine, not by sitting back onto your heels.', easy: 'bicycle_crunch', hard: null });
  E('pallof_press', 'Pallof Press', { m: 'core', sec: 'Obliques, shoulders', pat: 'core', needs: ['bands'], lvl: 1, type: 'iso',
    start: 'Anchor a band at chest height. Stand side-on holding the band at your chest, feet hip-width.',
    steps: ['Press your hands straight out in front of you.', 'Hold for two seconds resisting the pull.', 'Bring your hands back to your chest.'],
    tech: 'The goal is to stay still and resist rotation.', easy: 'dead_bug', hard: null });


  /* ---------- MORE BODYWEIGHT: PUSHING ---------- */
  E('knee_pushup', 'Knee Push-Up', { m: 'chest', sec: 'Triceps, front shoulders, core', pat: 'push', lvl: 1, stress: ['wrist'],
    start: 'Hands slightly wider than shoulders, knees on the floor (use a mat), body in a straight line from head to knees.',
    steps: ['Brace your core and squeeze your glutes.', 'Lower your chest toward the floor with elbows about 45 degrees from your body.', 'Stop just above the floor.', 'Press the floor away until your arms are straight.'],
    tech: 'A great first step toward full push-ups. Keep the line from head to knees, hips not sagging.', mist: ['Pushing the hips back toward the heels'], easy: null, hard: 'pushup' });
  E('wide_pushup', 'Wide Push-Up', { m: 'chest', sec: 'Front shoulders, triceps', pat: 'push', lvl: 1, stress: ['wrist', 'shoulder'],
    start: 'Push-up position with hands a hand-width or two wider than your shoulders.',
    steps: ['Brace your core.', 'Lower your chest between your hands.', 'Press back up to straight arms.'],
    tech: 'The wide grip shifts more work to the chest. Keep elbows about 60 degrees from your body, not flared out flat.', easy: 'knee_pushup', hard: 'archer_pushup' });
  E('archer_pushup', 'Archer Push-Up', { m: 'chest', sec: 'Triceps, shoulders, core', pat: 'push', lvl: 3, stress: ['wrist', 'shoulder'],
    start: 'Push-up position with hands very wide, about twice shoulder width.',
    steps: ['Shift your weight toward one hand and bend that elbow as you lower.', 'Keep the other arm almost straight, sliding along the floor.', 'Press back to the middle, then repeat to the other side.'],
    tech: 'One side does most of the work, like a step toward a one-arm push-up. Go slowly and keep hips level.', easy: 'wide_pushup', hard: null });
  E('clap_pushup', 'Explosive Push-Up', { m: 'chest', sec: 'Triceps, shoulders', pat: 'push', lvl: 3, stress: ['wrist', 'shoulder'],
    start: 'Push-up position on a soft surface, body in a straight line.',
    steps: ['Lower with control to just above the floor.', 'Push up hard so your hands leave the floor.', 'Land softly with slightly bent elbows and go straight into the next rep.'],
    tech: 'Power work. Only do it fresh and stop the set when the height of the push drops.', mist: ['Landing with locked elbows'], easy: 'pushup', hard: null });
  E('spiderman_pushup', 'Spider-Man Push-Up', { m: 'chest', sec: 'Obliques, hip flexors, triceps', pat: 'push', lvl: 2, stress: ['wrist'],
    start: 'Push-up position, body in a straight line.',
    steps: ['Lower into a push-up.', 'As you lower, drive one knee out toward the same elbow.', 'Press up and return the leg, then alternate sides.'],
    tech: 'Keep the hips low and move the knee smoothly, not with a jerk.', easy: 'pushup', hard: null });
  E('pseudo_planche_pushup', 'Pseudo Planche Push-Up', { m: 'chest', sec: 'Front shoulders, triceps, core', pat: 'push', lvl: 3, stress: ['wrist', 'shoulder'],
    start: 'Push-up position with hands by your hips and fingers pointing back or out, shoulders leaning well forward over your hands.',
    steps: ['Lean forward until your shoulders are past your hands.', 'Lower your chest toward the floor, keeping the lean.', 'Press up, keeping elbows close to your ribs.'],
    tech: 'Advanced and very demanding on wrists and shoulders. Warm up well and start with a small lean.', easy: 'diamond_pushup', hard: null });
  E('hindu_pushup', 'Hindu Push-Up', { m: 'shoulders', sec: 'Chest, triceps, lower back', pat: 'push', lvl: 2, stress: ['wrist', 'shoulder', 'back'],
    start: 'Start in a pike position, hips high, hands and feet on the floor.',
    steps: ['Bend your elbows and swoop your chest forward and down, close to the floor.', 'Press through your arms into an upward-facing dog position with hips low.', 'Reverse the path back to the pike.'],
    tech: 'Flow smoothly, like a wave. Keep the movement small if your lower back feels tight.', easy: 'pike_pushup', hard: null });
  E('floor_dip', 'Floor Triceps Dip', { m: 'triceps', sec: 'Chest, front shoulders', pat: 'push', lvl: 1, stress: ['wrist', 'shoulder'],
    start: 'Sit on the floor, knees bent, hands behind you with fingers pointing toward your feet. Lift your hips a little off the floor.',
    steps: ['Bend your elbows straight back to lower your hips toward the floor.', 'Stop when your elbows reach about 90 degrees.', 'Press through your palms to straighten your arms.'],
    tech: 'No bench needed. Keep your chest open and your shoulders away from your ears.', mist: ['Letting the shoulders roll forward'], easy: null, hard: 'diamond_pushup' });
  E('wall_handstand_hold', 'Wall Handstand Hold', { m: 'shoulders', sec: 'Triceps, core, upper back', pat: 'push', lvl: 3, type: 'iso', timed: true, stress: ['wrist', 'shoulder'],
    start: 'Place your hands on the floor a hand-length from a wall. Kick up one leg at a time until your heels rest on the wall.',
    steps: ['Push the floor away tall through your shoulders.', 'Keep ribs down and body in a straight line.', 'Hold for the target time, then come down one leg at a time.'],
    tech: 'Needs good wrists and shoulders and a clear wall. Start with short holds and get a spotter if you are new to it.', easy: 'pike_pushup', hard: null });
  E('inchworm', 'Inchworm', { m: 'shoulders', sec: 'Hamstrings, core, chest', pat: 'push', lvl: 1, stress: ['wrist'],
    start: 'Stand tall with feet hip-width apart.',
    steps: ['Fold forward and place your hands on the floor.', 'Walk your hands forward until you are in a plank.', 'Take a small walk back with your feet toward your hands.', 'Stand up and repeat.'],
    tech: 'Keep your legs as straight as you comfortably can. Move slowly and keep your core tight in the plank.', easy: null, hard: 'pike_pushup' });
  E('shadow_boxing', 'Shadow Boxing', { m: 'shoulders', sec: 'Core, calves, heart rate', pat: 'push', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: 'Stand with feet shoulder-width apart, knees soft, fists up by your chin.',
    steps: ['Throw straight punches forward, rotating your hips with each one.', 'Mix in hooks and a little footwork.', 'Keep your hands coming back to your chin.'],
    tech: 'Stay light on your feet and keep your shoulders relaxed. Punch fast, not hard.', easy: null, hard: null });

  /* ---------- MORE BODYWEIGHT: PULLING AND BACK ---------- */
  E('reverse_snow_angel', 'Reverse Snow Angel', { m: 'back', sec: 'Rear shoulders, lower back', pat: 'pull', lvl: 1, type: 'iso',
    start: 'Lie face down, arms by your sides, palms down, forehead hovering just above the floor.',
    steps: ['Lift your chest and arms slightly off the floor.', 'Sweep your arms in a wide arc up beside your head.', 'Sweep them back to your sides, keeping them off the floor.'],
    tech: 'Squeeze your shoulder blades together the whole time. Small, controlled sweeps beat big wild ones.', easy: 'superman', hard: 'prone_y_raise' });
  E('prone_y_raise', 'Prone Y Raise', { m: 'shoulders', sec: 'Upper back, lower traps', pat: 'pull', lvl: 1, type: 'iso',
    start: 'Lie face down with arms stretched overhead in a Y shape, thumbs pointing up.',
    steps: ['Lift your arms and chest a few centimetres off the floor.', 'Hold for one second, squeezing your shoulder blades down and together.', 'Lower slowly.'],
    tech: 'Tiny range, big squeeze. Keep your neck long and look at the floor.', easy: 'superman', hard: null });
  E('swimmer', 'Swimmer', { m: 'back', sec: 'Glutes, rear shoulders', pat: 'pull', lvl: 1, type: 'iso',
    start: 'Lie face down with arms and legs stretched out long.',
    steps: ['Lift your arms, chest and legs slightly off the floor.', 'Flutter opposite arm and leg up and down in small quick movements.', 'Keep your neck long and breathe steadily.'],
    tech: 'Move from the back muscles, not by swinging your limbs.', easy: 'superman', hard: null });
  E('isometric_curl', 'Towel Isometric Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', lvl: 1, type: 'iso', timed: true,
    start: 'Stand on the middle of a towel with one foot and hold both ends in your hands, elbows at 90 degrees.',
    steps: ['Pull up on the towel as hard as you can while your foot holds it down.', 'Hold the tension for the target time.', 'Relax and repeat.'],
    tech: 'Keep your shoulders down and breathe. Build up the effort over the first 2 seconds.', easy: null, hard: 'db_curl' });

  /* ---------- MORE BODYWEIGHT: LEGS ---------- */
  E('jump_squat', 'Jump Squat', { m: 'quads', sec: 'Glutes, calves', pat: 'legs', lvl: 2, stress: ['knee'],
    start: 'Stand with feet shoulder-width apart.',
    steps: ['Squat down until your thighs are about parallel.', 'Jump up explosively, reaching tall.', 'Land softly on the whole foot and go straight into the next squat.'],
    tech: 'Land quietly with bent knees. Stop the set when your landings get noisy.', mist: ['Landing with stiff knees'], easy: 'bodyweight_squat', hard: null });
  E('sumo_squat', 'Sumo Squat', { m: 'quads', sec: 'Inner thighs, glutes', pat: 'legs', lvl: 1, stress: ['knee'],
    start: 'Stand with feet wider than your shoulders, toes turned out about 30 degrees.',
    steps: ['Sit down between your knees with your chest tall.', 'Keep your knees tracking over your toes.', 'Drive through your feet to stand.'],
    tech: 'Wide stance, upright chest. Squeeze your glutes at the top.', easy: 'bodyweight_squat', hard: 'cossack_squat' });
  E('pause_squat', 'Pause Squat', { m: 'quads', sec: 'Glutes, core', pat: 'legs', lvl: 2, stress: ['knee'],
    start: 'Stand with feet shoulder-width apart.',
    steps: ['Squat down with control.', 'Pause for two to three seconds at the bottom, staying tight.', 'Stand up smoothly.'],
    tech: 'The pause removes the bounce and makes bodyweight squats much harder.', easy: 'bodyweight_squat', hard: 'pistol_squat' });
  E('split_squat', 'Split Squat', { m: 'quads', sec: 'Glutes, hamstrings', pat: 'legs', lvl: 1, stress: ['knee'],
    start: 'Take a long step forward, back heel lifted, feet hip-width apart as if on rails.',
    steps: ['Lower your back knee straight down toward the floor.', 'Keep your front shin nearly vertical.', 'Press through the front foot to rise.'],
    tech: 'Feet stay in place the whole set. Do all reps on one leg, then switch.', easy: 'bodyweight_squat', hard: 'bulgarian_split_squat' });
  E('forward_lunge', 'Forward Lunge', { m: 'quads', sec: 'Glutes, hamstrings', pat: 'legs', lvl: 1, stress: ['knee'],
    start: 'Stand tall with feet together.',
    steps: ['Step forward and lower until both knees are about 90 degrees.', 'Push back off the front foot to the start.', 'Alternate legs.'],
    tech: 'Keep your torso upright and your front knee above your ankle.', easy: 'split_squat', hard: 'walking_lunge' });
  E('walking_lunge', 'Walking Lunge', { m: 'quads', sec: 'Glutes, hamstrings, balance', pat: 'legs', lvl: 1, stress: ['knee'],
    start: 'Stand tall with feet together and plenty of room in front of you.',
    steps: ['Step forward into a lunge and lower both knees to about 90 degrees.', 'Push through the front foot and step the back leg through.', 'Keep walking forward, alternating legs.'],
    tech: 'Take big enough steps and keep your hips level. Count each step as one rep.', easy: 'forward_lunge', hard: null });
  E('lateral_lunge', 'Lateral Lunge', { m: 'quads', sec: 'Glutes, inner thighs', pat: 'legs', lvl: 2, stress: ['knee'],
    start: 'Stand tall with feet together.',
    steps: ['Step wide to one side and sit back into that hip.', 'Keep the other leg straight and both feet flat.', 'Push off the bent leg to return, then switch sides.'],
    tech: 'Hinge your hips back as you lower, chest tall, knee over the toes.', easy: 'sumo_squat', hard: 'cossack_squat' });
  E('curtsy_lunge', 'Curtsy Lunge', { m: 'glutes', sec: 'Quads, inner thighs', pat: 'legs', lvl: 2, stress: ['knee'],
    start: 'Stand tall with feet hip-width apart.',
    steps: ['Step one leg behind and across the other, like a curtsy.', 'Lower until your front thigh is about parallel.', 'Push through the front foot to return.'],
    tech: 'Keep your chest facing forward and your hips square. Go slowly for balance.', easy: 'reverse_lunge', hard: null });
  E('cossack_squat', 'Cossack Squat', { m: 'quads', sec: 'Glutes, inner thighs, mobility', pat: 'legs', lvl: 2, stress: ['knee'],
    start: 'Stand with feet very wide, toes turned out slightly.',
    steps: ['Shift your weight to one side and squat deep onto that leg.', 'Keep the other leg straight with toes up.', 'Push back to the middle and switch sides.'],
    tech: 'Go as deep as is comfortable. Mobility improves with practice.', easy: 'lateral_lunge', hard: 'pistol_squat' });
  E('pistol_squat', 'Assisted Pistol Squat', { m: 'quads', sec: 'Glutes, balance, core', pat: 'legs', lvl: 3, stress: ['knee'],
    start: 'Stand on one leg next to a wall or doorframe you can hold lightly, other leg out in front.',
    steps: ['Sit down on the standing leg as low as you can.', 'Keep the heel flat and the free leg off the floor.', 'Stand up, using the hold only as much as you must.'],
    tech: 'A long-term goal. Use as little help as you can and control the descent.', easy: 'pause_squat', hard: null });
  E('good_morning_bw', 'Bodyweight Good Morning', { m: 'hamstrings', sec: 'Glutes, lower back', pat: 'legs', lvl: 1, type: 'iso', stress: ['back'],
    start: 'Stand with feet hip-width apart, hands behind your head or crossed on your chest.',
    steps: ['Soften your knees and push your hips straight back.', 'Lean your chest forward with a flat back until you feel a hamstring stretch.', 'Squeeze your glutes to stand tall again.'],
    tech: 'It is a hip hinge. Keep your back flat and your neck in line with your spine.', easy: 'glute_bridge', hard: 'single_leg_rdl' });
  E('single_leg_rdl', 'Single-Leg Romanian Deadlift', { m: 'hamstrings', sec: 'Glutes, balance, core', pat: 'legs', lvl: 2, stress: ['back'],
    start: 'Stand on one leg with a soft knee, arms hanging in front of you.',
    steps: ['Hinge at the hip and send the free leg straight back behind you.', 'Lower your chest until your body is nearly parallel to the floor.', 'Squeeze your glute to return to standing.'],
    tech: 'Keep your hips square and your back flat. Touch a wall or chair lightly if you wobble.', easy: 'good_morning_bw', hard: null });
  E('slider_hamstring_curl', 'Slider Hamstring Curl', { m: 'hamstrings', sec: 'Glutes, calves', pat: 'legs', lvl: 2, type: 'iso',
    start: 'Lie on your back with your heels on a towel on a smooth floor, knees bent, hips lifted.',
    steps: ['Slide your heels away from you until your legs are almost straight.', 'Keep your hips high the whole time.', 'Drag your heels back toward you using your hamstrings.'],
    tech: 'Slow and controlled. If your hips drop, shorten the slide.', easy: 'glute_bridge', hard: null });
  E('hamstring_walkout', 'Hamstring Walkout', { m: 'hamstrings', sec: 'Glutes, core', pat: 'legs', lvl: 2, type: 'iso',
    start: 'Lie on your back, knees bent, feet flat, hips lifted in a bridge.',
    steps: ['Walk your feet out a step at a time until your legs are nearly straight.', 'Walk them back in a step at a time.', 'Keep your hips high throughout.'],
    tech: 'A gentler way to feel your hamstrings working. Do not let the hips sag.', easy: 'glute_bridge', hard: 'slider_hamstring_curl' });
  E('single_leg_bridge', 'Single-Leg Glute Bridge', { m: 'glutes', sec: 'Hamstrings, core', pat: 'legs', lvl: 2,
    start: 'Lie on your back, one foot flat on the floor, the other leg straight up or bent in the air.',
    steps: ['Drive through your heel to lift your hips.', 'Squeeze your glute at the top with your hips level.', 'Lower slowly and repeat before switching.'],
    tech: 'Keep your hips level, not tilting to one side.', easy: 'glute_bridge', hard: null });
  E('bridge_march', 'Glute Bridge March', { m: 'glutes', sec: 'Core, hamstrings', pat: 'legs', lvl: 2,
    start: 'Lie on your back in a glute bridge with your hips lifted.',
    steps: ['Lift one foot off the floor, bringing the knee toward your chest.', 'Return it and lift the other.', 'Keep your hips high and level the whole time.'],
    tech: 'Slow marching. If your hips drop or twist, slow down.', easy: 'glute_bridge', hard: 'single_leg_bridge' });
  E('frog_pump', 'Frog Pump', { m: 'glutes', sec: 'Inner thighs', pat: 'legs', lvl: 1, type: 'iso',
    start: 'Lie on your back with soles of your feet together and knees dropped out to the sides.',
    steps: ['Drive your hips up by pushing through the outsides of your feet.', 'Squeeze your glutes hard at the top.', 'Lower and repeat for quick, pumping reps.'],
    tech: 'Higher reps work well here. Keep your lower back relaxed.', easy: null, hard: 'glute_bridge' });
  E('donkey_kick', 'Donkey Kick', { m: 'glutes', sec: 'Hamstrings, core', pat: 'legs', lvl: 1, type: 'iso', stress: ['wrist'],
    start: 'On hands and knees, hands under shoulders, knees under hips.',
    steps: ['Keeping the knee bent at 90 degrees, lift one foot toward the ceiling.', 'Squeeze your glute at the top.', 'Lower with control and repeat before switching.'],
    tech: 'Move only from the hip. Do not arch your lower back to get the leg higher.', easy: null, hard: 'single_leg_bridge' });
  E('fire_hydrant', 'Fire Hydrant', { m: 'glutes', sec: 'Hip stabilisers', pat: 'legs', lvl: 1, type: 'iso', stress: ['wrist'],
    start: 'On hands and knees, hands under shoulders, knees under hips.',
    steps: ['Keeping the knee bent, lift one knee out to the side.', 'Keep your hips square, do not rotate.', 'Lower slowly and repeat before switching.'],
    tech: 'Small, clean reps. Imagine a glass of water on your lower back.', easy: null, hard: 'donkey_kick' });
  E('single_leg_calf_raise', 'Single-Leg Calf Raise', { m: 'calves', sec: 'Balance', pat: 'legs', lvl: 2, type: 'iso',
    start: 'Stand on one foot near a wall for balance, heel off the floor if on a step.',
    steps: ['Rise as high as you can onto your toes.', 'Pause for a second at the top.', 'Lower slowly all the way.'],
    tech: 'A full stretch at the bottom and a full squeeze at the top.', easy: 'calf_raise', hard: null });
  E('burpee', 'Burpee', { m: 'quads', sec: 'Chest, shoulders, core, heart rate', pat: 'legs', lvl: 2, cardio: true, stress: ['wrist', 'knee'],
    start: 'Stand tall with feet shoulder-width apart.',
    steps: ['Squat down and place your hands on the floor.', 'Jump or step your feet back into a plank.', 'Do a push-up if you like, then jump your feet back in.', 'Explode up into a jump with your arms overhead.'],
    tech: 'Find a steady rhythm you can keep. Quality first, speed second.', easy: 'mountain_climber', hard: null });
  E('jumping_jack', 'Jumping Jacks', { m: 'calves', sec: 'Shoulders, heart rate', pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: 'Stand with feet together and arms by your sides.',
    steps: ['Jump your feet apart as you swing your arms overhead.', 'Jump back to the start.', 'Keep a steady rhythm and land softly.'],
    tech: 'Stay light on the balls of your feet. For a gentler version, step out instead of jumping.', easy: null, hard: 'burpee' });
  E('high_knees', 'High Knees', { m: 'quads', sec: 'Core, calves, heart rate', pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true, stress: ['knee'],
    start: 'Stand tall with feet hip-width apart.',
    steps: ['Run in place, driving your knees up toward hip height.', 'Pump your arms in time with your legs.', 'Land softly on the balls of your feet.'],
    tech: 'Stay tall and quick. March instead of run if you need a lower impact.', easy: null, hard: null });
  E('skater_hop', 'Skater Hops', { m: 'glutes', sec: 'Quads, calves, balance', pat: 'legs', lvl: 2, type: 'iso', timed: true, cardio: true, stress: ['knee'],
    start: 'Stand on one leg with a slight bend in the knee.',
    steps: ['Leap sideways to the other leg, landing softly on one foot.', 'Swing the free leg behind you and your arms across for balance.', 'Leap back and keep alternating.'],
    tech: 'Stick each landing for a moment before the next hop. Smaller hops are fine.', easy: 'lateral_lunge', hard: null });

  /* ---------- MORE BODYWEIGHT: CORE ---------- */
  E('crunch', 'Crunch', { m: 'core', sec: 'Upper abs', pat: 'core', lvl: 1, type: 'iso',
    start: 'Lie on your back, knees bent, feet flat, hands lightly behind your head.',
    steps: ['Curl your ribs toward your hips, lifting your shoulder blades off the floor.', 'Pause at the top.', 'Lower slowly.'],
    tech: 'A small, controlled curl. Do not pull on your neck.', easy: 'dead_bug', hard: 'situp' });
  E('situp', 'Sit-Up', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 1,
    start: 'Lie on your back, knees bent, feet flat (anchor them under something if you like), arms crossed on your chest.',
    steps: ['Curl up until your chest reaches your thighs.', 'Pause briefly.', 'Lower with control, one vertebra at a time.'],
    tech: 'Move with your abs, not by throwing yourself up with your arms.', easy: 'crunch', hard: 'v_up' });
  E('reverse_crunch', 'Reverse Crunch', { m: 'core', sec: 'Lower abs', pat: 'core', lvl: 1, type: 'iso',
    start: 'Lie on your back with hips and knees bent to 90 degrees, hands flat by your sides.',
    steps: ['Curl your pelvis off the floor, bringing your knees toward your chest.', 'Pause for a second.', 'Lower slowly without letting your back arch.'],
    tech: 'Use your abs, not momentum. Small and slow beats big and swingy.', easy: 'dead_bug', hard: 'leg_raise' });
  E('leg_raise', 'Lying Leg Raise', { m: 'core', sec: 'Hip flexors, lower abs', pat: 'core', lvl: 2, type: 'iso',
    start: 'Lie on your back, legs straight, hands under your hips or flat by your sides.',
    steps: ['Keeping your lower back pressed down, raise your legs to vertical.', 'Lower them slowly, stopping before your back arches.', 'Repeat.'],
    tech: 'If your lower back lifts, bend your knees or shorten the range.', easy: 'reverse_crunch', hard: 'v_up' });
  E('flutter_kick', 'Flutter Kick', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 1, type: 'iso', timed: true,
    start: 'Lie on your back with legs straight, hands under your hips, feet a few centimetres off the floor.',
    steps: ['Kick your legs up and down in small, quick movements.', 'Keep your lower back pressed into the floor.', 'Breathe steadily.'],
    tech: 'Lower your legs only as far as you can keep your back flat.', easy: 'dead_bug', hard: 'hollow_hold' });
  E('hollow_hold', 'Hollow Body Hold', { m: 'core', sec: 'Hip flexors, full-body tension', pat: 'core', lvl: 2, type: 'iso', timed: true,
    start: 'Lie on your back with arms stretched overhead and legs straight.',
    steps: ['Press your lower back into the floor.', 'Lift your shoulders, arms and legs a few centimetres off the floor.', 'Hold a shallow banana shape for the target time.'],
    tech: 'Bend your knees or lift your legs higher to make it easier.', easy: 'dead_bug', hard: null });
  E('v_up', 'V-Up', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 3,
    start: 'Lie on your back with arms overhead and legs straight.',
    steps: ['Lift your legs and torso at the same time, reaching your hands toward your toes.', 'Make a V shape at the top.', 'Lower with control and repeat.'],
    tech: 'Do it with control. If it is too hard, bend your knees (tuck-ups).', easy: 'leg_raise', hard: null });
  E('russian_twist', 'Russian Twist', { m: 'core', sec: 'Obliques', pat: 'core', lvl: 1, type: 'iso',
    start: 'Sit with knees bent, lean back slightly, feet on the floor (lift them for more challenge).',
    steps: ['Keep your chest tall and rotate your torso to one side.', 'Rotate to the other side.', 'Move your whole ribcage, not just your arms.'],
    tech: 'Keep your back straight, not rounded.', easy: 'bicycle_crunch', hard: null });
  E('heel_tap', 'Heel Taps', { m: 'core', sec: 'Obliques', pat: 'core', lvl: 1, type: 'iso',
    start: 'Lie on your back, knees bent, feet flat, shoulders lifted slightly off the floor.',
    steps: ['Reach one hand down toward that heel.', 'Then reach the other hand to the other heel.', 'Keep your shoulders off the floor throughout.'],
    tech: 'Small side bends. A good beginner move for the side abs.', easy: 'crunch', hard: 'bicycle_crunch' });
  E('bird_dog', 'Bird Dog', { m: 'core', sec: 'Lower back, glutes, shoulders', pat: 'core', lvl: 1, type: 'iso', stress: ['wrist'],
    start: 'On hands and knees, hands under shoulders, knees under hips, back flat.',
    steps: ['Reach one arm forward and the opposite leg back at the same time.', 'Hold for a second without letting your hips twist.', 'Return and switch sides.'],
    tech: 'Move slowly. Imagine a glass of water balanced on your lower back.', easy: 'dead_bug', hard: 'plank_shoulder_tap' });
  E('plank_shoulder_tap', 'Plank Shoulder Taps', { m: 'core', sec: 'Shoulders, anti-rotation', pat: 'core', lvl: 2, type: 'iso', stress: ['wrist'],
    start: 'High plank position with feet a little wider than hip-width.',
    steps: ['Lift one hand and tap the opposite shoulder.', 'Put it back and tap with the other hand.', 'Keep your hips as still as possible.'],
    tech: 'The goal is not to rock. Wider feet make it easier.', easy: 'plank', hard: null });
  E('bear_crawl', 'Bear Crawl', { m: 'core', sec: 'Shoulders, quads, coordination', pat: 'core', lvl: 2, type: 'iso', timed: true, cardio: true, stress: ['wrist'],
    start: 'On hands and knees, then lift your knees a hand-width off the floor, back flat.',
    steps: ['Move your opposite hand and foot forward together.', 'Keep your knees hovering and hips low.', 'Crawl forward, then backward, with small steps.'],
    tech: 'Slow and controlled beats fast and sloppy.', easy: 'bird_dog', hard: null });


  /* ---------- EVEN MORE BODYWEIGHT ---------- */
  E('wall_pushup', 'Wall Push-Up', { m: 'chest', sec: 'Triceps, front shoulders', pat: 'push', lvl: 1, stress: ['wrist'],
    start: 'Stand an arm\'s length from a wall, hands on it at chest height, a little wider than your shoulders.',
    steps: ['Keep your body in one straight line.', 'Bend your elbows and bring your chest toward the wall.', 'Push back to straight arms.'],
    tech: 'The easiest push-up. Step your feet further back to make it harder.', easy: null, hard: 'incline_pushup' });
  E('scap_pushup', 'Scapular Push-Up', { m: 'shoulders', sec: 'Upper back, serratus', pat: 'push', lvl: 1, type: 'iso', stress: ['wrist'],
    start: 'Start in a high plank with straight arms.',
    steps: ['Keeping your arms straight, let your chest sink between your shoulder blades.', 'Push the floor away to spread your shoulder blades apart.', 'Repeat with small, smooth movements.'],
    tech: 'The movement is only in the shoulder blades. Do not bend your elbows.', easy: null, hard: 'pushup' });
  E('negative_pushup', 'Slow Negative Push-Up', { m: 'chest', sec: 'Triceps, shoulders', pat: 'push', lvl: 1, stress: ['wrist'],
    start: 'High plank, body in a straight line.',
    steps: ['Lower yourself as slowly as you can, 3 to 5 seconds.', 'Lie on the floor or drop to your knees at the bottom.', 'Reset to the top and repeat.'],
    tech: 'A great way to build strength toward your first full push-ups.', easy: null, hard: 'pushup' });
  E('plank_up_down', 'Plank Up-Down', { m: 'triceps', sec: 'Shoulders, core, chest', pat: 'push', lvl: 2, stress: ['wrist'],
    start: 'High plank with hands under shoulders.',
    steps: ['Lower one forearm to the floor, then the other, into a forearm plank.', 'Press up one hand at a time back to the high plank.', 'Switch which arm leads each rep.'],
    tech: 'Keep your hips as still as you can. Wider feet make it easier.', easy: 'plank', hard: 'pushup' });
  E('prone_t_raise', 'Prone T Raise', { m: 'back', sec: 'Rear shoulders', pat: 'pull', lvl: 1, type: 'iso',
    start: 'Lie face down with arms out to the sides in a T, thumbs pointing up.',
    steps: ['Lift your arms off the floor, squeezing your shoulder blades together.', 'Hold for a second.', 'Lower slowly.'],
    tech: 'Small, controlled lifts. Keep your neck long.', easy: 'superman', hard: 'prone_y_raise' });
  E('prone_w_raise', 'Prone W Raise', { m: 'back', sec: 'Rear shoulders, lower traps', pat: 'pull', lvl: 1, type: 'iso',
    start: 'Lie face down with elbows bent and hands by your head, like a W.',
    steps: ['Squeeze your shoulder blades together and lift your elbows and chest slightly.', 'Hold for a second.', 'Lower slowly.'],
    tech: 'Think about pulling your elbows to your back pockets.', easy: 'superman', hard: 'prone_y_raise' });
  E('cobra_hold', 'Cobra Hold', { m: 'back', sec: 'Glutes, lower back', pat: 'pull', lvl: 1, type: 'iso', timed: true, stress: ['back'],
    start: 'Lie face down with hands under your shoulders and legs straight.',
    steps: ['Lift your chest off the floor using your back muscles, not by pushing hard with your hands.', 'Keep your neck long, looking at the floor.', 'Hold for the target time.'],
    tech: 'Hands barely help. If your lower back pinches, lift less high.', easy: 'superman', hard: null });
  E('wall_angel', 'Wall Angel', { m: 'shoulders', sec: 'Upper back', pat: 'pull', lvl: 1, type: 'iso',
    start: 'Stand with your back, head and hips against a wall, elbows bent at 90 degrees against the wall.',
    steps: ['Slide your arms up the wall into a Y shape.', 'Keep your lower back and wrists touching the wall.', 'Slide back down.'],
    tech: 'Go only as high as you can with everything still touching the wall.', easy: null, hard: 'prone_y_raise' });
  E('reverse_plank', 'Reverse Plank', { m: 'glutes', sec: 'Hamstrings, back, shoulders', pat: 'pull', lvl: 2, type: 'iso', timed: true, stress: ['wrist','shoulder'],
    start: 'Sit with legs straight, hands behind your hips, fingers pointing toward your feet.',
    steps: ['Press through your hands and heels to lift your hips.', 'Make a straight line from your shoulders to your heels.', 'Hold for the target time.'],
    tech: 'Keep your hips high and your chin slightly tucked.', easy: 'glute_bridge', hard: null });
  E('squat_hold', 'Squat Hold', { m: 'quads', sec: 'Glutes, core', pat: 'legs', lvl: 1, type: 'iso', timed: true, stress: ['knee'],
    start: 'Stand with feet shoulder-width apart.',
    steps: ['Squat down until your thighs are parallel to the floor.', 'Keep your chest tall and weight over your whole foot.', 'Hold for the target time.'],
    tech: 'Put your hands together in front of your chest for balance.', easy: 'wall_sit', hard: 'pause_squat' });
  E('jumping_lunge', 'Jumping Lunge', { m: 'quads', sec: 'Glutes, calves, heart rate', pat: 'legs', lvl: 3, cardio: true, stress: ['knee'],
    start: 'Start in a lunge with your front knee at about 90 degrees.',
    steps: ['Jump straight up and switch legs in the air.', 'Land softly in a lunge on the other side.', 'Go straight into the next jump.'],
    tech: 'Land quietly. Swap for regular lunges if your knees complain.', easy: 'forward_lunge', hard: null });
  E('broad_jump', 'Broad Jump', { m: 'quads', sec: 'Glutes, calves', pat: 'legs', lvl: 2, stress: ['knee'],
    start: 'Stand with feet shoulder-width apart and plenty of room in front of you.',
    steps: ['Swing your arms back and squat down.', 'Jump forward as far as you can, swinging your arms.', 'Land softly in a squat, then walk back to the start.'],
    tech: 'Stick each landing. Quality over distance.', easy: 'jump_squat', hard: null });
  E('tuck_jump', 'Tuck Jump', { m: 'quads', sec: 'Core, calves, heart rate', pat: 'legs', lvl: 3, cardio: true, stress: ['knee'],
    start: 'Stand with feet hip-width apart.',
    steps: ['Jump straight up and pull your knees toward your chest.', 'Land softly with bent knees.', 'Reset and jump again.'],
    tech: 'Only keep going while your landings are quiet.', easy: 'jump_squat', hard: null });
  E('shrimp_squat', 'Shrimp Squat', { m: 'quads', sec: 'Glutes, balance', pat: 'legs', lvl: 3, stress: ['knee'],
    start: 'Stand on one leg, holding the other foot behind you.',
    steps: ['Lower your back knee toward the floor, leaning forward a little.', 'Touch it lightly or hover just above.', 'Drive through the standing foot to rise.'],
    tech: 'A tough one-leg move. Hold a wall for balance while you learn it.', easy: 'split_squat', hard: 'pistol_squat' });
  E('clamshell', 'Clamshell', { m: 'glutes', sec: 'Hip stabilisers', pat: 'legs', lvl: 1, type: 'iso',
    start: 'Lie on your side with hips and knees bent, feet together, head on your arm.',
    steps: ['Keeping your feet touching, lift the top knee.', 'Do not roll your hips backward.', 'Lower slowly.'],
    tech: 'Tiny range, strong squeeze. Stack your hips straight on top of each other.', easy: null, hard: 'fire_hydrant' });
  E('side_lying_leg_raise', 'Side-Lying Leg Raise', { m: 'glutes', sec: 'Outer hip', pat: 'legs', lvl: 1, type: 'iso',
    start: 'Lie on your side, legs straight, top leg in line with your body.',
    steps: ['Lift your top leg up about 45 degrees, toes pointing forward.', 'Pause at the top.', 'Lower slowly.'],
    tech: 'Do not let your hips roll back. Keep the movement small.', easy: null, hard: 'clamshell' });
  E('standing_kickback', 'Standing Glute Kickback', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', lvl: 1, type: 'iso',
    start: 'Stand tall holding a wall or chair for balance.',
    steps: ['Keep your leg straight and push it back behind you.', 'Squeeze your glute at the top.', 'Return slowly without leaning forward.'],
    tech: 'Move from the hip, not the lower back.', easy: null, hard: 'donkey_kick' });
  E('squat_calf_raise', 'Squat to Calf Raise', { m: 'calves', sec: 'Quads, glutes', pat: 'legs', lvl: 1, type: 'iso',
    start: 'Stand with feet shoulder-width apart.',
    steps: ['Squat down until your thighs are parallel.', 'Stand up and rise onto your toes at the top.', 'Lower your heels and repeat.'],
    tech: 'Pause for a second on your toes.', easy: null, hard: 'single_leg_calf_raise' });
  E('reverse_lunge_knee_drive', 'Reverse Lunge with Knee Drive', { m: 'quads', sec: 'Glutes, core, balance', pat: 'legs', lvl: 2, stress: ['knee'],
    start: 'Stand tall with feet together.',
    steps: ['Step back into a lunge.', 'Push off the front foot and drive the back knee up to hip height.', 'Balance for a moment, then lunge again on the same leg.'],
    tech: 'Keep your chest tall and your hips level.', easy: 'reverse_lunge', hard: null });
  E('side_plank_hip_dip', 'Side Plank Hip Dip', { m: 'core', sec: 'Obliques, shoulders', pat: 'core', lvl: 2, type: 'iso', stress: ['wrist','shoulder'],
    start: 'Side plank on your forearm, feet stacked, body in one line.',
    steps: ['Lower your hip toward the floor.', 'Lift it back up as high as you can.', 'Do all reps on one side, then switch.'],
    tech: 'Keep your hips stacked, not rolling forward.', easy: 'side_plank', hard: null });
  E('plank_jack', 'Plank Jacks', { m: 'core', sec: 'Shoulders, calves, heart rate', pat: 'core', lvl: 2, type: 'iso', timed: true, cardio: true, stress: ['wrist'],
    start: 'High plank, feet together.',
    steps: ['Jump your feet wide apart.', 'Jump them back together.', 'Keep your hips level and your core tight.'],
    tech: 'Step your feet out one at a time for a gentler version.', easy: 'plank', hard: null });
  E('scissor_kick', 'Scissor Kick', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 1, type: 'iso', timed: true,
    start: 'Lie on your back with legs straight and hands under your hips.',
    steps: ['Lift both feet a little off the floor.', 'Cross your legs over each other in a scissor motion.', 'Keep your lower back pressed down.'],
    tech: 'Raise your legs higher to protect your lower back.', easy: 'flutter_kick', hard: 'hollow_hold' });
  E('toe_touch', 'Lying Toe Touch', { m: 'core', sec: 'Upper abs', pat: 'core', lvl: 1,
    start: 'Lie on your back with legs straight up and arms reaching toward your feet.',
    steps: ['Lift your shoulder blades off the floor and reach toward your toes.', 'Pause at the top.', 'Lower slowly.'],
    tech: 'Exhale as you reach. Do not pull on your neck.', easy: 'crunch', hard: 'v_up' });
  E('windshield_wiper', 'Windshield Wipers', { m: 'core', sec: 'Obliques', pat: 'core', lvl: 3, type: 'iso', stress: ['back'],
    start: 'Lie on your back with arms out wide and legs straight up.',
    steps: ['Lower both legs to one side, stopping before they touch the floor.', 'Bring them back to the middle.', 'Lower to the other side.'],
    tech: 'Bend your knees to make it easier. Keep your shoulders pinned down.', easy: 'russian_twist', hard: null });
  E('boat_hold', 'Boat Hold', { m: 'core', sec: 'Hip flexors, lower back', pat: 'core', lvl: 2, type: 'iso', timed: true,
    start: 'Sit with knees bent and feet on the floor, leaning back slightly.',
    steps: ['Lift your feet off the floor so your shins are parallel to it.', 'Keep your chest tall and arms reaching forward.', 'Hold for the target time.'],
    tech: 'Straighten your legs to make it harder.', easy: 'dead_bug', hard: 'hollow_hold' });
  E('hollow_rock', 'Hollow Rock', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 3, type: 'iso',
    start: 'Lie in a hollow body hold with arms overhead and legs straight.',
    steps: ['Rock gently back and forth like a rocking chair.', 'Keep the same hollow shape the whole time.', 'Move from your core, not by swinging.'],
    tech: 'Bend your knees if you cannot hold the shape.', easy: 'hollow_hold', hard: null });
  E('butt_kicks', 'Butt Kicks', { m: 'hamstrings', sec: 'Calves, heart rate', pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: 'Stand tall with feet hip-width apart.',
    steps: ['Jog in place, kicking your heels toward your glutes.', 'Pump your arms.', 'Stay light on the balls of your feet.'],
    tech: 'Keep your knees pointing down, not forward.', easy: null, hard: 'high_knees' });
  E('star_jump', 'Star Jump', { m: 'quads', sec: 'Shoulders, calves, heart rate', pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true, stress: ['knee'],
    start: 'Stand with feet together and hands by your sides.',
    steps: ['Squat slightly and jump up, spreading your arms and legs wide like a star.', 'Land softly with feet together.', 'Repeat in a steady rhythm.'],
    tech: 'Land softly. Use jumping jacks instead if you want a lower impact.', easy: 'jumping_jack', hard: 'burpee' });
  E('squat_thrust', 'Squat Thrust', { m: 'quads', sec: 'Chest, core, heart rate', pat: 'legs', lvl: 2, cardio: true, stress: ['wrist'],
    start: 'Stand with feet shoulder-width apart.',
    steps: ['Squat and put your hands on the floor.', 'Jump your feet back into a plank, then jump them in again.', 'Stand up and repeat.'],
    tech: 'Like a burpee without the push-up and jump. Keep a steady rhythm.', easy: 'mountain_climber', hard: 'burpee' });


  /* ---------- BODYWEIGHT: BATCH 3 ---------- */
  E('staggered_pushup', 'Staggered-Hand Push-Up', { m: 'chest', sec: 'Triceps, core', pat: 'push', lvl: 2, stress: ['wrist'],
    start: 'High plank with one hand a palm-length ahead of the other.',
    steps: ['Lower your chest between your hands.', 'Press back up.', 'Switch which hand is forward every set.'],
    tech: 'Builds uneven loading toward one-arm push-ups. Keep hips square.', easy: 'pushup', hard: 'archer_pushup' });
  E('hand_release_pushup', 'Hand-Release Push-Up', { m: 'chest', sec: 'Triceps, upper back', pat: 'push', lvl: 2, stress: ['wrist'],
    start: 'High plank, body straight.',
    steps: ['Lower your whole body to the floor.', 'Lift your hands off the floor for a moment.', 'Place them back and press up.'],
    tech: 'Every rep starts from a dead stop, so no bouncing. Great for strict form.', easy: 'pushup', hard: null });
  E('tempo_pushup', 'Tempo Push-Up', { m: 'chest', sec: 'Triceps, shoulders', pat: 'push', lvl: 2, stress: ['wrist'],
    start: 'High plank, body straight.',
    steps: ['Lower for 3 seconds.', 'Pause for 1 second just above the floor.', 'Press up for 1 second.'],
    tech: 'Slow reps make easy push-ups hard without any extra weight.', easy: 'pushup', hard: null });
  E('pushup_hold_bottom', 'Bottom Push-Up Hold', { m: 'chest', sec: 'Triceps, core', pat: 'push', lvl: 2, type: 'iso', timed: true, stress: ['wrist'],
    start: 'High plank, body straight.',
    steps: ['Lower to the halfway point with elbows at 90 degrees.', 'Hold there, body tight.', 'Press up when time is up.'],
    tech: 'Brace your abs and glutes. Hold higher if you cannot keep your form.', easy: 'negative_pushup', hard: null });
  E('t_pushup', 'T Push-Up', { m: 'chest', sec: 'Obliques, shoulders', pat: 'push', lvl: 2, stress: ['wrist','shoulder'],
    start: 'High plank, body straight.',
    steps: ['Do a push-up.', 'As you press up, rotate and reach one arm to the ceiling.', 'Return and repeat on the other side.'],
    tech: 'Keep your feet planted and rotate through your whole trunk.', easy: 'pushup', hard: null });
  E('dive_bomber_pushup', 'Dive-Bomber Push-Up', { m: 'chest', sec: 'Shoulders, triceps, back', pat: 'push', lvl: 3, stress: ['wrist','shoulder','back'],
    start: 'Start in a pike with hips high.',
    steps: ['Dive your chest down and forward between your hands.', 'Scoop up into a low upward dog.', 'Push your hips back up to the pike.'],
    tech: 'Similar to the Hindu push-up with a bigger scoop. Smooth and flowing.', easy: 'hindu_pushup', hard: null });
  E('wall_walk', 'Wall Walk', { m: 'shoulders', sec: 'Core, triceps, upper back', pat: 'push', lvl: 3, stress: ['wrist','shoulder'],
    start: 'Lie face down with your feet against a wall.',
    steps: ['Walk your feet up the wall while walking your hands closer.', 'Go as high as you feel in control.', 'Walk back down slowly.'],
    tech: 'A strong step toward handstands. Stop before your form breaks.', easy: 'pike_pushup', hard: null });
  E('pike_hold', 'Pike Hold', { m: 'shoulders', sec: 'Triceps, hamstrings', pat: 'push', lvl: 2, type: 'iso', timed: true, stress: ['wrist'],
    start: 'Hands and feet on the floor, hips high in an upside-down V.',
    steps: ['Press the floor away and keep your arms straight.', 'Keep your head between your arms.', 'Hold for the target time.'],
    tech: 'Shoulder-strength builder. Bend your knees if your hamstrings are tight.', easy: 'inchworm', hard: 'pike_pushup' });
  E('pike_shoulder_tap', 'Pike Shoulder Tap', { m: 'shoulders', sec: 'Core, triceps', pat: 'push', lvl: 2, type: 'iso', stress: ['wrist'],
    start: 'Start in a pike with hips high.',
    steps: ['Lift one hand and tap the opposite shoulder.', 'Put it down and tap with the other hand.', 'Keep your hips high and still.'],
    tech: 'The less you rock, the harder it is.', easy: 'pike_hold', hard: null });
  E('crab_walk', 'Crab Walk', { m: 'triceps', sec: 'Glutes, shoulders, core', pat: 'push', lvl: 1, type: 'iso', timed: true, stress: ['wrist','shoulder'],
    start: 'Sit with hands behind you and hips lifted off the floor.',
    steps: ['Walk forward by moving opposite hand and foot together.', 'Keep your hips high.', 'Walk backward when you run out of room.'],
    tech: 'Fun and tiring. Keep your chest open.', easy: 'floor_dip', hard: null });
  E('wall_triceps_extension', 'Wall Triceps Extension', { m: 'triceps', sec: 'Shoulders', pat: 'push', lvl: 1, type: 'iso', stress: ['elbow'],
    start: 'Stand facing a wall, hands on it at forehead height, close together, walking your feet back a step or two.',
    steps: ['Bend your elbows to bring your forehead toward your hands.', 'Keep your elbows pointing forward.', 'Press back until your arms are straight.'],
    tech: 'Walk your feet further back to make it harder.', easy: 'wall_pushup', hard: 'floor_dip' });
  E('prone_lat_pulldown', 'Prone Lat Pulldown', { m: 'back', sec: 'Rear shoulders', pat: 'pull', lvl: 1, type: 'iso',
    start: 'Lie face down with arms stretched overhead.',
    steps: ['Lift your chest slightly.', 'Pull your elbows down toward your ribs as if doing a pull-up.', 'Reach forward again with control.'],
    tech: 'Imagine pulling the floor toward you. Keep your neck long.', easy: 'superman', hard: 'prone_y_raise' });
  E('floor_back_extension', 'Floor Back Extension', { m: 'back', sec: 'Glutes', pat: 'pull', lvl: 1, type: 'iso', stress: ['back'],
    start: 'Lie face down with hands lightly by your head.',
    steps: ['Lift your chest off the floor a few centimetres.', 'Squeeze your back and glutes.', 'Lower slowly.'],
    tech: 'A small lift is enough. Do not crank your neck up.', easy: null, hard: 'superman' });
  E('scapular_squeeze_hold', 'Shoulder Blade Squeeze', { m: 'back', sec: 'Rear shoulders', pat: 'pull', lvl: 1, type: 'iso', timed: true,
    start: 'Stand tall with arms bent at your sides.',
    steps: ['Pull your shoulder blades together and down.', 'Hold the squeeze, breathing normally.', 'Relax and repeat.'],
    tech: 'Great for posture after a day at a desk.', easy: null, hard: 'wall_angel' });
  E('towel_lat_pull', 'Towel Lat Pull', { m: 'back', sec: 'Biceps, core', pat: 'pull', lvl: 1, type: 'iso', timed: true,
    start: 'Hold a towel stretched overhead with both hands, as wide as you can.',
    steps: ['Pull the ends of the towel apart as you bring it down in front of your chest.', 'Keep the tension on the whole time.', 'Return overhead and repeat.'],
    tech: 'Pull outward on the towel the whole way, like a lat pulldown.', easy: 'wall_angel', hard: null });
  E('squat_pulse', 'Squat Pulse', { m: 'quads', sec: 'Glutes', pat: 'legs', lvl: 1, stress: ['knee'],
    start: 'Stand with feet shoulder-width apart.',
    steps: ['Squat to the bottom.', 'Pulse up a quarter of the way and back down.', 'Keep tension without standing up fully.'],
    tech: 'Burns fast. Sit back and stay low.', easy: 'bodyweight_squat', hard: 'pause_squat' });
  E('tempo_squat', 'Tempo Squat', { m: 'quads', sec: 'Glutes, core', pat: 'legs', lvl: 1, stress: ['knee'],
    start: 'Stand with feet shoulder-width apart.',
    steps: ['Lower for 4 seconds.', 'Pause for 1 second at the bottom.', 'Stand up in 1 second.'],
    tech: 'Slow lowering builds control and strength with no equipment.', easy: 'bodyweight_squat', hard: 'pistol_squat' });
  E('deep_squat_hold', 'Deep Squat Hold', { m: 'quads', sec: 'Hips, ankles, glutes', pat: 'legs', lvl: 1, type: 'iso', timed: true, stress: ['knee'],
    start: 'Stand with feet slightly wider than shoulders, toes turned out.',
    steps: ['Sit down as low as you can with heels flat.', 'Keep your chest up and push your knees out.', 'Hold for the target time.'],
    tech: 'A mobility staple. Hold a post for balance if needed.', easy: 'squat_hold', hard: null });
  E('static_lunge_hold', 'Static Lunge Hold', { m: 'quads', sec: 'Glutes, hip flexors', pat: 'legs', lvl: 2, type: 'iso', timed: true, stress: ['knee'],
    start: 'Take a long step forward into a lunge.',
    steps: ['Lower until both knees are at about 90 degrees.', 'Stay low, torso upright.', 'Hold, then switch legs.'],
    tech: 'Keep your weight in your front heel.', easy: 'split_squat', hard: null });
  E('reverse_nordic', 'Reverse Nordic', { m: 'quads', sec: 'Hip flexors', pat: 'legs', lvl: 3, stress: ['knee'],
    start: 'Kneel tall on a mat, hips over knees.',
    steps: ['Lean back slowly, keeping your body straight from knees to head.', 'Go only as far as you can control.', 'Use your thighs to pull yourself back up.'],
    tech: 'Stretches and strengthens the front of the thighs. Start with a small lean.', easy: null, hard: null });
  E('duck_walk', 'Duck Walk', { m: 'quads', sec: 'Glutes, calves', pat: 'legs', lvl: 2, type: 'iso', timed: true, stress: ['knee'],
    start: 'Squat down low with your hands in front of you.',
    steps: ['Take small steps forward while staying low.', 'Keep your chest up.', 'Walk for the target time, then turn around.'],
    tech: 'Hard on the thighs. Stay as low as you can comfortably.', easy: 'squat_hold', hard: null });
  E('frog_jump', 'Frog Jump', { m: 'quads', sec: 'Glutes, calves', pat: 'legs', lvl: 2, cardio: true, stress: ['knee','wrist'],
    start: 'Start in a deep squat with hands between your knees.',
    steps: ['Explode forward and up, swinging your arms.', 'Land softly back in the deep squat.', 'Go straight into the next jump.'],
    tech: 'Land with soft knees every time.', easy: 'jump_squat', hard: null });
  E('side_step_squat', 'Side-Step Squat', { m: 'glutes', sec: 'Quads, hips', pat: 'legs', lvl: 1, type: 'iso', stress: ['knee'],
    start: 'Stand with feet together, then sit into a quarter squat.',
    steps: ['Step sideways, keeping your hips low.', 'Take 5 or 6 steps, then step back the other way.', 'Stay in the quarter squat all the time.'],
    tech: 'Keep your toes pointing forward and your knees out.', easy: 'sumo_squat', hard: null });
  E('lateral_hop', 'Lateral Hop', { m: 'glutes', sec: 'Calves, quads, balance', pat: 'legs', lvl: 2, type: 'iso', timed: true, cardio: true, stress: ['knee'],
    start: 'Stand on one foot with a slight knee bend.',
    steps: ['Hop sideways over an imaginary line.', 'Land softly on the same foot.', 'Hop back and keep going.'],
    tech: 'Small hops are fine. Switch legs halfway through.', easy: 'skater_hop', hard: null });
  E('prone_hip_extension', 'Prone Hip Extension', { m: 'glutes', sec: 'Hamstrings, lower back', pat: 'legs', lvl: 1, type: 'iso', stress: ['back'],
    start: 'Lie face down, legs straight, arms folded under your forehead.',
    steps: ['Squeeze your glute and lift one leg a few centimetres.', 'Hold for a second.', 'Lower and switch legs.'],
    tech: 'Lift with your glute, not your lower back.', easy: null, hard: 'donkey_kick' });
  E('prone_leg_curl', 'Prone Leg Curl', { m: 'hamstrings', sec: 'Glutes', pat: 'legs', lvl: 1, type: 'iso',
    start: 'Lie face down, legs straight.',
    steps: ['Bend one knee and bring your heel toward your glute.', 'Squeeze for a second at the top.', 'Lower with control and switch legs.'],
    tech: 'Gentle hamstring work with no equipment. Add a pause for more burn.', easy: null, hard: 'slider_hamstring_curl' });
  E('bridge_pulse', 'Glute Bridge Pulse', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', lvl: 1, type: 'iso',
    start: 'Lie on your back in a glute bridge with hips lifted.',
    steps: ['Lower your hips a few centimetres.', 'Push back up to the top.', 'Keep small, quick pulses with no resting.'],
    tech: 'Stay up near the top the whole time.', easy: 'glute_bridge', hard: 'single_leg_bridge' });
  E('glute_bridge_hold', 'Glute Bridge Hold', { m: 'glutes', sec: 'Hamstrings, core', pat: 'legs', lvl: 1, type: 'iso', timed: true,
    start: 'Lie on your back, knees bent, feet flat.',
    steps: ['Lift your hips until your body is a straight line from shoulders to knees.', 'Squeeze your glutes hard.', 'Hold for the target time.'],
    tech: 'Do not arch your lower back. Tuck your ribs down.', easy: 'glute_bridge', hard: 'single_leg_bridge' });
  E('standing_leg_swing', 'Standing Leg Swing', { m: 'glutes', sec: 'Hip mobility, hamstrings', pat: 'legs', lvl: 1, type: 'iso',
    start: 'Stand tall holding a wall for balance.',
    steps: ['Swing one leg forward and back in a smooth arc.', 'Keep your torso upright.', 'Do the target reps, then switch legs.'],
    tech: 'A mobility and glute activation move. Gentle, not wild.', easy: null, hard: null });
  E('toe_raise', 'Toe Raise', { m: 'calves', sec: 'Shins (tibialis)', pat: 'legs', lvl: 1, type: 'iso',
    start: 'Stand with your back against a wall, heels a foot from it, feet flat.',
    steps: ['Lift the front of your feet toward your shins.', 'Hold for a second.', 'Lower slowly.'],
    tech: 'Works the muscles at the front of your shins, which help protect against shin splints.', easy: null, hard: null });
  E('pogo_hop', 'Pogo Hops', { m: 'calves', sec: 'Ankles, quads', pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: 'Stand tall with feet together.',
    steps: ['Hop in place using only your ankles, knees almost straight.', 'Stay springy and quick.', 'Keep landing on the balls of your feet.'],
    tech: 'Tiny hops. Think of the ground as hot.', easy: 'calf_raise', hard: null });
  E('jump_rope_air', 'Air Jump Rope', { m: 'calves', sec: 'Shoulders, heart rate', pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: 'Stand with elbows at your sides, hands out as if holding a rope.',
    steps: ['Hop on the balls of your feet.', 'Turn your wrists as if swinging a rope.', 'Keep a steady rhythm.'],
    tech: 'A rope-free way to train your calves and your heart. Stay low to the ground.', easy: null, hard: null });
  E('crab_toe_touch', 'Crab Toe Touch', { m: 'core', sec: 'Shoulders, glutes', pat: 'core', lvl: 2, type: 'iso', stress: ['wrist','shoulder'],
    start: 'Sit with hands behind you and hips lifted, knees bent.',
    steps: ['Lift one foot and reach the opposite hand toward it.', 'Return and switch sides.', 'Keep your hips high.'],
    tech: 'Keep your chest open and your hips up.', easy: 'bird_dog', hard: null });
  E('cross_crunch', 'Cross-Body Crunch', { m: 'core', sec: 'Obliques', pat: 'core', lvl: 1, type: 'iso',
    start: 'Lie on your back, knees bent, hands lightly behind your head.',
    steps: ['Curl up and bring your right elbow toward your left knee.', 'Lower with control.', 'Alternate sides.'],
    tech: 'Rotate your ribcage, not just your elbow.', easy: 'crunch', hard: 'bicycle_crunch' });
  E('oblique_crunch', 'Side Crunch', { m: 'core', sec: 'Obliques', pat: 'core', lvl: 1, type: 'iso',
    start: 'Lie on your side with knees bent, hand behind your head.',
    steps: ['Lift your top elbow toward your top hip.', 'Squeeze your side, then lower.', 'Do all reps, then switch sides.'],
    tech: 'Small and slow. No pulling on your neck.', easy: 'crunch', hard: null });
  E('bear_hold', 'Bear Hold', { m: 'core', sec: 'Shoulders, quads', pat: 'core', lvl: 2, type: 'iso', timed: true, stress: ['wrist'],
    start: 'On hands and knees, knees directly under your hips.',
    steps: ['Lift your knees a hand\'s width off the floor.', 'Keep your back flat and your core braced.', 'Hold for the target time.'],
    tech: 'Breathe steadily. Lower your knees to rest.', easy: 'plank', hard: 'bear_crawl' });
  E('plank_hip_twist', 'Plank Hip Twist', { m: 'core', sec: 'Obliques, shoulders', pat: 'core', lvl: 2, type: 'iso', stress: ['wrist','shoulder'],
    start: 'Forearm plank, body in a straight line.',
    steps: ['Rotate your hips to one side, lowering them toward the floor.', 'Come back to the middle.', 'Rotate to the other side.'],
    tech: 'Move from your obliques and keep your shoulders stable.', easy: 'plank', hard: null });
  E('commando_plank', 'Commando Plank', { m: 'core', sec: 'Triceps, shoulders', pat: 'core', lvl: 2, type: 'iso', stress: ['wrist','shoulder'],
    start: 'Forearm plank, body straight.',
    steps: ['Press up onto one hand, then the other.', 'Lower back to your forearms one at a time.', 'Alternate which arm leads.'],
    tech: 'Similar to the plank up-down, a little more shoulder-heavy.', easy: 'plank_up_down', hard: null });
  E('plank_to_down_dog', 'Plank to Down Dog', { m: 'core', sec: 'Shoulders, hamstrings', pat: 'core', lvl: 1, type: 'iso', stress: ['wrist'],
    start: 'High plank, hands under shoulders.',
    steps: ['Push your hips up and back into an upside-down V.', 'Press your chest toward your thighs.', 'Return to the plank with control.'],
    tech: 'Keep your core braced the whole time.', easy: 'plank', hard: 'pike_hold' });
  E('cross_body_mountain_climber', 'Cross-Body Mountain Climber', { m: 'core', sec: 'Obliques, shoulders', pat: 'core', lvl: 2, type: 'iso', timed: true, cardio: true, stress: ['wrist'],
    start: 'High plank, hands under shoulders.',
    steps: ['Drive one knee toward the opposite elbow.', 'Return it and switch sides.', 'Keep your hips low and a steady rhythm.'],
    tech: 'Rotate your hips slightly with each knee.', easy: 'mountain_climber', hard: null });
  E('l_sit_hold', 'Floor L-Sit Hold', { m: 'core', sec: 'Triceps, hip flexors', pat: 'core', lvl: 3, type: 'iso', timed: true, stress: ['wrist'],
    start: 'Sit with legs straight, hands flat on the floor beside your hips.',
    steps: ['Press down and lift your hips and legs off the floor.', 'Keep your legs straight and toes pointed.', 'Hold for the target time.'],
    tech: 'Start with knees bent. Even a short hold is hard.', easy: 'boat_hold', hard: null });
  E('standing_knee_to_elbow', 'Standing Knee-to-Elbow', { m: 'core', sec: 'Obliques, hip flexors', pat: 'core', lvl: 1, type: 'iso',
    start: 'Stand tall with hands behind your head.',
    steps: ['Lift one knee and bring the opposite elbow down to meet it.', 'Return and switch sides.', 'Keep your chest tall.'],
    tech: 'A good core move that needs no floor.', easy: null, hard: 'standing_bicycle' });
  E('standing_bicycle', 'Standing Bicycle Crunch', { m: 'core', sec: 'Obliques', pat: 'core', lvl: 1, type: 'iso',
    start: 'Stand tall with hands behind your head.',
    steps: ['Twist and bring one elbow toward the opposite knee.', 'Alternate sides at a steady pace.', 'Squeeze your obliques each time.'],
    tech: 'A bigger twist makes it harder.', easy: 'standing_knee_to_elbow', hard: null });
  E('sprawl', 'Sprawl', { m: 'quads', sec: 'Chest, core, heart rate', pat: 'legs', lvl: 2, cardio: true, stress: ['wrist'],
    start: 'Stand with feet shoulder-width apart.',
    steps: ['Squat and put your hands on the floor.', 'Kick your feet back and drop your hips to the floor.', 'Jump your feet in and stand up.'],
    tech: 'Like a burpee with the hips dropped. Keep a steady rhythm.', easy: 'squat_thrust', hard: 'burpee' });
  E('lateral_shuffle', 'Lateral Shuffle', { m: 'glutes', sec: 'Quads, calves, heart rate', pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true, stress: ['knee'],
    start: 'Stand in a quarter squat with feet shoulder-width apart.',
    steps: ['Shuffle quickly to one side for 3 or 4 steps.', 'Shuffle back the other way.', 'Stay low and keep your feet from crossing.'],
    tech: 'Keep your chest up and stay on the balls of your feet.', easy: 'side_step_squat', hard: 'skater_hop' });
  E('seal_jack', 'Seal Jack', { m: 'shoulders', sec: 'Chest, calves, heart rate', pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: 'Stand with feet together and arms straight out in front of you.',
    steps: ['Jump your feet apart as you swing your arms wide.', 'Jump back and clap your hands in front.', 'Keep a steady rhythm.'],
    tech: 'A chest-and-shoulder version of the jumping jack.', easy: 'jumping_jack', hard: null });


  /* ---------- BATCH 4: new muscles, equipment and bar work ---------- */
  E('self_resisted_curl', 'Self-Resisted Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', lvl: 1, type: 'iso',
    start: 'Stand or sit tall. Make a fist with one hand by your hip and cup the other hand over the wrist.',
    steps: ['Curl the lower hand toward your shoulder while the top hand pushes down against it.', 'Hold the squeeze for a second at the top.', 'Lower slowly, still resisting, then switch arms.'],
    tech: 'You make the resistance yourself, so press as hard as you can control.', easy: null, hard: 'chinup' });
  E('self_resisted_hammer_curl', 'Self-Resisted Hammer Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', lvl: 1, type: 'iso',
    start: 'Stand tall with one thumb pointing up, the other hand wrapped over that fist.',
    steps: ['Curl the fist up with the thumb up while the other hand resists.', 'Pause at the top.', 'Lower slowly against the resistance, then switch arms.'],
    tech: 'Keep your elbow tucked at your side.', easy: 'self_resisted_curl', hard: null });
  E('doorframe_curl', 'Doorframe Isometric Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', lvl: 1, type: 'iso', timed: true,
    start: 'Stand beside a doorframe or wall corner and hook the back of one hand under it, elbow at 90 degrees.',
    steps: ['Pull upward as if curling, with the frame holding you back.', 'Build the effort over 2 seconds.', 'Hold, then relax and switch arms.'],
    tech: 'Never jerk. Smooth, hard pressure only.', easy: 'isometric_curl', hard: null });
  E('chinup_hold', 'Chin-Up Hold', { m: 'biceps', sec: 'Back, forearms', pat: 'pull', lvl: 2, type: 'iso', timed: true, needs: ['pullup_bar'],
    start: 'Grab the bar underhand, shoulder-width, and step or jump up so your chin is above it.',
    steps: ['Keep your elbows bent and chest tall.', 'Hold with your chin above the bar.', 'Lower slowly when you cannot hold it.'],
    tech: 'A great way to build toward a first chin-up.', easy: 'dead_hang', hard: 'chinup' });
  E('negative_chinup', 'Negative Chin-Up', { m: 'biceps', sec: 'Back, forearms', pat: 'pull', lvl: 2, needs: ['pullup_bar'],
    start: 'Jump or step up so your chin is above the bar, underhand grip.',
    steps: ['Lower yourself as slowly as you can, 4 to 6 seconds.', 'Stop with arms fully straight.', 'Step back up and repeat.'],
    tech: 'Slow lowering builds the strength for full chin-ups.', easy: 'chinup_hold', hard: 'chinup' });
  E('towel_wring', 'Towel Wring', { m: 'forearms', sec: 'Grip', pat: 'pull', lvl: 1, type: 'iso', timed: true,
    start: 'Hold a towel in both hands in front of you, like holding a steering wheel.',
    steps: ['Twist your hands in opposite directions as if wringing out water.', 'Twist back the other way.', 'Keep squeezing the towel the whole time.'],
    tech: 'Burns the forearms with no equipment.', easy: null, hard: 'dead_hang' });
  E('wrist_push_hold', 'Wrist Push-Up Hold', { m: 'forearms', sec: 'Wrists, shoulders', pat: 'push', lvl: 1, type: 'iso', timed: true, stress: ['wrist'],
    start: 'Kneel on a mat with hands flat, fingers pointing toward your knees.',
    steps: ['Gently lean back so your forearms stretch and work.', 'Stay controlled and breathe.', 'Turn your hands the other way and repeat.'],
    tech: 'Light wrist conditioning. Only lean as far as feels comfortable.', easy: null, hard: null });
  E('fingertip_wall_pushup', 'Fingertip Wall Push-Up', { m: 'forearms', sec: 'Chest, shoulders', pat: 'push', lvl: 2, stress: ['wrist'],
    start: 'Stand an arm\'s length from a wall, hands on it with fingers spread.',
    steps: ['Lower your chest to the wall, staying on your fingertips.', 'Push back to straight arms.', 'Keep your wrists straight.'],
    tech: 'Builds finger and forearm strength. Stay close to the wall at first.', easy: 'wall_pushup', hard: null });
  E('dead_hang', 'Dead Hang', { m: 'forearms', sec: 'Back, shoulders', pat: 'pull', lvl: 1, type: 'iso', timed: true, needs: ['pullup_bar'],
    start: 'Grab the bar with an overhand grip, hands shoulder-width.',
    steps: ['Hang with straight arms and relaxed shoulders.', 'Breathe and squeeze the bar.', 'Hold for the target time.'],
    tech: 'The best grip builder there is. Stop before your hands slip.', easy: null, hard: 'pullup' });
  E('scapular_pullup', 'Scapular Pull-Up', { m: 'back', sec: 'Shoulders, forearms', pat: 'pull', lvl: 1, type: 'iso', needs: ['pullup_bar'],
    start: 'Hang from the bar with straight arms.',
    steps: ['Pull your shoulder blades down and together without bending your elbows.', 'Lift your chest slightly.', 'Relax back to a full hang.'],
    tech: 'The first step toward your first pull-up.', easy: 'dead_hang', hard: 'pullup' });
  E('wide_pullup', 'Wide-Grip Pull-Up', { m: 'back', sec: 'Biceps, shoulders', pat: 'pull', lvl: 3, needs: ['pullup_bar'],
    start: 'Grab the bar overhand well wider than your shoulders.',
    steps: ['Pull your chest toward the bar, elbows going down and out.', 'Pause at the top.', 'Lower to a full hang.'],
    tech: 'Harder than a standard pull-up. Go as high as you can with control.', easy: 'pullup', hard: null });
  E('neutral_pullup', 'Neutral-Grip Pull-Up', { m: 'back', sec: 'Biceps', pat: 'pull', lvl: 2, needs: ['pullup_bar'],
    start: 'Grab parallel handles or the bar with palms facing each other.',
    steps: ['Pull your chest up between your hands.', 'Pause at the top.', 'Lower to a full hang.'],
    tech: 'A shoulder-friendly grip that most people find easiest.', easy: 'chinup', hard: 'pullup' });
  E('archer_pullup', 'Archer Pull-Up', { m: 'back', sec: 'Biceps, core', pat: 'pull', lvl: 3, needs: ['pullup_bar'],
    start: 'Grab the bar with a very wide grip.',
    steps: ['Pull toward one hand while the other arm stays straight.', 'Lower and pull toward the other side.', 'Keep the movement smooth.'],
    tech: 'A step toward the one-arm pull-up.', easy: 'wide_pullup', hard: null });
  E('bar_shrug', 'Bar Hang Shrug', { m: 'traps', sec: 'Back, forearms', pat: 'pull', lvl: 1, type: 'iso', needs: ['pullup_bar'],
    start: 'Hang from the bar with straight arms.',
    steps: ['Shrug your shoulders up toward your ears without bending your elbows.', 'Hold for a second.', 'Lower to a full hang.'],
    tech: 'Small, controlled, straight arms.', easy: 'dead_hang', hard: null });
  E('hanging_leg_raise', 'Hanging Leg Raise', { m: 'core', sec: 'Hip flexors, forearms', pat: 'core', lvl: 3, needs: ['pullup_bar'],
    start: 'Hang from the bar with straight arms.',
    steps: ['Lift your legs straight up in front of you to hip height or higher.', 'Lower slowly without swinging.', 'Repeat.'],
    tech: 'Bend your knees if it is too hard.', easy: 'hanging_knee_raise', hard: null });
  E('hanging_windshield', 'Hanging Oblique Raise', { m: 'core', sec: 'Obliques, forearms', pat: 'core', lvl: 2, needs: ['pullup_bar'],
    start: 'Hang from the bar with straight arms.',
    steps: ['Lift both knees toward one elbow.', 'Lower slowly and lift to the other side.', 'Avoid swinging.'],
    tech: 'Rotate through your obliques, not your arms.', easy: 'hanging_knee_raise', hard: 'hanging_leg_raise' });
  E('inverted_row_bar', 'Inverted Row', { m: 'back', sec: 'Biceps, rear shoulders', pat: 'pull', lvl: 2, needs: ['pullup_bar'],
    start: 'Set a low bar at waist height. Lie underneath and grab it overhand, body straight.',
    steps: ['Pull your chest to the bar.', 'Squeeze your shoulder blades together.', 'Lower slowly to straight arms.'],
    tech: 'Bend your knees to make it easier, raise your feet to make it harder.', easy: 'scapular_pullup', hard: 'pullup' });
  E('prone_shrug', 'Prone Shrug', { m: 'traps', sec: 'Upper back', pat: 'pull', lvl: 1, type: 'iso',
    start: 'Lie face down with arms by your sides, palms down.',
    steps: ['Lift your arms slightly and squeeze your shoulder blades together and down.', 'Hold for a second.', 'Lower slowly.'],
    tech: 'Tiny, precise movement.', easy: 'superman', hard: null });
  E('wall_slide_shrug', 'Wall Shrug Hold', { m: 'traps', sec: 'Shoulders', pat: 'pull', lvl: 1, type: 'iso', timed: true,
    start: 'Stand with your back against a wall, arms straight down.',
    steps: ['Press your hands into your thighs and shrug your shoulders up.', 'Hold the squeeze.', 'Relax and repeat.'],
    tech: 'Keep your neck long, not tense.', easy: null, hard: null });
  E('self_resisted_triceps', 'Self-Resisted Triceps Extension', { m: 'triceps', sec: '', pat: 'push', lvl: 1, type: 'iso',
    start: 'Stand tall with one arm bent in front, the other hand pressing down on the wrist.',
    steps: ['Straighten your arm against the resistance of the other hand.', 'Hold for a second.', 'Bend slowly, still resisting.'],
    tech: 'A zero-equipment triceps finisher.', easy: null, hard: 'floor_dip' });
  E('bodyweight_skullcrusher', 'Bodyweight Skull Crusher', { m: 'triceps', sec: 'Shoulders, core', pat: 'push', lvl: 2, needs: ['bench'], stress: ['elbow','wrist'],
    start: 'Kneel facing a low bench or sturdy table and place your hands on the edge, body in a straight line.',
    steps: ['Bend your elbows, lowering your forehead toward the edge.', 'Keep your elbows pointing forward.', 'Press back up to straight arms.'],
    tech: 'Stay close to the surface. The lower the surface, the harder it is.', easy: 'wall_triceps_extension', hard: null });
  E('close_grip_pushup', 'Close-Grip Push-Up', { m: 'triceps', sec: 'Chest, shoulders', pat: 'push', lvl: 1, stress: ['wrist'],
    start: 'Push-up position with hands directly under your shoulders, elbows tucked.',
    steps: ['Lower your chest with elbows brushing your ribs.', 'Press up to straight arms.', 'Keep your body in a straight line.'],
    tech: 'Easier than diamond push-ups with a similar triceps focus.', easy: 'knee_pushup', hard: 'diamond_pushup' });
  E('pushup_to_dip_plank', 'Plank Triceps Press', { m: 'triceps', sec: 'Shoulders, core', pat: 'push', lvl: 2, stress: ['wrist','elbow'],
    start: 'Forearm plank, body in a straight line.',
    steps: ['Press up onto your hands one arm at a time.', 'Lower back to forearms.', 'Keep your hips level.'],
    tech: 'Moves your triceps through a full range using only your bodyweight.', easy: 'plank_up_down', hard: null });
  E('nordic_curl_assisted', 'Assisted Nordic Curl', { m: 'hamstrings', sec: 'Glutes, calves', pat: 'legs', lvl: 3, stress: ['knee'],
    start: 'Kneel on a mat with your ankles held under something heavy or by a partner.',
    steps: ['Lean forward slowly, keeping your body straight from knees to head.', 'Catch yourself with your hands at the bottom.', 'Push off the floor and use your hamstrings to return up.'],
    tech: 'One of the best hamstring exercises. Even a small lean is hard.', easy: 'slider_hamstring_curl', hard: null });
  E('single_leg_good_morning', 'Single-Leg Good Morning', { m: 'hamstrings', sec: 'Glutes, balance', pat: 'legs', lvl: 2, stress: ['back'],
    start: 'Stand on one leg, hands behind your head.',
    steps: ['Hinge forward at the hip, keeping your back flat.', 'Lift the free leg behind you for balance.', 'Return to standing.'],
    tech: 'Easier on the balance than a single-leg RDL, with a similar hamstring stretch.', easy: 'good_morning_bw', hard: 'single_leg_rdl' });
  E('stability_bridge_curl', 'Single-Leg Bridge Curl', { m: 'hamstrings', sec: 'Glutes, calves', pat: 'legs', lvl: 3,
    start: 'Lie on your back with one heel on the floor and the other leg extended in the air.',
    steps: ['Lift your hips into a bridge.', 'Slide your heel toward you and away, keeping your hips high.', 'Switch legs after the target reps.'],
    tech: 'Very demanding for the hamstrings.', easy: 'slider_hamstring_curl', hard: null });
  E('reverse_hyper_floor', 'Floor Reverse Hyper', { m: 'hamstrings', sec: 'Glutes, lower back', pat: 'legs', lvl: 1, type: 'iso', stress: ['back'],
    start: 'Lie face down with your hips at the edge of a bed or bench and your upper body supported.',
    steps: ['Keep your legs straight and lift them until they line up with your body.', 'Hold for a second at the top.', 'Lower slowly without swinging.'],
    tech: 'Move from the hips and keep the range comfortable.', easy: 'prone_hip_extension', hard: null });
  E('seated_calf_raise_bw', 'Seated Calf Raise', { m: 'calves', sec: 'Soleus', pat: 'legs', lvl: 1, type: 'iso',
    start: 'Sit on a chair with feet flat and a heavy book or backpack on your thighs.',
    steps: ['Lift your heels as high as you can.', 'Pause at the top.', 'Lower slowly.'],
    tech: 'Works the lower calf muscle, the soleus, which standing raises miss.', easy: 'calf_raise', hard: null });
  E('calf_raise_walk', 'Tiptoe Walk', { m: 'calves', sec: 'Ankles, balance', pat: 'legs', lvl: 1, type: 'iso', timed: true,
    start: 'Stand tall on your toes with arms by your sides.',
    steps: ['Walk forward on your tiptoes with small steps.', 'Keep your heels high.', 'Walk for the target time.'],
    tech: 'Keep your heels as high as possible the whole time.', easy: 'calf_raise', hard: null });
  E('heel_drop_calf', 'Eccentric Heel Drop', { m: 'calves', sec: 'Achilles', pat: 'legs', lvl: 2, type: 'iso',
    start: 'Stand on the edge of a step on the balls of your feet.',
    steps: ['Rise up on both feet.', 'Shift onto one foot and lower your heel slowly, 3 to 5 seconds.', 'Return with two feet and repeat.'],
    tech: 'Great for calf strength and tendon health.', easy: 'single_leg_calf_raise', hard: null });
  E('jump_rope_double_leg', 'Skipping Hops', { m: 'calves', sec: 'Heart rate', pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: 'Stand tall, elbows at your sides.',
    steps: ['Hop on both feet in a steady rhythm.', 'Skip over an imaginary rope.', 'Land softly on your toes.'],
    tech: 'Good warm-up or finisher.', easy: 'jump_rope_air', hard: null });
  E('dragon_flag_tuck', 'Tuck Dragon Flag', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 3, stress: ['back'],
    start: 'Lie on a mat and hold something fixed behind your head, knees tucked in.',
    steps: ['Lift your hips and back off the floor, tucked.', 'Lower slowly as one piece.', 'Keep your lower back off the floor.'],
    tech: 'Very advanced. Start with a short range.', easy: 'leg_raise', hard: null });
  E('side_bend_standing', 'Standing Side Bend', { m: 'core', sec: 'Obliques', pat: 'core', lvl: 1, type: 'iso',
    start: 'Stand tall with feet hip-width apart, one hand behind your head.',
    steps: ['Bend sideways toward your hip.', 'Return to upright.', 'Switch sides after the target reps.'],
    tech: 'Use a water bottle for resistance if you like.', easy: null, hard: 'windshield_wiper' });
  E('pelvic_tilt_hold', 'Pelvic Tilt', { m: 'core', sec: 'Lower back', pat: 'core', lvl: 1, type: 'iso', timed: true,
    start: 'Lie on your back, knees bent, feet flat.',
    steps: ['Flatten your lower back into the floor by tilting your pelvis.', 'Hold the tilt, breathing normally.', 'Relax and repeat.'],
    tech: 'A gentle starting point for the deep abs.', easy: null, hard: 'dead_bug' });
  E('hip_thrust_hold_core', 'Reverse Tabletop Hold', { m: 'core', sec: 'Glutes, shoulders', pat: 'core', lvl: 1, type: 'iso', timed: true, stress: ['wrist'],
    start: 'Sit with knees bent and hands behind you, fingers pointing at your feet.',
    steps: ['Press up so your hips and thighs are level.', 'Keep your shoulders away from your ears.', 'Hold for the target time.'],
    tech: 'A good counter to sitting all day.', easy: 'reverse_plank', hard: null });
  E('superman_plank', 'Superman Plank Reach', { m: 'core', sec: 'Back, shoulders', pat: 'core', lvl: 2, type: 'iso', stress: ['wrist'],
    start: 'High plank, feet shoulder-width.',
    steps: ['Reach one arm forward and the opposite leg back.', 'Hold a second.', 'Switch sides.'],
    tech: 'Keep the hips level.', easy: 'bird_dog', hard: 'plank_shoulder_tap' });
  E('tuck_hold_floor', 'Floor Tuck Hold', { m: 'core', sec: 'Hip flexors, shoulders', pat: 'core', lvl: 2, type: 'iso', timed: true, stress: ['wrist'],
    start: 'Sit with knees bent and hands beside your hips.',
    steps: ['Press down and lift your feet and hips off the floor.', 'Keep your knees tucked to your chest.', 'Hold for the target time.'],
    tech: 'A stepping stone to the L-sit.', easy: 'boat_hold', hard: 'l_sit_hold' });
  E('decline_pike_hold', 'Elevated Pike Hold', { m: 'shoulders', sec: 'Triceps, core', pat: 'push', lvl: 3, type: 'iso', timed: true, stress: ['wrist','shoulder'],
    start: 'Put your feet on a bench or couch and walk your hands in until your hips are high.',
    steps: ['Press the floor away, head between your arms.', 'Keep your back flat.', 'Hold for the target time.'],
    tech: 'Closer to a handstand push-up.', easy: 'pike_hold', hard: null });
  E('elevated_pike_pushup', 'Elevated Pike Push-Up', { m: 'shoulders', sec: 'Triceps, chest', pat: 'push', lvl: 3, stress: ['wrist','shoulder'],
    start: 'Feet on a bench, hands on the floor, hips high.',
    steps: ['Lower the crown of your head toward the floor.', 'Press back up through your shoulders.', 'Keep your elbows at about 45 degrees.'],
    tech: 'The best no-equipment shoulder press.', easy: 'pike_pushup', hard: null });
  E('decline_pushup_wide', 'Wide Decline Push-Up', { m: 'chest', sec: 'Shoulders', pat: 'push', lvl: 2, stress: ['wrist','shoulder'],
    start: 'Feet on a bench, hands wider than your shoulders.',
    steps: ['Lower your chest between your hands.', 'Press back up with a straight body.', 'Keep your core tight.'],
    tech: 'Targets the upper chest.', easy: 'wide_pushup', hard: null });
  E('typewriter_pushup', 'Typewriter Push-Up', { m: 'chest', sec: 'Triceps, shoulders', pat: 'push', lvl: 3, stress: ['wrist','shoulder'],
    start: 'Wide push-up position.',
    steps: ['Lower toward one hand.', 'Slide your chest across to the other hand while staying low.', 'Press back up from that side.'],
    tech: 'A strong, slow push-up variation.', easy: 'archer_pushup', hard: null });
  E('isometric_chest_press', 'Isometric Chest Squeeze', { m: 'chest', sec: 'Shoulders, triceps', pat: 'push', lvl: 1, type: 'iso', timed: true,
    start: 'Stand tall and press your palms together in front of your chest.',
    steps: ['Squeeze your palms together as hard as you can.', 'Keep your elbows up and level.', 'Hold for the target time.'],
    tech: 'Great chest activation without equipment.', easy: null, hard: 'wide_pushup' });
  E('chest_dip_floor_fly', 'Floor Slider Fly', { m: 'chest', sec: 'Shoulders', pat: 'push', lvl: 2, type: 'iso',
    start: 'Lie face down in a push-up position with hands on towels on a smooth floor.',
    steps: ['Slide your hands wide while lowering your chest.', 'Squeeze to pull them back together.', 'Keep your body straight.'],
    tech: 'Very tough. Use your knees to make it easier.', easy: 'knee_pushup', hard: null });
  E('pull_apart_isometric', 'Towel Pull-Apart', { m: 'shoulders', sec: 'Rear shoulders, upper back', pat: 'pull', lvl: 1, type: 'iso', timed: true,
    start: 'Hold a towel taut in front of you with arms straight at chest height.',
    steps: ['Pull the ends apart as if tearing it.', 'Squeeze your shoulder blades together.', 'Hold for the target time.'],
    tech: 'Quick posture work for the rear delts.', easy: 'wall_angel', hard: null });
  E('front_raise_isometric', 'Wall Front Raise Press', { m: 'shoulders', sec: 'Upper chest', pat: 'push', lvl: 1, type: 'iso', timed: true,
    start: 'Stand facing a wall with your fists against it, arms straight, at shoulder height.',
    steps: ['Press your fists into the wall as if lifting.', 'Keep your shoulders away from your ears.', 'Hold for the target time.'],
    tech: 'Good for the front shoulders.', easy: null, hard: 'pike_hold' });
  E('lateral_raise_isometric', 'Wall Lateral Raise Press', { m: 'shoulders', sec: 'Upper traps', pat: 'push', lvl: 1, type: 'iso', timed: true,
    start: 'Stand with the side of your arm against a wall, elbow slightly bent.',
    steps: ['Press the back of your hand into the wall as if lifting your arm sideways.', 'Hold for the target time.', 'Switch arms.'],
    tech: 'Hits the side delts with no equipment.', easy: null, hard: 'pike_hold' });
  E('box_jump_step', 'Step-Up Jump', { m: 'quads', sec: 'Glutes, calves', pat: 'legs', lvl: 2, cardio: true, needs: ['bench'], stress: ['knee'],
    start: 'Stand facing a sturdy bench or step.',
    steps: ['Squat slightly and jump or step up onto it.', 'Stand tall on top.', 'Step back down and repeat.'],
    tech: 'Step down rather than jumping down.', easy: 'step_up', hard: null });
  E('single_leg_box_squat', 'Single-Leg Box Squat', { m: 'quads', sec: 'Glutes, balance', pat: 'legs', lvl: 3, needs: ['bench'], stress: ['knee'],
    start: 'Stand in front of a bench on one leg.',
    steps: ['Sit back until you lightly touch the bench.', 'Stand up using that one leg.', 'Keep your free leg off the floor.'],
    tech: 'A safe step toward pistol squats.', easy: 'shrimp_squat', hard: 'pistol_squat' });
  E('spanish_squat_bw', 'Heel-Elevated Squat', { m: 'quads', sec: '', pat: 'legs', lvl: 1, stress: ['knee'],
    start: 'Stand with your heels on a small plate or book, feet shoulder-width.',
    steps: ['Squat down with your knees going over your toes.', 'Keep your chest tall.', 'Stand up.'],
    tech: 'A knee-friendly way to put more load on the quads.', easy: 'bodyweight_squat', hard: null });
  E('hip_thrust_bench', 'Bench Hip Thrust', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', lvl: 1, needs: ['bench'],
    start: 'Sit on the floor with your upper back against a bench, knees bent.',
    steps: ['Drive through your heels to lift your hips.', 'Squeeze your glutes at the top.', 'Lower slowly.'],
    tech: 'Keep your chin tucked and ribs down.', easy: 'glute_bridge', hard: 'single_leg_bridge' });
  E('single_leg_hip_thrust', 'Single-Leg Bench Hip Thrust', { m: 'glutes', sec: 'Hamstrings, core', pat: 'legs', lvl: 2, needs: ['bench'],
    start: 'Upper back on a bench, one foot flat on the floor, the other leg lifted.',
    steps: ['Drive through the planted heel to lift your hips.', 'Hold at the top with level hips.', 'Lower slowly.'],
    tech: 'Hard and effective. Keep the hips square.', easy: 'hip_thrust_bench', hard: null });
  E('lateral_step_down', 'Lateral Step-Down', { m: 'quads', sec: 'Glutes, balance', pat: 'legs', lvl: 2, needs: ['bench'], stress: ['knee'],
    start: 'Stand on a step with one foot hanging off the edge.',
    steps: ['Bend the standing knee to lower the other heel toward the floor.', 'Tap lightly and stand back up.', 'Keep your hips level.'],
    tech: 'Builds knee control.', easy: 'step_up', hard: null });
  E('glute_bridge_walk_march', 'Elevated Bridge March', { m: 'glutes', sec: 'Core, hamstrings', pat: 'legs', lvl: 2, needs: ['bench'],
    start: 'Shoulders on a bench, hips lifted.',
    steps: ['Lift one foot, then the other, marching in place.', 'Keep your hips level and high.', 'Do the target steps.'],
    tech: 'Hard on the glutes and core.', easy: 'bridge_march', hard: null });
  E('rear_foot_pistol_lunge', 'Rear-Foot Elevated Lunge', { m: 'glutes', sec: 'Quads', pat: 'legs', lvl: 2, needs: ['bench'], stress: ['knee'],
    start: 'Stand a step in front of a bench, back foot on it.',
    steps: ['Lower until your front thigh is parallel.', 'Lean slightly forward to bias the glutes.', 'Drive up through the front heel.'],
    tech: 'Same as a Bulgarian split squat with a glute focus.', easy: 'split_squat', hard: 'bulgarian_split_squat' });
  E('db_incline_press', 'Incline Dumbbell Press', { m: 'chest', sec: 'Front shoulders, triceps', pat: 'push', lvl: 1, needs: ['dumbbells','bench'], stress: ['shoulder'],
    start: 'Set a bench to a low incline and sit with a dumbbell on each thigh, then lie back.',
    steps: ['Press the dumbbells up over your upper chest.', 'Lower with control until your elbows are just below the bench.', 'Press back up.'],
    tech: 'Keep your shoulder blades squeezed back and down.', easy: null, hard: null });
  E('db_pullover', 'Dumbbell Pullover', { m: 'chest', sec: 'Lats, triceps', pat: 'push', lvl: 2, needs: ['dumbbells','bench'], stress: ['shoulder'],
    start: 'Lie across a bench with one dumbbell held over your chest in both hands.',
    steps: ['Lower the weight back over your head with slightly bent elbows.', 'Stretch until you feel your chest and lats.', 'Pull it back over your chest.'],
    tech: 'Keep your hips low and ribs down.', easy: null, hard: null });
  E('db_front_raise', 'Dumbbell Front Raise', { m: 'shoulders', sec: 'Upper chest', pat: 'push', lvl: 1, type: 'iso', needs: ['dumbbells'], stress: ['shoulder'],
    start: 'Stand tall holding dumbbells in front of your thighs.',
    steps: ['Raise one or both arms to shoulder height.', 'Pause at the top.', 'Lower slowly.'],
    tech: 'No swinging. Keep a soft elbow.', easy: null, hard: null });
  E('db_rear_delt_fly', 'Bent-Over Rear Delt Fly', { m: 'shoulders', sec: 'Upper back', pat: 'pull', lvl: 1, type: 'iso', needs: ['dumbbells'], stress: ['back'],
    start: 'Hinge forward at the hips with a flat back, dumbbells hanging below your chest.',
    steps: ['Raise your arms out to the sides with a soft elbow.', 'Squeeze your shoulder blades together.', 'Lower slowly.'],
    tech: 'Use light weights and keep your neck long.', easy: null, hard: null });
  E('db_arnold_press', 'Arnold Press', { m: 'shoulders', sec: 'Triceps', pat: 'push', lvl: 2, needs: ['dumbbells'], stress: ['shoulder'],
    start: 'Sit or stand holding dumbbells at chest height, palms facing you.',
    steps: ['Press up while rotating your palms to face forward.', 'Finish with arms straight overhead.', 'Reverse the motion on the way down.'],
    tech: 'A smooth rotation hits all three parts of the shoulder.', easy: 'db_shoulder_press', hard: null });
  E('db_upright_row', 'Dumbbell Upright Row', { m: 'shoulders', sec: 'Traps, biceps', pat: 'pull', lvl: 2, needs: ['dumbbells'], stress: ['shoulder'],
    start: 'Stand tall with dumbbells in front of your thighs, palms facing you.',
    steps: ['Pull the weights up along your body to chest height, elbows leading.', 'Pause at the top.', 'Lower with control.'],
    tech: 'Stop at chest height to keep your shoulders happy.', easy: null, hard: null });
  E('db_shrug', 'Dumbbell Shrug', { m: 'traps', sec: 'Forearms', pat: 'pull', lvl: 1, type: 'iso', needs: ['dumbbells'],
    start: 'Stand tall holding dumbbells by your sides.',
    steps: ['Shrug your shoulders straight up toward your ears.', 'Hold for a second.', 'Lower slowly.'],
    tech: 'Go straight up and down. No rolling.', easy: null, hard: null });
  E('db_skullcrusher', 'Dumbbell Skull Crusher', { m: 'triceps', sec: '', pat: 'push', lvl: 2, type: 'iso', needs: ['dumbbells','bench'], stress: ['elbow'],
    start: 'Lie on a bench with dumbbells held straight over your chest, palms facing each other.',
    steps: ['Bend your elbows to lower the weights beside your head.', 'Keep your upper arms still.', 'Straighten your arms to return.'],
    tech: 'Elbows stay pointing at the ceiling.', easy: null, hard: null });
  E('db_triceps_kickback', 'Dumbbell Triceps Kickback', { m: 'triceps', sec: '', pat: 'push', lvl: 1, type: 'iso', needs: ['dumbbells'], stress: ['back'],
    start: 'Hinge forward with a flat back, upper arm along your side and elbow bent.',
    steps: ['Straighten your arm behind you.', 'Squeeze your triceps.', 'Bend slowly.'],
    tech: 'Keep your upper arm still and pinned to your side.', easy: null, hard: null });
  E('db_concentration_curl', 'Concentration Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', lvl: 1, type: 'iso', needs: ['dumbbells'],
    start: 'Sit with your elbow braced against the inside of your thigh, dumbbell hanging.',
    steps: ['Curl the weight up toward your shoulder.', 'Squeeze at the top.', 'Lower slowly.'],
    tech: 'Strict form and a full squeeze.', easy: null, hard: null });
  E('db_incline_curl', 'Incline Dumbbell Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', lvl: 2, type: 'iso', needs: ['dumbbells','bench'],
    start: 'Sit back on an incline bench with your arms hanging down.',
    steps: ['Curl both dumbbells up without moving your elbows forward.', 'Squeeze at the top.', 'Lower to a full stretch.'],
    tech: 'The stretch at the bottom is what makes this special.', easy: null, hard: null });
  E('db_zottman_curl', 'Zottman Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', lvl: 2, type: 'iso', needs: ['dumbbells'],
    start: 'Stand tall holding dumbbells at your sides, palms forward.',
    steps: ['Curl up with palms facing forward.', 'At the top, rotate your palms to face down.', 'Lower slowly in that position, then rotate back.'],
    tech: 'Works both the biceps and the forearms.', easy: null, hard: null });
  E('db_wrist_curl', 'Dumbbell Wrist Curl', { m: 'forearms', sec: '', pat: 'pull', lvl: 1, type: 'iso', needs: ['dumbbells'],
    start: 'Sit with your forearms on your thighs, palms up, holding dumbbells with wrists over your knees.',
    steps: ['Curl your wrists up.', 'Lower slowly all the way.', 'Keep your forearms still.'],
    tech: 'Light weights and high reps work best.', easy: null, hard: null });
  E('db_reverse_wrist_curl', 'Dumbbell Reverse Wrist Curl', { m: 'forearms', sec: '', pat: 'pull', lvl: 1, type: 'iso', needs: ['dumbbells'],
    start: 'Same position as wrist curls, but with your palms facing down.',
    steps: ['Lift the back of your hands toward the ceiling.', 'Lower slowly.', 'Keep your forearms on your thighs.'],
    tech: 'Very light weight. Balances the forearm muscles.', easy: null, hard: null });
  E('db_farmer_carry', 'Farmer\'s Carry', { m: 'forearms', sec: 'Traps, core, legs', pat: 'pull', lvl: 1, needs: ['dumbbells'],
    start: 'Stand tall holding a heavy dumbbell in each hand.',
    steps: ['Walk with small steady steps.', 'Keep your shoulders down and chest tall.', 'Walk for the target time, then put the weights down.'],
    tech: 'The best grip and trap builder. Do not lean.', easy: null, hard: null });
  E('db_hammer_pinch', 'Hammer Curl to Press', { m: 'shoulders', sec: 'Biceps, triceps', pat: 'push', lvl: 2, needs: ['dumbbells'],
    start: 'Stand tall holding dumbbells with palms facing each other.',
    steps: ['Curl the weights up.', 'Rotate them and press overhead.', 'Lower with control and repeat.'],
    tech: 'A full-arm combination move. Use lighter weights.', easy: null, hard: null });
  E('db_bent_row_two', 'Bent-Over Dumbbell Row', { m: 'back', sec: 'Biceps, rear shoulders', pat: 'pull', lvl: 1, needs: ['dumbbells'], stress: ['back'],
    start: 'Hinge forward with a flat back, dumbbells hanging below your chest.',
    steps: ['Pull both weights toward your hips.', 'Squeeze your shoulder blades.', 'Lower slowly.'],
    tech: 'Keep your back flat and your neck in line.', easy: 'db_row', hard: null });
  E('db_chest_supported_row', 'Chest-Supported Dumbbell Row', { m: 'back', sec: 'Biceps, rear shoulders', pat: 'pull', lvl: 1, needs: ['dumbbells','bench'],
    start: 'Lie face down on an incline bench with dumbbells hanging.',
    steps: ['Row the weights up toward your hips.', 'Squeeze your back for a second.', 'Lower to a full stretch.'],
    tech: 'The bench takes away the lower back, so you can focus on the lats.', easy: null, hard: null });
  E('db_renegade_row', 'Renegade Row', { m: 'back', sec: 'Core, chest, shoulders', pat: 'pull', lvl: 3, needs: ['dumbbells'], stress: ['wrist'],
    start: 'High plank with your hands on two dumbbells and feet wide.',
    steps: ['Row one dumbbell to your hip without twisting.', 'Lower it and row the other.', 'Keep your hips as still as possible.'],
    tech: 'A hard core and back combination. Use light weights.', easy: null, hard: null });
  E('db_lunge', 'Dumbbell Walking Lunge', { m: 'quads', sec: 'Glutes, hamstrings', pat: 'legs', lvl: 1, needs: ['dumbbells'], stress: ['knee'],
    start: 'Stand tall holding dumbbells at your sides.',
    steps: ['Step forward into a lunge.', 'Push through the front foot and step through.', 'Alternate legs.'],
    tech: 'Take big steps and keep your chest tall.', easy: 'walking_lunge', hard: null });
  E('db_reverse_lunge', 'Dumbbell Reverse Lunge', { m: 'glutes', sec: 'Quads', pat: 'legs', lvl: 1, needs: ['dumbbells'], stress: ['knee'],
    start: 'Stand tall holding dumbbells at your sides.',
    steps: ['Step back and lower your back knee toward the floor.', 'Push through the front heel to stand.', 'Alternate legs.'],
    tech: 'Lean slightly forward to bias the glutes.', easy: 'reverse_lunge', hard: null });
  E('db_sumo_squat', 'Dumbbell Sumo Squat', { m: 'quads', sec: 'Glutes, inner thighs', pat: 'legs', lvl: 1, needs: ['dumbbells'], stress: ['knee'],
    start: 'Stand with feet wide, toes turned out, holding one dumbbell hanging between your legs.',
    steps: ['Squat down, keeping your chest tall.', 'Touch the weight lightly to the floor if you can.', 'Stand tall and squeeze your glutes.'],
    tech: 'Wide stance and upright torso.', easy: 'sumo_squat', hard: null });
  E('db_step_up_weighted', 'Dumbbell Step-Up', { m: 'quads', sec: 'Glutes', pat: 'legs', lvl: 1, needs: ['dumbbells','bench'], stress: ['knee'],
    start: 'Stand facing a bench holding dumbbells at your sides.',
    steps: ['Step up with one foot and stand tall.', 'Step down with control.', 'Switch legs after the target reps.'],
    tech: 'Drive through the heel of the top foot.', easy: 'step_up', hard: null });
  E('db_single_leg_rdl', 'Dumbbell Single-Leg RDL', { m: 'hamstrings', sec: 'Glutes, core', pat: 'legs', lvl: 2, needs: ['dumbbells'], stress: ['back'],
    start: 'Stand on one leg holding a dumbbell in the opposite hand.',
    steps: ['Hinge forward and send the free leg back.', 'Lower the weight toward the floor.', 'Squeeze your glute to stand.'],
    tech: 'Keep your hips square and your back flat.', easy: 'single_leg_rdl', hard: null });
  E('db_calf_raise', 'Dumbbell Calf Raise', { m: 'calves', sec: '', pat: 'legs', lvl: 1, type: 'iso', needs: ['dumbbells'],
    start: 'Stand holding dumbbells at your sides with the balls of your feet on a step.',
    steps: ['Rise as high as you can.', 'Pause at the top.', 'Lower slowly past the step.'],
    tech: 'Full range of motion on every rep.', easy: 'calf_raise', hard: null });
  E('db_thruster', 'Dumbbell Thruster', { m: 'quads', sec: 'Shoulders, glutes', pat: 'legs', lvl: 2, needs: ['dumbbells'], stress: ['knee','shoulder'],
    start: 'Stand holding dumbbells at your shoulders.',
    steps: ['Squat down.', 'Drive up and press the weights overhead in one motion.', 'Lower them to your shoulders and repeat.'],
    tech: 'A big full-body move. Use a moderate weight.', easy: null, hard: null });
  E('db_swing', 'Dumbbell Swing', { m: 'glutes', sec: 'Hamstrings, back, shoulders', pat: 'legs', lvl: 2, needs: ['dumbbells'], stress: ['back'],
    start: 'Stand with feet wide, holding one dumbbell with both hands between your legs.',
    steps: ['Hinge your hips back and swing the weight between your legs.', 'Snap your hips forward to swing it to chest height.', 'Let it fall back and hinge again.'],
    tech: 'Power comes from your hips, not your arms.', easy: null, hard: null });
  E('db_woodchop', 'Dumbbell Woodchop', { m: 'core', sec: 'Obliques, shoulders', pat: 'core', lvl: 1, needs: ['dumbbells'],
    start: 'Stand holding one dumbbell with both hands by one hip.',
    steps: ['Rotate and lift the weight diagonally across to above the opposite shoulder.', 'Control it back down.', 'Switch sides after the target reps.'],
    tech: 'Rotate through your torso and pivot your back foot.', easy: null, hard: null });
  E('db_side_bend', 'Dumbbell Side Bend', { m: 'core', sec: 'Obliques', pat: 'core', lvl: 1, type: 'iso', needs: ['dumbbells'],
    start: 'Stand tall with a dumbbell in one hand.',
    steps: ['Lean sideways, lowering the weight toward your knee.', 'Return to upright using your side muscles.', 'Switch sides.'],
    tech: 'No twisting. Move only side to side.', easy: null, hard: null });
  E('db_russian_twist', 'Weighted Russian Twist', { m: 'core', sec: 'Obliques', pat: 'core', lvl: 2, type: 'iso', needs: ['dumbbells'],
    start: 'Sit with knees bent, leaning back, holding a dumbbell at your chest.',
    steps: ['Rotate your torso to one side.', 'Rotate to the other side.', 'Keep your chest lifted.'],
    tech: 'Raise your feet for more of a challenge.', easy: 'russian_twist', hard: null });
  E('db_suitcase_carry', 'Suitcase Carry', { m: 'core', sec: 'Obliques, forearms, traps', pat: 'core', lvl: 1, type: 'iso', timed: true, needs: ['dumbbells'],
    start: 'Stand tall holding one heavy dumbbell at your side.',
    steps: ['Walk without leaning toward either side.', 'Keep your shoulders level.', 'Walk for the target time, then switch hands.'],
    tech: 'Fights your body\'s urge to bend. Great for the obliques.', easy: null, hard: null });
  E('db_halo', 'Dumbbell Halo', { m: 'shoulders', sec: 'Core, upper back', pat: 'push', lvl: 1, type: 'iso', needs: ['dumbbells'], stress: ['shoulder'],
    start: 'Stand tall holding one dumbbell upside down at chest height.',
    steps: ['Circle the weight around your head in a smooth arc.', 'Keep your ribs down and elbows close.', 'Reverse direction every set.'],
    tech: 'Light weight. Move slowly.', easy: null, hard: null });
  E('band_pull_apart', 'Band Pull-Apart', { m: 'shoulders', sec: 'Upper back', pat: 'pull', lvl: 1, type: 'iso', needs: ['bands'],
    start: 'Hold a band in front of you at chest height, arms straight.',
    steps: ['Pull the band apart until your arms are out to the sides.', 'Squeeze your shoulder blades.', 'Return slowly.'],
    tech: 'Perfect for posture. Do lots of reps.', easy: null, hard: null });
  E('band_front_raise', 'Band Front Raise', { m: 'shoulders', sec: 'Upper chest', pat: 'push', lvl: 1, type: 'iso', needs: ['bands'],
    start: 'Stand on the band holding the ends in front of your thighs.',
    steps: ['Raise your arms to shoulder height.', 'Hold for a second.', 'Lower slowly.'],
    tech: 'Keep your torso still.', easy: null, hard: null });
  E('band_reverse_fly', 'Band Reverse Fly', { m: 'back', sec: 'Rear shoulders', pat: 'pull', lvl: 1, type: 'iso', needs: ['bands'],
    start: 'Hold a band at chest height, arms straight.',
    steps: ['Pull your arms wide and slightly back.', 'Squeeze your shoulder blades.', 'Return slowly.'],
    tech: 'Keep your shoulders down.', easy: null, hard: null });
  E('band_straight_arm_pulldown', 'Band Straight-Arm Pulldown', { m: 'back', sec: 'Triceps, core', pat: 'pull', lvl: 1, type: 'iso', needs: ['bands'],
    start: 'Anchor a band overhead and hold it with straight arms.',
    steps: ['Pull the band down to your thighs, keeping your arms straight.', 'Squeeze your lats.', 'Return slowly.'],
    tech: 'Good for feeling your lats work.', easy: null, hard: null });
  E('band_overhead_triceps', 'Band Overhead Triceps Extension', { m: 'triceps', sec: '', pat: 'push', lvl: 1, type: 'iso', needs: ['bands'], stress: ['elbow'],
    start: 'Stand on one end of a band and hold the other behind your head, elbows bent.',
    steps: ['Straighten your arms overhead.', 'Squeeze your triceps.', 'Lower slowly.'],
    tech: 'Keep your elbows pointing forward.', easy: null, hard: null });
  E('band_hammer_curl', 'Band Hammer Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', lvl: 1, type: 'iso', needs: ['bands'],
    start: 'Stand on the band with palms facing each other.',
    steps: ['Curl the handles up with your thumbs up.', 'Squeeze at the top.', 'Lower slowly.'],
    tech: 'Your elbows stay at your sides.', easy: null, hard: null });
  E('band_shrug', 'Band Shrug', { m: 'traps', sec: '', pat: 'pull', lvl: 1, type: 'iso', needs: ['bands'],
    start: 'Stand on a band holding the ends at your sides.',
    steps: ['Shrug your shoulders straight up.', 'Hold for a second.', 'Lower slowly.'],
    tech: 'Keep your arms straight.', easy: null, hard: null });
  E('band_wrist_curl', 'Band Wrist Curl', { m: 'forearms', sec: '', pat: 'pull', lvl: 1, type: 'iso', needs: ['bands'],
    start: 'Sit with your forearm on your thigh, palm up, holding a band anchored under your foot.',
    steps: ['Curl your wrist up.', 'Lower slowly.', 'Switch arms after the target reps.'],
    tech: 'Small range, controlled.', easy: null, hard: null });
  E('band_chest_fly', 'Band Chest Fly', { m: 'chest', sec: 'Front shoulders', pat: 'push', lvl: 1, type: 'iso', needs: ['bands'], stress: ['shoulder'],
    start: 'Anchor a band behind you at chest height, arms out wide.',
    steps: ['Bring your hands together in front of your chest in a hugging motion.', 'Squeeze your chest.', 'Return slowly.'],
    tech: 'Keep a soft bend in your elbows.', easy: null, hard: null });
  E('band_pushup_resisted', 'Banded Push-Up', { m: 'chest', sec: 'Triceps', pat: 'push', lvl: 2, needs: ['bands'], stress: ['wrist'],
    start: 'Loop a band across your back and hold the ends under your palms in a push-up position.',
    steps: ['Lower your chest to the floor.', 'Press up against the band\'s tension.', 'Keep your body straight.'],
    tech: 'The band makes the top of the push-up harder.', easy: 'pushup', hard: null });
  E('band_deadlift', 'Band Romanian Deadlift', { m: 'hamstrings', sec: 'Glutes', pat: 'legs', lvl: 1, needs: ['bands'], stress: ['back'],
    start: 'Stand on a band and hold the other end in both hands.',
    steps: ['Hinge at your hips, pushing them back.', 'Lower until you feel a stretch in the hamstrings.', 'Stand tall, squeezing your glutes.'],
    tech: 'Keep the band close to your legs.', easy: null, hard: null });
  E('band_glute_kickback', 'Band Glute Kickback', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', lvl: 1, type: 'iso', needs: ['bands'],
    start: 'On hands and knees with a band looped around one foot and held under your hands.',
    steps: ['Press that foot back and up.', 'Squeeze your glute at the top.', 'Return slowly.'],
    tech: 'Move only from the hip.', easy: null, hard: null });
  E('band_lateral_walk', 'Banded Lateral Walk', { m: 'glutes', sec: 'Hips, outer thighs', pat: 'legs', lvl: 1, type: 'iso', needs: ['bands'], stress: ['knee'],
    start: 'Place a band above your knees and sit into a quarter squat.',
    steps: ['Step sideways, keeping tension on the band.', 'Take 8 to 10 steps, then walk back.', 'Keep your toes forward.'],
    tech: 'Never let your knees collapse inward.', easy: null, hard: null });
  E('band_monster_walk', 'Monster Walk', { m: 'glutes', sec: 'Hips, quads', pat: 'legs', lvl: 1, type: 'iso', needs: ['bands'], stress: ['knee'],
    start: 'Band around your ankles or above your knees, feet hip-width, soft knees.',
    steps: ['Step forward and slightly out.', 'Keep tension on the band as you walk.', 'Walk backward after the target steps.'],
    tech: 'Stay low, chest up.', easy: null, hard: null });
  E('band_leg_curl', 'Band Lying Leg Curl', { m: 'hamstrings', sec: 'Calves', pat: 'legs', lvl: 1, type: 'iso', needs: ['bands'],
    start: 'Lie face down with a band anchored to something heavy and looped around your ankles.',
    steps: ['Curl your heels toward your glutes.', 'Squeeze at the top.', 'Lower slowly.'],
    tech: 'Keep your hips pressed down.', easy: null, hard: null });
  E('band_calf_raise', 'Band Calf Raise', { m: 'calves', sec: '', pat: 'legs', lvl: 1, type: 'iso', needs: ['bands'],
    start: 'Sit with legs straight and a band looped around the balls of your feet, holding the ends.',
    steps: ['Point your toes against the band.', 'Hold for a second.', 'Return slowly.'],
    tech: 'Smooth and slow.', easy: null, hard: null });
  E('band_woodchop', 'Band Woodchop', { m: 'core', sec: 'Obliques', pat: 'core', lvl: 1, needs: ['bands'],
    start: 'Anchor a band high and stand sideways to it, holding the handle with both hands.',
    steps: ['Pull the band diagonally down across your body.', 'Rotate your hips and torso together.', 'Return slowly.'],
    tech: 'Rotate through your whole trunk.', easy: null, hard: null });
  E('band_upright_row', 'Band Upright Row', { m: 'shoulders', sec: 'Traps', pat: 'pull', lvl: 1, needs: ['bands'], stress: ['shoulder'],
    start: 'Stand on a band holding the ends in front of your thighs.',
    steps: ['Pull the handles up to chest height.', 'Lead with your elbows.', 'Lower slowly.'],
    tech: 'Stop at chest height.', easy: null, hard: null });
  E('band_face_level_row', 'Band Face-Level Row', { m: 'back', sec: 'Rear shoulders', pat: 'pull', lvl: 1, needs: ['bands'],
    start: 'Anchor a band at chest height and hold the ends with arms forward.',
    steps: ['Pull the band toward your face with elbows high.', 'Squeeze your shoulder blades.', 'Return slowly.'],
    tech: 'Elbows stay above your wrists.', easy: null, hard: null });
  E('barbell_front_squat', 'Barbell Front Squat', { m: 'quads', sec: 'Glutes, core', pat: 'legs', lvl: 3, needs: ['barbell'], stress: ['knee','wrist'],
    start: 'Rest the bar on the front of your shoulders, elbows high, feet shoulder-width.',
    steps: ['Squat down keeping your torso upright.', 'Stay on your whole foot.', 'Drive up through your heels.'],
    tech: 'Needs good mobility. Start light.', easy: 'goblet_squat', hard: null });
  E('barbell_deadlift', 'Barbell Deadlift', { m: 'back', sec: 'Hamstrings, glutes, forearms', pat: 'legs', lvl: 3, needs: ['barbell'], stress: ['back'],
    start: 'Stand with the bar over your mid-foot, feet hip-width.',
    steps: ['Hinge and grip the bar just outside your legs.', 'Brace your core and push the floor away.', 'Stand tall, then lower the bar back down under control.'],
    tech: 'Keep the bar close and your back flat. Start light and learn the form.', easy: 'barbell_rdl', hard: null });
  E('barbell_hip_thrust', 'Barbell Hip Thrust', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', lvl: 2, needs: ['barbell','bench'],
    start: 'Sit on the floor with your upper back against a bench and the bar over your hips (use a pad).',
    steps: ['Drive through your heels to lift your hips.', 'Squeeze your glutes at the top.', 'Lower with control.'],
    tech: 'The best loaded glute exercise for most people.', easy: 'db_hip_thrust', hard: null });
  E('barbell_incline_press', 'Barbell Incline Press', { m: 'chest', sec: 'Front shoulders, triceps', pat: 'push', lvl: 2, needs: ['barbell','bench'], stress: ['shoulder'],
    start: 'Lie on an incline bench with your hands just wider than your shoulders.',
    steps: ['Lower the bar to your upper chest.', 'Press it back up over your shoulders.', 'Keep your feet planted.'],
    tech: 'Use a spotter or safety arms.', easy: 'barbell_bench_press', hard: null });
  E('barbell_close_grip_press', 'Close-Grip Bench Press', { m: 'triceps', sec: 'Chest, shoulders', pat: 'push', lvl: 2, needs: ['barbell','bench'], stress: ['wrist','elbow'],
    start: 'Lie on a bench and hold the bar with your hands about shoulder-width.',
    steps: ['Lower the bar to your lower chest with elbows tucked.', 'Press it up.', 'Keep your wrists straight.'],
    tech: 'A heavy triceps builder. Use a spotter.', easy: 'barbell_bench_press', hard: null });
  E('barbell_shrug', 'Barbell Shrug', { m: 'traps', sec: 'Forearms', pat: 'pull', lvl: 1, type: 'iso', needs: ['barbell'],
    start: 'Stand tall holding the bar in front of your thighs.',
    steps: ['Shrug your shoulders straight up.', 'Hold for a second.', 'Lower slowly.'],
    tech: 'Straight up and down. No rolling.', easy: null, hard: null });
  E('barbell_upright_row', 'Barbell Upright Row', { m: 'shoulders', sec: 'Traps, biceps', pat: 'pull', lvl: 2, needs: ['barbell'], stress: ['shoulder'],
    start: 'Stand holding the bar with a shoulder-width grip.',
    steps: ['Pull the bar up to chest height, elbows leading.', 'Pause.', 'Lower slowly.'],
    tech: 'Stop at chest height to protect your shoulders.', easy: null, hard: null });
  E('barbell_good_morning', 'Barbell Good Morning', { m: 'hamstrings', sec: 'Glutes, lower back', pat: 'legs', lvl: 3, needs: ['barbell'], stress: ['back'],
    start: 'Stand with the bar across your upper back, feet hip-width.',
    steps: ['Push your hips back with a flat back until you feel your hamstrings stretch.', 'Keep a soft knee.', 'Squeeze your glutes to stand.'],
    tech: 'Use a light weight and perfect form.', easy: 'band_good_morning', hard: null });
  E('barbell_lunge', 'Barbell Reverse Lunge', { m: 'quads', sec: 'Glutes', pat: 'legs', lvl: 2, needs: ['barbell'], stress: ['knee'],
    start: 'Stand tall with the bar across your upper back.',
    steps: ['Step back and lower your back knee toward the floor.', 'Push through the front heel to stand.', 'Alternate legs.'],
    tech: 'Stay tall and brace your core.', easy: 'reverse_lunge', hard: null });
  E('barbell_wrist_curl', 'Barbell Wrist Curl', { m: 'forearms', sec: '', pat: 'pull', lvl: 1, type: 'iso', needs: ['barbell'],
    start: 'Sit with your forearms on your thighs, palms up, wrists over your knees.',
    steps: ['Curl the bar with your wrists.', 'Lower slowly.', 'Keep your forearms still.'],
    tech: 'Light weight and high reps.', easy: null, hard: null });
  E('barbell_skullcrusher', 'Barbell Skull Crusher', { m: 'triceps', sec: '', pat: 'push', lvl: 2, type: 'iso', needs: ['barbell','bench'], stress: ['elbow'],
    start: 'Lie on a bench with the bar held over your chest.',
    steps: ['Bend your elbows to lower the bar toward your forehead.', 'Keep your upper arms still.', 'Extend your arms back up.'],
    tech: 'Use a spotter or an EZ-curl bar.', easy: null, hard: null });
  E('barbell_calf_raise', 'Barbell Calf Raise', { m: 'calves', sec: '', pat: 'legs', lvl: 1, type: 'iso', needs: ['barbell'],
    start: 'Stand with the bar across your upper back and the balls of your feet on a step.',
    steps: ['Rise as high as you can.', 'Pause at the top.', 'Lower slowly.'],
    tech: 'Full range, slow tempo.', easy: 'calf_raise', hard: null });
  E('barbell_pendlay_row', 'Pendlay Row', { m: 'back', sec: 'Rear shoulders, biceps', pat: 'pull', lvl: 3, needs: ['barbell'], stress: ['back'],
    start: 'Bar on the floor, torso parallel to the floor, flat back.',
    steps: ['Explosively row the bar to your lower chest.', 'Lower it to the floor.', 'Reset your back each rep.'],
    tech: 'Starts every rep from a dead stop. Strict form only.', easy: 'barbell_row', hard: null });
  E('barbell_reverse_curl', 'Reverse Barbell Curl', { m: 'forearms', sec: 'Biceps', pat: 'pull', lvl: 1, type: 'iso', needs: ['barbell'], stress: ['wrist'],
    start: 'Stand holding the bar with an overhand grip.',
    steps: ['Curl the bar up while keeping your palms down.', 'Hold for a second.', 'Lower slowly.'],
    tech: 'Light weight. Builds the forearms and the upper arm.', easy: null, hard: null });
  E('barbell_hang_clean_pull', 'Barbell High Pull', { m: 'shoulders', sec: 'Traps, hamstrings, glutes', pat: 'pull', lvl: 3, needs: ['barbell'], stress: ['back','shoulder'],
    start: 'Stand with the bar at mid-thigh, hands just outside your legs.',
    steps: ['Hinge slightly, then explode up through your hips.', 'Pull the bar up to chest height with your elbows high.', 'Lower it back to the thighs.'],
    tech: 'A power move. Start very light.', easy: null, hard: null });
  E('barbell_landmine_press', 'Landmine Press', { m: 'shoulders', sec: 'Chest, core', pat: 'push', lvl: 2, needs: ['barbell'], stress: ['shoulder'],
    start: 'Wedge one end of the bar in a corner and hold the other end at your shoulder.',
    steps: ['Press the bar up and forward.', 'Lower slowly.', 'Keep your core tight.'],
    tech: 'A shoulder-friendly press.', easy: null, hard: null });
  E('pec_deck', 'Pec Deck Fly', { m: 'chest', sec: 'Front shoulders', pat: 'push', lvl: 1, type: 'iso', needs: ['machines'], stress: ['shoulder'],
    start: 'Sit with your back flat against the pad and your arms on the handles at chest height.',
    steps: ['Bring the handles together in front of your chest.', 'Squeeze your chest.', 'Return slowly.'],
    tech: 'Do not let your shoulders roll forward.', easy: null, hard: null });
  E('reverse_pec_deck', 'Reverse Pec Deck', { m: 'shoulders', sec: 'Upper back', pat: 'pull', lvl: 1, type: 'iso', needs: ['machines'],
    start: 'Sit facing the pad with your arms out in front, handles at chest height.',
    steps: ['Pull the handles out and back.', 'Squeeze your shoulder blades.', 'Return slowly.'],
    tech: 'Keep your chest on the pad.', easy: null, hard: null });
  E('machine_lateral_raise', 'Machine Lateral Raise', { m: 'shoulders', sec: '', pat: 'push', lvl: 1, type: 'iso', needs: ['machines'],
    start: 'Sit with your arms against the pads.',
    steps: ['Raise your elbows out to shoulder height.', 'Pause.', 'Lower slowly.'],
    tech: 'The machine keeps your path steady.', easy: null, hard: null });
  E('machine_biceps_curl', 'Machine Biceps Curl', { m: 'biceps', sec: '', pat: 'pull', lvl: 1, type: 'iso', needs: ['machines'],
    start: 'Sit with your upper arms resting on the pad.',
    steps: ['Curl the handles up.', 'Squeeze at the top.', 'Lower slowly.'],
    tech: 'Keep your shoulders down.', easy: null, hard: null });
  E('machine_triceps_extension', 'Machine Triceps Extension', { m: 'triceps', sec: '', pat: 'push', lvl: 1, type: 'iso', needs: ['machines'],
    start: 'Sit with your upper arms on the pad, hands on the handles.',
    steps: ['Straighten your arms.', 'Squeeze your triceps.', 'Return slowly.'],
    tech: 'Keep your elbows steady.', easy: null, hard: null });
  E('seated_calf_raise_machine', 'Seated Calf Raise Machine', { m: 'calves', sec: 'Soleus', pat: 'legs', lvl: 1, type: 'iso', needs: ['machines'],
    start: 'Sit with your knees under the pad and the balls of your feet on the platform.',
    steps: ['Lift your heels as high as you can.', 'Pause at the top.', 'Lower to a full stretch.'],
    tech: 'Full range of motion on every rep.', easy: null, hard: null });
  E('standing_calf_raise_machine', 'Standing Calf Raise Machine', { m: 'calves', sec: '', pat: 'legs', lvl: 1, type: 'iso', needs: ['machines'],
    start: 'Stand with your shoulders under the pads and the balls of your feet on the platform.',
    steps: ['Rise as high as you can.', 'Pause at the top.', 'Lower to a full stretch.'],
    tech: 'Keep your knees almost straight.', easy: null, hard: null });
  E('hip_abduction_machine', 'Hip Abduction Machine', { m: 'glutes', sec: 'Outer hips', pat: 'legs', lvl: 1, type: 'iso', needs: ['machines'],
    start: 'Sit with the pads on the outside of your knees.',
    steps: ['Push your knees outward.', 'Hold for a second.', 'Return slowly.'],
    tech: 'Lean forward slightly to feel the glutes more.', easy: null, hard: null });
  E('hip_adduction_machine', 'Hip Adduction Machine', { m: 'quads', sec: 'Inner thighs', pat: 'legs', lvl: 1, type: 'iso', needs: ['machines'],
    start: 'Sit with the pads on the inside of your knees.',
    steps: ['Squeeze your legs together.', 'Hold for a second.', 'Return slowly.'],
    tech: 'Controlled movement, no slamming.', easy: null, hard: null });
  E('machine_ab_crunch', 'Machine Ab Crunch', { m: 'core', sec: '', pat: 'core', lvl: 1, type: 'iso', needs: ['machines'],
    start: 'Sit with the handles by your chest and your feet secured.',
    steps: ['Crunch forward, bringing your ribs toward your hips.', 'Squeeze your abs.', 'Return slowly.'],
    tech: 'Use your abs, not your arms.', easy: null, hard: null });
  E('machine_back_extension', 'Back Extension Machine', { m: 'back', sec: 'Glutes, hamstrings', pat: 'pull', lvl: 1, type: 'iso', needs: ['machines'], stress: ['back'],
    start: 'Set the pad so your hips are free to hinge, ankles secured.',
    steps: ['Lower your torso slowly.', 'Raise it until your body is in a straight line.', 'Do not over-arch.'],
    tech: 'Squeeze your glutes at the top.', easy: null, hard: null });
  E('assisted_pullup_machine', 'Assisted Pull-Up Machine', { m: 'back', sec: 'Biceps', pat: 'pull', lvl: 1, needs: ['machines'],
    start: 'Kneel or stand on the platform and grab the bars.',
    steps: ['Pull your chest to the bar.', 'Lower slowly to straight arms.', 'Reduce the assistance over time.'],
    tech: 'A great way to progress toward real pull-ups.', easy: null, hard: 'pullup' });
  E('hack_squat_machine', 'Hack Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', lvl: 2, needs: ['machines'], stress: ['knee'],
    start: 'Stand on the platform with your back against the pad.',
    steps: ['Lower until your thighs are parallel.', 'Push through your whole foot.', 'Stand without locking your knees.'],
    tech: 'Good heavy quad work with back support.', easy: null, hard: null });
  E('glute_kickback_machine', 'Glute Kickback Machine', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', lvl: 1, type: 'iso', needs: ['machines'],
    start: 'Stand facing the machine with the pad behind one heel.',
    steps: ['Press your leg back.', 'Squeeze your glute.', 'Return slowly.'],
    tech: 'No arching of the back.', easy: null, hard: null });
  E('seated_leg_curl', 'Seated Leg Curl', { m: 'hamstrings', sec: 'Calves', pat: 'legs', lvl: 1, type: 'iso', needs: ['machines'],
    start: 'Sit with the pad above your heels and the thigh pad secured.',
    steps: ['Curl your legs under you.', 'Squeeze at the bottom.', 'Return slowly.'],
    tech: 'Smooth reps, full range.', easy: null, hard: null });
  E('machine_incline_press', 'Incline Machine Press', { m: 'chest', sec: 'Shoulders, triceps', pat: 'push', lvl: 1, needs: ['machines'], stress: ['shoulder'],
    start: 'Sit with your back flat and the handles at upper chest height.',
    steps: ['Press the handles forward and up.', 'Pause.', 'Return slowly.'],
    tech: 'Keep your shoulder blades back.', easy: null, hard: null });
  E('t_bar_row', 'T-Bar Row', { m: 'back', sec: 'Biceps, rear shoulders', pat: 'pull', lvl: 2, needs: ['machines'], stress: ['back'],
    start: 'Straddle the bar and hinge forward with a flat back.',
    steps: ['Pull the handle toward your chest.', 'Squeeze your shoulder blades.', 'Lower slowly.'],
    tech: 'Keep your chest up.', easy: null, hard: null });
  E('cable_overhead_triceps', 'Cable Overhead Triceps Extension', { m: 'triceps', sec: '', pat: 'push', lvl: 1, type: 'iso', needs: ['cables'], stress: ['elbow'],
    start: 'Face away from a low cable pulley, holding the rope behind your head.',
    steps: ['Straighten your arms overhead.', 'Squeeze your triceps.', 'Return slowly.'],
    tech: 'Keep your elbows pointing forward.', easy: null, hard: null });
  E('cable_glute_kickback', 'Cable Glute Kickback', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', lvl: 1, type: 'iso', needs: ['cables'],
    start: 'Attach an ankle strap to a low pulley and face the machine.',
    steps: ['Push your leg straight back.', 'Squeeze your glute.', 'Return slowly.'],
    tech: 'Do not arch your lower back.', easy: null, hard: null });
  E('cable_woodchop', 'Cable Woodchop', { m: 'core', sec: 'Obliques', pat: 'core', lvl: 1, needs: ['cables'],
    start: 'Stand sideways to a high pulley and hold the handle with both hands.',
    steps: ['Pull the handle diagonally down across your body.', 'Rotate through your hips and torso.', 'Return slowly.'],
    tech: 'Keep your arms mostly straight.', easy: null, hard: null });
  E('cable_upright_row', 'Cable Upright Row', { m: 'shoulders', sec: 'Traps', pat: 'pull', lvl: 2, needs: ['cables'], stress: ['shoulder'],
    start: 'Stand facing a low pulley with a short bar.',
    steps: ['Pull the bar up to chest height.', 'Lead with your elbows.', 'Lower slowly.'],
    tech: 'Stop at chest height.', easy: null, hard: null });
  E('cable_shrug', 'Cable Shrug', { m: 'traps', sec: '', pat: 'pull', lvl: 1, type: 'iso', needs: ['cables'],
    start: 'Stand tall at a low pulley holding the bar in front of your thighs.',
    steps: ['Shrug straight up.', 'Hold for a second.', 'Lower slowly.'],
    tech: 'Keep your arms straight.', easy: null, hard: null });
  E('cable_rear_delt_fly', 'Cable Rear Delt Fly', { m: 'shoulders', sec: 'Upper back', pat: 'pull', lvl: 1, type: 'iso', needs: ['cables'],
    start: 'Stand between two high pulleys, holding the opposite handles with arms crossed.',
    steps: ['Pull your arms out and back.', 'Squeeze your shoulder blades.', 'Return slowly.'],
    tech: 'Keep a soft bend in your elbows.', easy: null, hard: null });
  E('cable_straight_arm_pulldown', 'Cable Straight-Arm Pulldown', { m: 'back', sec: 'Triceps', pat: 'pull', lvl: 1, type: 'iso', needs: ['cables'],
    start: 'Stand facing a high pulley holding a straight bar, arms straight.',
    steps: ['Pull the bar down to your thighs.', 'Squeeze your lats.', 'Return slowly.'],
    tech: 'Keep your arms straight and your ribs down.', easy: null, hard: null });
  E('cable_hammer_curl', 'Rope Hammer Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', lvl: 1, type: 'iso', needs: ['cables'],
    start: 'Stand facing a low pulley holding a rope, palms facing each other.',
    steps: ['Curl the rope up.', 'Squeeze at the top.', 'Lower slowly.'],
    tech: 'Keep your elbows pinned to your sides.', easy: null, hard: null });
  E('cable_reverse_curl', 'Cable Reverse Curl', { m: 'forearms', sec: 'Biceps', pat: 'pull', lvl: 1, type: 'iso', needs: ['cables'],
    start: 'Stand facing a low pulley with an overhand grip on a bar.',
    steps: ['Curl the bar up with palms down.', 'Hold for a second.', 'Lower slowly.'],
    tech: 'Light weight.', easy: null, hard: null });
  E('cable_chest_press', 'Cable Chest Press', { m: 'chest', sec: 'Shoulders, triceps', pat: 'push', lvl: 1, needs: ['cables'], stress: ['shoulder'],
    start: 'Stand in a split stance between two pulleys set at chest height.',
    steps: ['Press the handles forward until your arms are straight.', 'Squeeze your chest.', 'Return slowly.'],
    tech: 'Brace your core and stay tall.', easy: null, hard: null });
  E('cable_front_raise', 'Cable Front Raise', { m: 'shoulders', sec: 'Upper chest', pat: 'push', lvl: 1, type: 'iso', needs: ['cables'],
    start: 'Face away from a low pulley, handle between your legs.',
    steps: ['Raise your arm to shoulder height.', 'Lower slowly.', 'Switch arms.'],
    tech: 'Do not lean back.', easy: null, hard: null });
  E('cable_single_arm_pulldown', 'Single-Arm Cable Pulldown', { m: 'back', sec: 'Biceps', pat: 'pull', lvl: 1, needs: ['cables'],
    start: 'Kneel facing a high pulley holding one handle.',
    steps: ['Pull your elbow down to your side.', 'Squeeze your lat.', 'Return slowly.'],
    tech: 'Rotate slightly as you pull.', easy: null, hard: null });
  E('cable_y_raise', 'Cable Y Raise', { m: 'shoulders', sec: 'Upper traps', pat: 'pull', lvl: 1, type: 'iso', needs: ['cables'],
    start: 'Stand at a low pulley holding a handle in each hand.',
    steps: ['Raise your arms up and out in a Y.', 'Squeeze at the top.', 'Lower slowly.'],
    tech: 'Light weight.', easy: null, hard: null });
  E('cable_hip_abduction', 'Cable Hip Abduction', { m: 'glutes', sec: 'Outer hips', pat: 'legs', lvl: 1, type: 'iso', needs: ['cables'],
    start: 'Attach an ankle strap to a low pulley and stand sideways to it, holding on for balance.',
    steps: ['Lift your outside leg to the side.', 'Squeeze your glute.', 'Return slowly.'],
    tech: 'Keep your torso tall.', easy: null, hard: null });
  E('cable_leg_curl_standing', 'Standing Cable Leg Curl', { m: 'hamstrings', sec: 'Calves', pat: 'legs', lvl: 1, type: 'iso', needs: ['cables'],
    start: 'Attach an ankle strap to a low pulley and face the machine, holding on for balance.',
    steps: ['Curl your heel toward your glute.', 'Squeeze at the top.', 'Lower slowly.'],
    tech: 'Keep your thighs still.', easy: null, hard: null });


  /* ---------- BATCH 5: household load, low impact, extra bodyweight ---------- */
  E('backpack_squat', 'Backpack Squat', { m: 'quads', sec: 'Glutes, core', pat: 'legs', lvl: 1, stress: ['knee'],
    start: 'Pack a backpack with books or filled water bottles (start around 5 kg) and put it on with both straps. Stand with feet shoulder-width apart.',
    steps: ['Squat down until your thighs are parallel.', 'Keep your chest tall and the pack close to your back.', 'Drive up through your whole foot.'],
    tech: 'A free way to make squats heavier. Add books over time.', easy: 'bodyweight_squat', hard: 'pause_squat' });
  E('backpack_goblet_squat', 'Backpack Goblet Squat', { m: 'quads', sec: 'Glutes, core', pat: 'legs', lvl: 1, stress: ['knee'],
    start: 'Hug a loaded backpack to your chest by the top handle and the bottom, feet shoulder-width.',
    steps: ['Squat down between your knees.', 'Keep your elbows inside your knees.', 'Stand tall.'],
    tech: 'The weight in front helps you stay upright.', easy: 'bodyweight_squat', hard: null });
  E('backpack_lunge', 'Backpack Reverse Lunge', { m: 'quads', sec: 'Glutes', pat: 'legs', lvl: 1, stress: ['knee'],
    start: 'Pack a backpack with books or filled water bottles (start around 5 kg) and put it on with both straps. Stand tall.',
    steps: ['Step back into a lunge.', 'Lower your back knee toward the floor.', 'Push through the front foot to stand.'],
    tech: 'Keep your torso upright.', easy: 'reverse_lunge', hard: null });
  E('backpack_rdl', 'Backpack Romanian Deadlift', { m: 'hamstrings', sec: 'Glutes, lower back', pat: 'legs', lvl: 1, stress: ['back'],
    start: 'Hold a loaded backpack by the handle in front of your thighs.',
    steps: ['Push your hips back with a flat back, lowering the pack along your legs.', 'Feel the hamstring stretch.', 'Squeeze your glutes to stand.'],
    tech: 'Keep the pack close to your legs.', easy: null, hard: 'single_leg_rdl' });
  E('backpack_good_morning', 'Backpack Good Morning', { m: 'hamstrings', sec: 'Glutes', pat: 'legs', lvl: 1, stress: ['back'],
    start: 'Wear a loaded backpack, hands behind your head.',
    steps: ['Hinge forward with a flat back.', 'Stop when you feel a hamstring stretch.', 'Stand tall.'],
    tech: 'Hips go back, not knees forward.', easy: 'good_morning_bw', hard: null });
  E('backpack_hip_thrust', 'Backpack Hip Thrust', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', lvl: 1,
    start: 'Sit with your upper back on a couch or bed edge. Rest a loaded backpack on your hips.',
    steps: ['Drive through your heels to lift your hips.', 'Squeeze your glutes at the top.', 'Lower with control.'],
    tech: 'Hold the pack in place with both hands.', easy: 'glute_bridge', hard: 'single_leg_bridge' });
  E('backpack_calf_raise', 'Backpack Calf Raise', { m: 'calves', sec: '', pat: 'legs', lvl: 1, type: 'iso',
    start: 'Pack a backpack with books or filled water bottles (start around 5 kg) and put it on with both straps. Stand with the balls of your feet on a step.',
    steps: ['Rise as high as you can.', 'Pause at the top.', 'Lower below the step for a full stretch.'],
    tech: 'Hold a wall for balance.', easy: 'calf_raise', hard: null });
  E('backpack_floor_press', 'Backpack Floor Press', { m: 'chest', sec: 'Triceps, front shoulders', pat: 'push', lvl: 1, stress: ['shoulder'],
    start: 'Lie on your back holding a loaded backpack by its handles over your chest.',
    steps: ['Lower it to your chest.', 'Press it up until your arms are straight.', 'Keep your shoulder blades pinched.'],
    tech: 'A no-equipment bench press.', easy: 'pushup', hard: null });
  E('backpack_pushup', 'Weighted Push-Up', { m: 'chest', sec: 'Triceps, shoulders', pat: 'push', lvl: 2, stress: ['wrist'],
    start: 'Wear a loaded backpack and get into a push-up position.',
    steps: ['Lower your chest to the floor.', 'Press back up.', 'Keep your body straight.'],
    tech: 'Adds resistance once regular push-ups get easy.', easy: 'pushup', hard: null });
  E('backpack_overhead_press', 'Backpack Overhead Press', { m: 'shoulders', sec: 'Triceps', pat: 'push', lvl: 1, stress: ['shoulder'],
    start: 'Hold a loaded backpack at chest height by its handles.',
    steps: ['Press it overhead until your arms are straight.', 'Keep your ribs down.', 'Lower to your chest.'],
    tech: 'Brace your core and squeeze your glutes.', easy: 'pike_pushup', hard: null });
  E('backpack_front_raise', 'Backpack Front Raise', { m: 'shoulders', sec: 'Upper chest', pat: 'push', lvl: 1, type: 'iso', stress: ['shoulder'],
    start: 'Hold a loaded backpack by the handle with both hands in front of your thighs.',
    steps: ['Raise it to shoulder height with straight arms.', 'Pause.', 'Lower slowly.'],
    tech: 'Use a lighter pack than for presses.', easy: null, hard: null });
  E('backpack_row', 'Backpack Bent-Over Row', { m: 'back', sec: 'Biceps, rear shoulders', pat: 'pull', lvl: 1, stress: ['back'],
    start: 'Hold a loaded backpack by its handle, hinged forward with a flat back.',
    steps: ['Pull the pack to your belly.', 'Squeeze your shoulder blades.', 'Lower slowly.'],
    tech: 'Keep your back flat and head in line.', easy: null, hard: null });
  E('backpack_curl', 'Backpack Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', lvl: 1, type: 'iso',
    start: 'Hold a loaded backpack by its top handle with both hands at your thighs.',
    steps: ['Curl it up to your chest.', 'Squeeze at the top.', 'Lower slowly.'],
    tech: 'Elbows stay at your sides.', easy: 'self_resisted_curl', hard: null });
  E('backpack_overhead_triceps', 'Backpack Overhead Triceps Extension', { m: 'triceps', sec: '', pat: 'push', lvl: 1, type: 'iso', stress: ['elbow'],
    start: 'Hold a loaded backpack by the handle behind your head, elbows pointing up.',
    steps: ['Straighten your arms overhead.', 'Squeeze your triceps.', 'Lower slowly.'],
    tech: 'Keep your elbows pointing forward.', easy: 'self_resisted_triceps', hard: null });
  E('backpack_shrug', 'Backpack Shrug', { m: 'traps', sec: 'Forearms', pat: 'pull', lvl: 1, type: 'iso',
    start: 'Hold a loaded backpack by the handle at your side.',
    steps: ['Shrug your shoulders straight up.', 'Hold for a second.', 'Lower slowly.'],
    tech: 'Switch hands halfway.', easy: null, hard: null });
  E('backpack_farmer_carry', 'Backpack Carry', { m: 'forearms', sec: 'Traps, core', pat: 'pull', lvl: 1, type: 'iso', timed: true,
    start: 'Hold a heavy loaded backpack by its handle at your side.',
    steps: ['Walk with small steady steps.', 'Keep your shoulders level.', 'Switch hands halfway.'],
    tech: 'A grip workout that needs only a bag.', easy: null, hard: null });
  E('backpack_good_situp', 'Backpack Sit-Up', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 2,
    start: 'Lie on your back, feet anchored, holding a loaded backpack on your chest.',
    steps: ['Curl up to sitting.', 'Lower slowly.', 'Keep the pack against your chest.'],
    tech: 'Start with a light pack.', easy: 'situp', hard: null });
  E('backpack_russian_twist', 'Backpack Russian Twist', { m: 'core', sec: 'Obliques', pat: 'core', lvl: 1, type: 'iso',
    start: 'Sit with knees bent, leaning back, holding a loaded backpack at your chest.',
    steps: ['Rotate to one side.', 'Rotate to the other.', 'Keep your chest lifted.'],
    tech: 'Lift your feet for more challenge.', easy: 'russian_twist', hard: null });
  E('backpack_step_up', 'Backpack Step-Up', { m: 'quads', sec: 'Glutes', pat: 'legs', lvl: 1, needs: ['bench'], stress: ['knee'],
    start: 'Pack a backpack with books or filled water bottles (start around 5 kg) and put it on with both straps. Stand facing a bench or sturdy step.',
    steps: ['Step up and stand tall.', 'Step down with control.', 'Switch legs after the target reps.'],
    tech: 'Drive through the heel of the top foot.', easy: 'step_up', hard: null });
  E('sit_to_stand', 'Chair Sit-to-Stand', { m: 'quads', sec: 'Glutes', pat: 'legs', lvl: 1,
    start: 'Sit on the front of a sturdy chair, feet flat and hip-width.',
    steps: ['Lean slightly forward and stand up without using your hands.', 'Sit back down slowly.', 'Repeat.'],
    tech: 'A practical strength move. Use your hands at first if you need to.', easy: null, hard: 'bodyweight_squat' });
  E('box_squat_chair', 'Box Squat to Chair', { m: 'quads', sec: 'Glutes', pat: 'legs', lvl: 1, stress: ['knee'],
    start: 'Stand in front of a chair with feet shoulder-width apart.',
    steps: ['Sit back until you lightly touch the chair.', 'Do not drop onto it.', 'Stand up using your legs.'],
    tech: 'Teaches good depth and control.', easy: 'sit_to_stand', hard: 'bodyweight_squat' });
  E('seated_march', 'Seated March', { m: 'quads', sec: 'Hip flexors, core', pat: 'legs', lvl: 1, type: 'iso',
    start: 'Sit tall on a chair, hands on the sides of the seat.',
    steps: ['Lift one knee toward your chest.', 'Lower it and lift the other.', 'Keep a steady rhythm.'],
    tech: 'A low-impact way to warm up or to rest between harder moves.', easy: null, hard: 'high_knees' });
  E('seated_leg_extension_bw', 'Seated Knee Extension', { m: 'quads', sec: '', pat: 'legs', lvl: 1, type: 'iso',
    start: 'Sit tall on a chair with feet flat.',
    steps: ['Straighten one knee, lifting the foot out in front.', 'Hold for 2 seconds at the top.', 'Lower slowly.'],
    tech: 'Gentle quad work that is easy on the joints.', easy: null, hard: 'wall_sit' });
  E('standing_balance_hold', 'Single-Leg Balance', { m: 'calves', sec: 'Hips, ankles, core', pat: 'legs', lvl: 1, type: 'iso', timed: true,
    start: 'Stand next to a wall or chair for support.',
    steps: ['Lift one foot an inch off the floor.', 'Stand tall and balance.', 'Hold, then switch legs.'],
    tech: 'Close your eyes for a bigger challenge.', easy: null, hard: 'single_leg_calf_raise' });
  E('heel_to_toe_walk', 'Heel-to-Toe Walk', { m: 'calves', sec: 'Balance, core', pat: 'legs', lvl: 1, type: 'iso', timed: true,
    start: 'Stand tall with arms out to the sides.',
    steps: ['Walk in a straight line, placing one heel directly in front of the opposite toes.', 'Look ahead, not at your feet.', 'Walk for the target time.'],
    tech: 'Balance and coordination training.', easy: 'standing_balance_hold', hard: null });
  E('supported_calf_raise', 'Supported Calf Raise', { m: 'calves', sec: '', pat: 'legs', lvl: 1, type: 'iso',
    start: 'Stand holding a wall or chair, feet hip-width.',
    steps: ['Rise onto your toes.', 'Pause at the top.', 'Lower slowly.'],
    tech: 'Gentler than single-leg raises.', easy: null, hard: 'calf_raise' });
  E('march_in_place', 'March in Place', { m: 'quads', sec: 'Calves, heart rate', pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: 'Stand tall with arms bent.',
    steps: ['March in place, lifting your knees.', 'Swing your arms in rhythm.', 'Keep a steady pace.'],
    tech: 'A gentle cardio option.', easy: null, hard: 'high_knees' });
  E('step_touch', 'Step Touch', { m: 'glutes', sec: 'Calves, heart rate', pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: 'Stand with feet together.',
    steps: ['Step to one side, bring the other foot to meet it.', 'Step back the other way.', 'Swing your arms for more effort.'],
    tech: 'Low-impact cardio that you can do anywhere.', easy: null, hard: 'lateral_shuffle' });
  E('low_impact_jack', 'Low-Impact Jack', { m: 'shoulders', sec: 'Calves, heart rate', pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: 'Stand with feet together and arms by your sides.',
    steps: ['Step one foot out to the side while raising your arms overhead.', 'Step it back and lower your arms.', 'Alternate sides.'],
    tech: 'All the benefits of jumping jacks with no jumping.', easy: 'jumping_jack', hard: null });
  E('squat_punch', 'Squat and Punch', { m: 'quads', sec: 'Shoulders, core, heart rate', pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true, stress: ['knee'],
    start: 'Stand with feet shoulder-width apart, fists up.',
    steps: ['Squat down.', 'Stand up and throw a punch forward.', 'Alternate arms.'],
    tech: 'Keep your chest tall and your punches snappy.', easy: 'squat_hold', hard: null });
  E('half_burpee', 'Half Burpee', { m: 'quads', sec: 'Core, chest, heart rate', pat: 'legs', lvl: 1, cardio: true, stress: ['wrist'],
    start: 'Stand tall.',
    steps: ['Squat and put your hands on the floor.', 'Step your feet back to a plank.', 'Step back in and stand.'],
    tech: 'A lower-impact burpee with no push-up or jump.', easy: 'squat_thrust', hard: 'burpee' });
  E('crab_kick', 'Crab Kick', { m: 'glutes', sec: 'Core, triceps, heart rate', pat: 'core', lvl: 2, type: 'iso', timed: true, cardio: true, stress: ['wrist'],
    start: 'Sit with hands behind you and hips lifted.',
    steps: ['Kick one leg out in front.', 'Bring it back and kick the other.', 'Keep your hips high.'],
    tech: 'Fun and tiring.', easy: 'crab_walk', hard: null });
  E('sprint_in_place', 'Sprint in Place', { m: 'quads', sec: 'Calves, heart rate', pat: 'legs', lvl: 2, type: 'iso', timed: true, cardio: true,
    start: 'Stand tall with a slight forward lean.',
    steps: ['Run in place as fast as you can.', 'Pump your arms hard.', 'Stay on the balls of your feet.'],
    tech: 'Go all out for short bursts.', easy: 'high_knees', hard: null });
  E('ski_jump', 'Ski Jumps', { m: 'glutes', sec: 'Quads, calves', pat: 'legs', lvl: 2, type: 'iso', timed: true, cardio: true, stress: ['knee'],
    start: 'Stand with feet together and knees soft.',
    steps: ['Jump both feet to one side.', 'Jump to the other side.', 'Land softly and keep your hips low.'],
    tech: 'Like skater hops but with both feet together.', easy: 'lateral_hop', hard: null });
  E('plank_reach', 'Plank Reach', { m: 'core', sec: 'Shoulders, back', pat: 'core', lvl: 2, type: 'iso', stress: ['wrist'],
    start: 'High plank with feet wide.',
    steps: ['Reach one arm straight forward.', 'Hold for a second without rocking.', 'Switch arms.'],
    tech: 'A slower, harder cousin of shoulder taps.', easy: 'plank_shoulder_tap', hard: null });
  E('plank_leg_lift', 'Plank Leg Lift', { m: 'core', sec: 'Glutes, shoulders', pat: 'core', lvl: 2, type: 'iso', stress: ['wrist','shoulder'],
    start: 'Forearm plank, body straight.',
    steps: ['Lift one leg a few centimetres.', 'Hold for a second.', 'Switch legs.'],
    tech: 'Keep your hips level.', easy: 'plank', hard: null });
  E('side_plank_leg_lift', 'Side Plank Leg Lift', { m: 'core', sec: 'Glutes, obliques', pat: 'core', lvl: 3, type: 'iso', stress: ['wrist','shoulder'],
    start: 'Side plank on your forearm, feet stacked.',
    steps: ['Lift your top leg to hip height.', 'Lower it without touching the bottom leg.', 'Switch sides after the target reps.'],
    tech: 'Strong obliques and outer hips.', easy: 'side_plank', hard: null });
  E('thread_the_needle_plank', 'Side Plank Reach-Through', { m: 'core', sec: 'Obliques, shoulders', pat: 'core', lvl: 2, type: 'iso', stress: ['wrist','shoulder'],
    start: 'Side plank on your forearm with your top arm toward the ceiling.',
    steps: ['Reach your top arm under your body.', 'Rotate back to the ceiling.', 'Switch sides after the target reps.'],
    tech: 'Rotate through your ribs, not just your arm.', easy: 'side_plank', hard: null });
  E('reverse_plank_leg_lift', 'Reverse Plank Leg Lift', { m: 'glutes', sec: 'Hamstrings, core', pat: 'core', lvl: 2, type: 'iso', stress: ['wrist','shoulder'],
    start: 'Reverse plank position, hips lifted.',
    steps: ['Lift one leg up.', 'Lower it.', 'Alternate legs without dropping your hips.'],
    tech: 'Strong glutes and shoulders.', easy: 'reverse_plank', hard: null });
  E('seated_knee_tuck', 'Seated Knee Tuck', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 1, type: 'iso',
    start: 'Sit on the floor, hands behind you, legs straight and lifted slightly.',
    steps: ['Pull your knees toward your chest.', 'Straighten your legs again without touching the floor.', 'Lean back as you extend.'],
    tech: 'Keep your chest tall and your core braced.', easy: 'reverse_crunch', hard: null });
  E('jackknife_situp', 'Jackknife Sit-Up', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 3,
    start: 'Lie flat with arms overhead and legs straight.',
    steps: ['Sit up and bring your knees in at the same time.', 'Hug your shins.', 'Lower back with control.'],
    tech: 'Time your hands and knees together.', easy: 'v_up', hard: null });
  E('lying_hip_raise', 'Vertical Hip Raise', { m: 'core', sec: 'Lower abs', pat: 'core', lvl: 2, type: 'iso',
    start: 'Lie on your back with legs straight up, hands by your sides.',
    steps: ['Lift your hips straight up toward the ceiling.', 'Squeeze your abs.', 'Lower slowly.'],
    tech: 'Do not swing your legs.', easy: 'leg_raise', hard: 'v_up' });
  E('sit_up_twist', 'Twisting Sit-Up', { m: 'core', sec: 'Obliques', pat: 'core', lvl: 2,
    start: 'Lie on your back, knees bent, hands behind your head.',
    steps: ['Sit up and twist your elbow to the opposite knee.', 'Lower with control.', 'Alternate sides.'],
    tech: 'A big range of motion for the obliques.', easy: 'cross_crunch', hard: null });
  E('bear_plank_tap', 'Bear Plank Toe Tap', { m: 'core', sec: 'Shoulders, quads', pat: 'core', lvl: 2, type: 'iso', stress: ['wrist'],
    start: 'Hold a bear position with knees hovering.',
    steps: ['Lift one foot and tap it out to the side.', 'Return and switch.', 'Keep your hips low.'],
    tech: 'Do not let your hips rise.', easy: 'bear_hold', hard: null });
  E('pike_crunch', 'Pike Crunch', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 3, type: 'iso', stress: ['wrist'],
    start: 'High plank with your feet on a towel on a smooth floor.',
    steps: ['Slide your feet toward your hands, lifting your hips high.', 'Slide back to the plank.', 'Keep your legs straight.'],
    tech: 'Very demanding. Do it slowly.', easy: 'plank', hard: 'pike_hold' });
  E('prone_row_squeeze', 'Prone Row', { m: 'back', sec: 'Rear shoulders', pat: 'pull', lvl: 1, type: 'iso',
    start: 'Lie face down with arms stretched in front.',
    steps: ['Pull your elbows back toward your hips as if rowing.', 'Squeeze your shoulder blades.', 'Reach forward again.'],
    tech: 'Slow and controlled.', easy: 'prone_lat_pulldown', hard: null });
  E('bent_over_reverse_fly_bw', 'Bent-Over Reverse Fly', { m: 'shoulders', sec: 'Upper back', pat: 'pull', lvl: 1, type: 'iso', stress: ['back'],
    start: 'Hinge forward with a flat back and arms hanging.',
    steps: ['Raise your arms out to the sides.', 'Squeeze your shoulder blades.', 'Lower slowly.'],
    tech: 'Try it with water bottles when it is easy.', easy: null, hard: null });
  E('back_widow', 'Cobra Pulse Back Widow', { m: 'back', sec: 'Rear shoulders, glutes', pat: 'pull', lvl: 1, type: 'iso',
    start: 'Lie face down with hands by your head.',
    steps: ['Lift your chest and squeeze your shoulder blades.', 'Pulse your arms out to a T and back.', 'Lower slowly.'],
    tech: 'A great posture builder.', easy: 'prone_w_raise', hard: null });
  E('arm_circles', 'Arm Circles', { m: 'shoulders', sec: 'Upper back', pat: 'push', lvl: 1, type: 'iso', timed: true,
    start: 'Stand tall with arms out to your sides at shoulder height.',
    steps: ['Make small circles with your arms.', 'Go forward for half the time and backward for the rest.', 'Keep your shoulders relaxed.'],
    tech: 'A simple shoulder endurance and warm-up move.', easy: null, hard: 'scap_pushup' });
  E('wall_slide_press', 'Wall Slide', { m: 'shoulders', sec: 'Upper back, serratus', pat: 'push', lvl: 1, type: 'iso',
    start: 'Stand with forearms on a wall, elbows at shoulder height.',
    steps: ['Slide your forearms up the wall as you lean in.', 'Reach as high as you can.', 'Slide back down.'],
    tech: 'A shoulder blade control move.', easy: 'wall_angel', hard: null });
  E('sphinx_pushup', 'Sphinx Push-Up', { m: 'triceps', sec: 'Shoulders', pat: 'push', lvl: 2, stress: ['wrist','elbow'],
    start: 'Forearm plank, body straight.',
    steps: ['Press up onto your hands, straightening your arms.', 'Lower back to your forearms.', 'Keep your hips from sagging.'],
    tech: 'A close cousin of a skull crusher, with no equipment.', easy: 'plank_up_down', hard: null });
  E('side_to_side_pushup', 'Side-to-Side Push-Up', { m: 'chest', sec: 'Triceps, core', pat: 'push', lvl: 2, stress: ['wrist'],
    start: 'Wide push-up position.',
    steps: ['Lower toward your right hand.', 'Press up and shift to the left hand.', 'Alternate sides.'],
    tech: 'One arm works harder on each rep.', easy: 'wide_pushup', hard: 'archer_pushup' });
  E('walkout_pushup', 'Walkout Push-Up', { m: 'chest', sec: 'Shoulders, hamstrings, core', pat: 'push', lvl: 2, stress: ['wrist'],
    start: 'Stand tall.',
    steps: ['Fold forward and walk your hands out to a plank.', 'Do a push-up.', 'Walk your hands back to your feet and stand.'],
    tech: 'A flowing full-body combination.', easy: 'inchworm', hard: null });
  E('single_arm_wall_pushup', 'One-Arm Wall Push-Up', { m: 'chest', sec: 'Triceps, core', pat: 'push', lvl: 3, stress: ['wrist','shoulder'],
    start: 'Stand a stride from a wall with one hand on it, other hand behind your back.',
    steps: ['Lower your chest toward the wall.', 'Press back.', 'Switch arms.'],
    tech: 'Move your feet closer to the wall if it is too hard.', easy: 'wall_pushup', hard: null });
  E('pushup_plank_jack', 'Plank Jack Push-Up', { m: 'chest', sec: 'Core, shoulders', pat: 'push', lvl: 3, stress: ['wrist'],
    start: 'High plank, feet together.',
    steps: ['Do one push-up.', 'Jump your feet apart and back together.', 'Repeat.'],
    tech: 'Hard cardio with strength.', easy: 'plank_jack', hard: null });
  E('glute_bridge_kick', 'Bridge Kickback', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', lvl: 2, type: 'iso',
    start: 'Lie on your back in a bridge.',
    steps: ['Lift one knee to your chest.', 'Kick the foot up toward the ceiling.', 'Lower it and repeat on the other side.'],
    tech: 'Keep your hips level.', easy: 'bridge_march', hard: null });
  E('hip_airplane', 'Hip Airplane', { m: 'glutes', sec: 'Balance, hip stability', pat: 'legs', lvl: 3, type: 'iso', stress: ['back'],
    start: 'Stand on one leg holding a wall for balance.',
    steps: ['Hinge forward and rotate your hips open and closed.', 'Keep your standing knee soft.', 'Switch legs.'],
    tech: 'A balance and control move.', easy: 'single_leg_rdl', hard: null });
  E('sissy_squat_assisted', 'Assisted Sissy Squat', { m: 'quads', sec: '', pat: 'legs', lvl: 3, stress: ['knee'],
    start: 'Hold a wall or post and stand on the balls of your feet.',
    steps: ['Lean back and bend your knees forward and down.', 'Lower as far as is comfortable.', 'Pull yourself back up with your thighs.'],
    tech: 'Advanced quad work. Go carefully.', easy: 'spanish_squat_bw', hard: null });
  E('pop_squat', 'Pop Squat', { m: 'quads', sec: 'Glutes, calves', pat: 'legs', lvl: 2, cardio: true, stress: ['knee'],
    start: 'Stand with feet together.',
    steps: ['Jump your feet out wide into a squat.', 'Jump them back in.', 'Stay low and keep going.'],
    tech: 'Quick and fun leg burner.', easy: 'jump_squat', hard: null });
  E('squat_to_kick', 'Squat to Front Kick', { m: 'quads', sec: 'Hamstrings, core', pat: 'legs', lvl: 1, type: 'iso', stress: ['knee'],
    start: 'Stand with feet shoulder-width apart.',
    steps: ['Squat down.', 'Stand and kick one leg forward.', 'Alternate legs.'],
    tech: 'Keep your chest tall.', easy: 'bodyweight_squat', hard: null });
  E('walking_rdl_bw', 'Walking RDL', { m: 'hamstrings', sec: 'Glutes, balance', pat: 'legs', lvl: 2, stress: ['back'],
    start: 'Stand tall with hands on your hips.',
    steps: ['Hinge forward, lifting one leg behind you.', 'Return and step forward.', 'Alternate legs as you walk.'],
    tech: 'Slow and controlled.', easy: 'good_morning_bw', hard: 'single_leg_rdl' });
  E('wall_hip_hinge', 'Wall Hip Hinge', { m: 'hamstrings', sec: 'Glutes', pat: 'legs', lvl: 1, stress: ['back'],
    start: 'Stand with your back to a wall, heels one foot away.',
    steps: ['Push your hips back until they touch the wall.', 'Keep a flat back and soft knees.', 'Squeeze your glutes to stand.'],
    tech: 'The easiest way to learn a hip hinge.', easy: null, hard: 'good_morning_bw' });
  E('isometric_lunge_pulse', 'Lunge Pulse', { m: 'quads', sec: 'Glutes', pat: 'legs', lvl: 2, stress: ['knee'],
    start: 'Take a long step forward into a lunge, stay low.',
    steps: ['Pulse up and down a few centimetres.', 'Keep your weight in your front heel.', 'Switch legs after the target reps.'],
    tech: 'Burns fast. Stay low.', easy: 'static_lunge_hold', hard: null });
  E('skater_squat_bw', 'Skater Squat', { m: 'quads', sec: 'Glutes, balance', pat: 'legs', lvl: 3, stress: ['knee'],
    start: 'Stand on one leg, other leg bent behind you.',
    steps: ['Lower into a one-leg squat, back knee toward the floor.', 'Reach your arms forward.', 'Stand back up.'],
    tech: 'Balance and strength together. Hold a wall if needed.', easy: 'split_squat', hard: 'pistol_squat' });
  E('cyclist_squat_bw', 'Close-Stance Squat', { m: 'quads', sec: '', pat: 'legs', lvl: 1, stress: ['knee'],
    start: 'Stand with feet close together and heels slightly raised on a book.',
    steps: ['Squat down with your knees tracking forward.', 'Keep your chest tall.', 'Stand up.'],
    tech: 'Focuses on the front of the thigh.', easy: 'spanish_squat_bw', hard: null });

  /* ---------- BATCH 6: more bodyweight ---------- */
  E('explosive_pushup', 'Explosive Push-Up', { m: 'chest', sec: 'Triceps, shoulders', pat: 'push', lvl: 3, stress: ['wrist', 'shoulder'],
    start: "Start in a push-up position with a rigid body.",
    steps: ["Lower your chest under control.", "Push up hard so your hands leave the floor.", "Land softly with bent elbows and repeat."],
    tech: "Stay tight like a plank. Stop if your wrists or shoulders complain.", easy: "pushup", hard: "clap_pushup" });
  E('pushup_shoulder_tap', 'Push-Up to Shoulder Tap', { m: 'chest', sec: 'Core, shoulders', pat: 'push', lvl: 2, stress: ['wrist'],
    start: "Start in a push-up position, feet slightly wider than usual.",
    steps: ["Do one push-up.", "At the top, tap one shoulder with the opposite hand.", "Place the hand back without letting your hips swing.", "Do the next push-up and tap the other side."],
    tech: "Wide feet keep you steady. Hips stay level.", easy: "pushup", hard: null });
  E('wide_incline_pushup', 'Wide Incline Push-Up', { m: 'chest', sec: 'Front shoulders', pat: 'push', lvl: 1, stress: ['wrist'],
    start: "Hands wide on a sturdy table, counter or wall-height surface, body straight.",
    steps: ["Lower your chest to the surface.", "Keep your elbows about 45 degrees from your body.", "Press back up."],
    tech: "The higher the surface, the easier it is.", easy: "wall_pushup", hard: "pushup" });
  E('incline_diamond_pushup', 'Incline Diamond Push-Up', { m: 'triceps', sec: 'Chest', pat: 'push', lvl: 1, stress: ['wrist', 'elbow'],
    start: "Make a diamond with your hands on a sturdy raised surface, body straight.",
    steps: ["Lower your chest toward your hands.", "Keep elbows close to your ribs.", "Press back up."],
    tech: "A softer start to the diamond push-up.", easy: "wall_triceps_extension", hard: "diamond_pushup" });
  E('knee_diamond_pushup', 'Knee Diamond Push-Up', { m: 'triceps', sec: 'Chest', pat: 'push', lvl: 1, stress: ['wrist', 'elbow'],
    start: "Kneel with your hands together under your chest in a diamond shape.",
    steps: ["Keep a straight line from head to knees.", "Lower your chest to your hands.", "Press back up."],
    tech: "Do not let your hips pike up.", easy: "incline_diamond_pushup", hard: "diamond_pushup" });
  E('offset_pushup', 'Offset Push-Up', { m: 'chest', sec: 'Core, triceps', pat: 'push', lvl: 2, stress: ['wrist'],
    start: "Start in a push-up position with one hand about a palm forward of the other.",
    steps: ["Lower your chest between your hands.", "Press up.", "Switch hand positions halfway through the set."],
    tech: "Work both sides the same amount.", easy: "pushup", hard: "archer_pushup" });
  E('pike_pushup_wide', 'Wide Pike Push-Up', { m: 'shoulders', sec: 'Triceps, upper chest', pat: 'push', lvl: 2, stress: ['wrist', 'shoulder'],
    start: "Start in a pike position, hips high, hands wider than shoulders.",
    steps: ["Bend your elbows and lower your head toward the floor between your hands.", "Press back up."],
    tech: "Keep your hips high. Move slowly.", easy: "pike_pushup", hard: "elevated_pike_pushup" });
  E('kneeling_pike_pushup', 'Kneeling Pike Push-Up', { m: 'shoulders', sec: 'Triceps', pat: 'push', lvl: 1, stress: ['wrist', 'shoulder'],
    start: "Kneel, hips high, hands on the floor in front of your knees.",
    steps: ["Lower the top of your head toward the floor.", "Press back up."],
    tech: "Easier entry to pike push-ups.", easy: "wall_pushup", hard: "pike_pushup" });
  E('bw_triceps_extension', 'Bodyweight Triceps Extension', { m: 'triceps', sec: 'Shoulders', pat: 'push', lvl: 2, needs: ['bench'], stress: ['elbow', 'wrist'],
    start: "Place your hands on the edge of a sturdy table or bench and walk your feet back into a slant.",
    steps: ["Bend your elbows so your forehead moves toward your hands.", "Straighten your arms to come back up."],
    tech: "Keep your elbows pointing forward. Lower slowly.", easy: "wall_triceps_extension", hard: "close_grip_pushup" });
  E('jump_squat_180', 'Rotational Jump Squat', { m: 'quads', sec: 'Glutes, calves', pat: 'legs', lvl: 3, cardio: true, stress: ['knee'],
    start: "Stand with feet shoulder-width apart.",
    steps: ["Squat down.", "Jump and turn 180 degrees in the air.", "Land softly in a squat, then jump back."],
    tech: "Land quietly with soft knees. Clear the space first.", easy: "jump_squat", hard: null });
  E('narrow_squat', 'Narrow Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', lvl: 1, stress: ['knee'],
    start: "Stand with feet about hip-width, toes slightly out.",
    steps: ["Sit your hips back and down.", "Keep knees in line with your toes.", "Stand up."],
    tech: "A little more thigh work than a wide squat.", easy: "bodyweight_squat", hard: "pause_squat" });
  E('sumo_squat_pulse', 'Sumo Squat Pulse', { m: 'glutes', sec: 'Inner thighs, quads', pat: 'legs', lvl: 1, stress: ['knee'],
    start: "Stand with feet wide and toes turned out.",
    steps: ["Lower into a deep squat.", "Pulse up and down a few centimetres.", "Stand up after the target reps."],
    tech: "Push your knees out over your toes.", easy: "sumo_squat", hard: null });
  E('curtsy_lunge_pulse', 'Curtsy Lunge Pulse', { m: 'glutes', sec: 'Quads, inner thighs', pat: 'legs', lvl: 2, stress: ['knee'],
    start: "Stand tall, feet hip-width.",
    steps: ["Step one leg behind and across, and lower into a curtsy lunge.", "Pulse up and down a few times.", "Stand and switch sides."],
    tech: "Keep your hips square and chest tall.", easy: "curtsy_lunge", hard: null });
  E('reverse_lunge_balance', 'Reverse Lunge to Balance', { m: 'glutes', sec: 'Quads, balance', pat: 'legs', lvl: 2, stress: ['knee'],
    start: "Stand tall with hands on your hips.",
    steps: ["Step back into a reverse lunge.", "Drive through the front heel and lift the back knee to hip height.", "Hold for a second, then repeat."],
    tech: "Slow and steady. Touch a wall for balance if needed.", easy: "reverse_lunge", hard: "single_leg_rdl" });
  E('step_down_chair', 'Step-Down', { m: 'quads', sec: 'Glutes', pat: 'legs', lvl: 1, needs: ['bench'], stress: ['knee'],
    start: "Stand on a sturdy step or low bench.",
    steps: ["Slowly lower one heel toward the floor.", "Tap and stand back up with the working leg."],
    tech: "The slow lowering does the work. Do not let your knee cave in.", easy: "sit_to_stand", hard: "pistol_squat" });
  E('single_leg_chair_squat', 'Single-Leg Chair Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', lvl: 2, needs: ['bench'], stress: ['knee'],
    start: "Stand in front of a chair or bench on one leg.",
    steps: ["Lower yourself slowly until you lightly touch the seat.", "Stand back up without pushing off the seat."],
    tech: "Keep the other leg out in front.", easy: "box_squat_chair", hard: "pistol_squat" });
  E('wall_sit_march', 'Wall Sit March', { m: 'quads', sec: 'Core, hip flexors', pat: 'legs', lvl: 2, type: 'iso', timed: true, stress: ['knee'],
    start: "Sit against a wall with thighs parallel to the floor.",
    steps: ["Lift one foot a few centimetres, then the other.", "Keep your back flat on the wall."],
    tech: "Keep the knees at 90 degrees.", easy: "wall_sit", hard: null });
  E('wall_sit_calf_raise', 'Wall Sit Calf Raise', { m: 'calves', sec: 'Quads', pat: 'legs', lvl: 2, type: 'iso', timed: true, stress: ['knee'],
    start: "Sit against a wall with thighs parallel to the floor.",
    steps: ["Rise onto your toes.", "Lower your heels softly.", "Keep your back on the wall."],
    tech: "Your thighs burn too. Breathe steadily.", easy: "wall_sit", hard: null });
  E('single_leg_bridge_hold', 'Single-Leg Bridge Hold', { m: 'glutes', sec: 'Hamstrings, core', pat: 'legs', lvl: 2, type: 'iso', timed: true,
    start: "Lie on your back, knees bent, one foot lifted off the floor.",
    steps: ["Drive through the planted heel and lift your hips.", "Hold with your hips level.", "Switch legs."],
    tech: "Do not let your hips twist.", easy: "glute_bridge_hold", hard: "single_leg_bridge" });
  E('staggered_squat', 'Staggered Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', lvl: 1, stress: ['knee'],
    start: "Stand with one foot a half step ahead of the other.",
    steps: ["Squat down, keeping most of the weight on the front leg.", "Stand up.", "Switch the stagger halfway."],
    tech: "A bridge between squats and split squats.", easy: "bodyweight_squat", hard: "split_squat" });
  E('side_lunge_balance', 'Side Lunge to Balance', { m: 'glutes', sec: 'Quads, inner thighs', pat: 'legs', lvl: 2, stress: ['knee'],
    start: "Stand tall with feet together.",
    steps: ["Step wide to the side and sit into the lunge.", "Push back and lift the knee of the stepping leg.", "Hold briefly, then repeat."],
    tech: "Keep the planted knee in line with the toes.", easy: "lateral_lunge", hard: null });
  E('tempo_lunge', 'Slow-Tempo Reverse Lunge', { m: 'quads', sec: 'Glutes', pat: 'legs', lvl: 2, stress: ['knee'],
    start: "Stand tall with hands on your hips.",
    steps: ["Lower for 3 seconds into a reverse lunge.", "Pause at the bottom.", "Stand up powerfully."],
    tech: "Slowing down makes bodyweight hard.", easy: "reverse_lunge", hard: null });
  E('wide_glute_bridge', 'Wide-Stance Glute Bridge', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', lvl: 1,
    start: "Lie on your back with feet wider than hip-width.",
    steps: ["Drive through your heels and lift your hips.", "Squeeze your glutes at the top.", "Lower slowly."],
    tech: "Do not arch your lower back.", easy: "glute_bridge", hard: "single_leg_bridge" });
  E('single_leg_calf_hold', 'Single-Leg Calf Hold', { m: 'calves', sec: 'Ankles', pat: 'legs', lvl: 1, type: 'iso', timed: true,
    start: "Stand on one leg near a wall for balance.",
    steps: ["Rise up on your toes.", "Hold the top position.", "Lower slowly after the time."],
    tech: "Pause at the top to build ankle strength.", easy: "calf_raise", hard: "single_leg_calf_raise" });
  E('heel_elevated_squat', 'Heels-Elevated Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', lvl: 1, stress: ['knee'],
    start: "Place your heels on a thick book or low plate, feet shoulder-width.",
    steps: ["Squat down with an upright torso.", "Push your knees forward over your toes.", "Stand up."],
    tech: "Great for people whose heels lift in a normal squat.", easy: "bodyweight_squat", hard: "pause_squat" });
  E('lateral_bound', 'Lateral Bound', { m: 'glutes', sec: 'Quads, calves', pat: 'legs', lvl: 3, cardio: true, stress: ['knee'],
    start: "Stand on one leg with a soft knee.",
    steps: ["Push off sideways to the other leg.", "Land softly and hold for a second.", "Bound back."],
    tech: "Stick the landing before the next jump.", easy: "lateral_hop", hard: null });
  E('squat_jack', 'Squat Jacks', { m: 'quads', sec: 'Glutes, heart rate', pat: 'legs', lvl: 2, type: 'iso', timed: true, cardio: true, stress: ['knee'],
    start: "Stand with feet together and hands at your chest.",
    steps: ["Jump your feet wide and drop into a squat.", "Jump back to together.", "Repeat at a steady pace."],
    tech: "Land softly. Keep your chest tall.", easy: "jumping_jack", hard: null });
  E('step_up_knee_drive', 'Step-Up with Knee Drive', { m: 'quads', sec: 'Glutes, core', pat: 'legs', lvl: 1, needs: ['bench'], stress: ['knee'],
    start: "Stand in front of a sturdy step.",
    steps: ["Step up and drive the other knee to hip height.", "Step down with control.", "Switch legs halfway."],
    tech: "Push through the whole foot on the step.", easy: "step_up", hard: null });
  E('leg_lower_hold', 'Lying Leg Lower', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 2,
    start: "Lie on your back with legs straight up.",
    steps: ["Press your lower back into the floor.", "Slowly lower your legs toward the floor.", "Stop before your back lifts and raise them again."],
    tech: "Bend the knees if your back arches.", easy: "dead_bug", hard: "leg_raise" });
  E('plank_knee_to_elbow', 'Plank Knee to Elbow', { m: 'core', sec: 'Obliques, shoulders', pat: 'core', lvl: 2, type: 'iso', timed: true, stress: ['wrist'],
    start: "Start in a high plank.",
    steps: ["Bring one knee toward the same-side elbow.", "Return and switch sides.", "Keep your hips low and steady."],
    tech: "Slow and controlled beats fast.", easy: "plank", hard: "mountain_climber" });
  E('side_plank_rotation', 'Side Plank Rotation', { m: 'core', sec: 'Obliques, shoulders', pat: 'core', lvl: 2, stress: ['shoulder'],
    start: "Start in a side plank, top arm reaching up.",
    steps: ["Thread the top arm under your body.", "Rotate back and reach up.", "Switch sides after the set."],
    tech: "Keep your hips high.", easy: "side_plank", hard: null });
  E('hollow_flutter', 'Hollow Flutter Kicks', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 3, type: 'iso', timed: true,
    start: "Lie in a hollow body position with lower back pressed down.",
    steps: ["Lift shoulders and legs a few centimetres.", "Flutter your legs up and down in small kicks."],
    tech: "If your back arches, raise your legs.", easy: "flutter_kick", hard: "hollow_rock" });
  E('reach_situp', 'Reach Sit-Up', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 1,
    start: "Lie on your back, knees bent, arms overhead.",
    steps: ["Roll up slowly, reaching toward your toes.", "Lower back down with control."],
    tech: "Do not yank your neck.", easy: "crunch", hard: "situp" });
  E('tuck_crunch', 'Tuck Crunch', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 1,
    start: "Sit leaning back with knees bent and hands behind you.",
    steps: ["Pull your knees toward your chest as you curl forward.", "Extend your legs without touching the floor."],
    tech: "Keep your chest lifted.", easy: "crunch", hard: "v_up" });
  E('heel_slide_dead_bug', 'Heel-Slide Dead Bug', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 1, type: 'iso',
    start: "Lie on your back, knees bent, feet flat.",
    steps: ["Slide one heel away along the floor.", "Bring it back and switch.", "Keep your lower back flat."],
    tech: "The easiest dead bug.", easy: null, hard: "dead_bug" });
  E('oblique_v_up', 'Oblique V-Up', { m: 'core', sec: 'Obliques', pat: 'core', lvl: 3,
    start: "Lie on your back, arms overhead.",
    steps: ["Lift your legs and arms to one side.", "Lower and switch sides."],
    tech: "Move slowly. Do not swing.", easy: "v_up", hard: null });
  E('plank_walkout', 'Plank Walk-Out', { m: 'core', sec: 'Shoulders, hamstrings', pat: 'core', lvl: 2, stress: ['wrist'],
    start: "Stand tall with feet hip-width.",
    steps: ["Hinge and walk your hands out to a plank.", "Hold for a second.", "Walk back and stand."],
    tech: "Soften your knees if your hamstrings are tight.", easy: "inchworm", hard: null });
  E('mountain_climber_slow', 'Slow Mountain Climber', { m: 'core', sec: 'Shoulders, hip flexors', pat: 'core', lvl: 2, type: 'iso', timed: true, stress: ['wrist'],
    start: "Start in a high plank.",
    steps: ["Bring one knee toward your chest slowly.", "Pause for a second.", "Switch legs."],
    tech: "Slow motion makes it a core exercise.", easy: "plank", hard: "mountain_climber" });
  E('supine_toe_tap', 'Supine Toe Tap', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 1, type: 'iso',
    start: "Lie on your back with knees bent over your hips.",
    steps: ["Lower one foot to tap the floor.", "Return and switch.", "Keep your lower back pressed down."],
    tech: "A gentle core builder.", easy: "heel_slide_dead_bug", hard: "dead_bug" });
  E('long_lever_crunch', 'Long-Lever Crunch', { m: 'core', sec: 'Hip flexors', pat: 'core', lvl: 2,
    start: "Lie on your back, arms straight overhead.",
    steps: ["Curl your shoulders off the floor with your arms staying overhead.", "Lower slowly."],
    tech: "Harder because of the long arms.", easy: "crunch", hard: "situp" });
  E('plank_rock', 'Plank Rocks', { m: 'core', sec: 'Shoulders', pat: 'core', lvl: 2, type: 'iso', timed: true,
    start: "Start in a forearm plank.",
    steps: ["Rock forward so your shoulders pass your elbows.", "Rock back.", "Keep a straight body."],
    tech: "Small movements are enough.", easy: "plank", hard: null });
  E('prone_i_raise', 'Prone I Raise', { m: 'back', sec: 'Rear shoulders', pat: 'pull', lvl: 1,
    start: "Lie face down, arms straight overhead, forehead lightly on the floor.",
    steps: ["Lift your arms and chest slightly.", "Squeeze your shoulder blades.", "Lower slowly."],
    tech: "Look at the floor. Do not crane your neck.", easy: null, hard: "prone_y_raise" });
  E('cobra_lift', 'Cobra Lift', { m: 'back', sec: 'Glutes', pat: 'pull', lvl: 1, stress: ['back'],
    start: "Lie face down, hands beside your chest.",
    steps: ["Lift your chest off the floor using your back muscles.", "Pull your shoulders back.", "Lower slowly."],
    tech: "Use your back, not your hands.", easy: null, hard: "superman" });
  E('doorframe_row', 'Doorframe Row', { m: 'back', sec: 'Biceps', pat: 'pull', lvl: 1, stress: ['elbow'],
    start: "Hold both sides of a sturdy door frame, feet near the door, leaning back.",
    steps: ["Pull your chest toward the door frame.", "Squeeze your shoulder blades.", "Lean back and repeat."],
    tech: "Make sure the door frame is solid and stands still.", easy: null, hard: "table_row" });
  E('table_row', 'Table Row (Inverted Row)', { m: 'back', sec: 'Biceps, rear shoulders', pat: 'pull', lvl: 2, needs: ['bench'], stress: ['elbow'],
    start: "Lie under a sturdy table or bench and hold its edge with both hands.",
    steps: ["Pull your chest up toward the edge.", "Keep your body straight.", "Lower slowly."],
    tech: "Check that the table is heavy and stable first.", easy: "doorframe_row", hard: null });
  E('reverse_angel_hold', 'Reverse Angel Hold', { m: 'back', sec: 'Rear shoulders', pat: 'pull', lvl: 1, type: 'iso', timed: true,
    start: "Lie face down, arms by your sides, palms down.",
    steps: ["Lift your chest and arms slightly.", "Sweep your arms up and out in an arc.", "Hold at the end."],
    tech: "Controlled and slow.", easy: null, hard: "prone_y_raise" });
  E('superman_pulse', 'Superman Pulse', { m: 'back', sec: 'Glutes, hamstrings', pat: 'pull', lvl: 1, stress: ['back'],
    start: "Lie face down, arms and legs extended.",
    steps: ["Lift your arms and legs slightly.", "Pulse them up another centimetre.", "Lower slowly."],
    tech: "Look down. Exhale as you lift.", easy: null, hard: "swimmer" });
  E('plank_arm_circle', 'Plank Arm Circles', { m: 'shoulders', sec: 'Core', pat: 'push', lvl: 1, type: 'iso', timed: true, stress: ['wrist'],
    start: "Start in a high plank.",
    steps: ["Lift one hand and draw a small circle in the air.", "Switch arms.", "Keep your hips still."],
    tech: "The less you wobble the better.", easy: "plank", hard: "plank_shoulder_tap" });
  E('shuffle_punch', 'Shuffle and Punch', { m: 'shoulders', sec: 'Calves, heart rate', pat: 'push', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: "Stand in a boxing stance on your toes.",
    steps: ["Shuffle side to side.", "Throw quick jab and cross punches.", "Stay light on your feet."],
    tech: "Keep your hands up and elbows soft.", easy: null, hard: null });
  E('side_bear_crawl', 'Side Bear Crawl', { m: 'core', sec: 'Shoulders, hips', pat: 'core', lvl: 2, type: 'iso', timed: true, cardio: true, stress: ['wrist'],
    start: "Start in a bear position, knees just off the floor.",
    steps: ["Crawl sideways, one hand and foot at a time.", "Keep your hips low.", "Return the other way."],
    tech: "Keep your knees hovering.", easy: "bear_hold", hard: "bear_crawl" });
  E('frogger', 'Frogger', { m: 'quads', sec: 'Core, heart rate', pat: 'legs', lvl: 2, type: 'iso', timed: true, cardio: true, stress: ['wrist'],
    start: "Squat down with hands on the floor.",
    steps: ["Jump your feet out to a wide plank.", "Jump them back to the outside of your hands.", "Stand and repeat."],
    tech: "A lighter cousin of the burpee.", easy: "half_burpee", hard: "burpee" });
  E('lunge_punch', 'Lunge and Punch', { m: 'quads', sec: 'Shoulders, core', pat: 'legs', lvl: 1, stress: ['knee'],
    start: "Stand tall with fists up.",
    steps: ["Step back into a lunge.", "Punch forward as you rise.", "Switch legs."],
    tech: "Keep your hips square.", easy: "reverse_lunge", hard: null });
  E('standing_knee_strike', 'Standing Knee Strikes', { m: 'core', sec: 'Hip flexors, heart rate', pat: 'core', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: "Stand tall with hands up in front.",
    steps: ["Pull your hands down and drive one knee up.", "Switch quickly."],
    tech: "Stay tall. Light on the standing foot.", easy: null, hard: null });
  E('tuck_jump_burpee', 'Tuck-Jump Burpee', { m: 'quads', sec: 'Chest, core', pat: 'legs', lvl: 3, cardio: true, stress: ['wrist', 'knee'],
    start: "Stand tall with feet shoulder-width.",
    steps: ["Drop into a burpee and push-up.", "Jump your feet in.", "Explode into a tuck jump."],
    tech: "Only when regular burpees are easy. Land softly.", easy: "burpee", hard: null });
  E('fast_feet', 'Fast Feet', { m: 'calves', sec: 'Heart rate', pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: "Stand in an athletic stance, knees soft.",
    steps: ["Tap your feet as fast as you can.", "Stay on the balls of your feet."],
    tech: "Light and quick.", easy: null, hard: "high_knees" });
  E('crab_reach', 'Crab Reach', { m: 'core', sec: 'Shoulders, glutes', pat: 'core', lvl: 1, type: 'iso', stress: ['wrist'],
    start: "Sit with hands behind you, hips lifted in a tabletop.",
    steps: ["Reach one arm up and over.", "Return and switch.", "Keep your hips high."],
    tech: "Good for shoulders and hips.", easy: null, hard: "crab_toe_touch" });

  /* ---------- BATCH 7: many more exercises ---------- */
  E("one_arm_pushup_negative", "Single-Arm Push-Up Negative", { m: 'chest', sec: "Core, shoulders", pat: 'push', lvl: 3, stress: ['wrist', 'shoulder'],
    start: "Start in a wide-stance plank, one hand under your chest and the other behind your back.",
    steps: ["Lower yourself slowly for 5 seconds.", "Use both hands to press back up.", "Switch arms every rep."],
    tech: "Keep your hips square. Stop if your wrist or shoulder hurts.", easy: "archer_pushup", hard: null });
  E("pushup_to_pike", "Push-Up to Pike", { m: 'shoulders', sec: "Chest, core", pat: 'push', lvl: 2, stress: ['wrist'],
    start: "Start in a push-up position.",
    steps: ["Do one push-up.", "Push your hips up and back into a pike.", "Return to plank and repeat."],
    tech: "Move smoothly. Keep your legs straight.", easy: "pushup", hard: "pike_pushup" });
  E("pushup_jack", "Push-Up Jacks", { m: 'chest', sec: "Core, calves", pat: 'push', lvl: 2, cardio: true, stress: ['wrist'],
    start: "Start in a high plank.",
    steps: ["Hop your feet wide and do a push-up.", "Hop your feet back together.", "Repeat at a steady pace."],
    tech: "Keep your core tight so your hips do not sag.", easy: "pushup", hard: null });
  E("knuckle_pushup", "Knuckle Push-Up", { m: 'chest', sec: "Forearms, core", pat: 'push', lvl: 2, stress: ['wrist'],
    start: "Start in a push-up position on your fists on a soft mat.",
    steps: ["Lower your chest under control.", "Press back up."],
    tech: "Keep wrists straight. Good if flat hands bother your wrists.", easy: "pushup", hard: null });
  E("cross_hand_pushup", "Cross-Hand Push-Up", { m: 'chest', sec: "Shoulders, triceps", pat: 'push', lvl: 3, stress: ['wrist'],
    start: "Start in a push-up position with one hand in front of the other.",
    steps: ["Lower your chest.", "Press up.", "Swap which hand is in front halfway through the set."],
    tech: "Work both sides equally.", easy: "offset_pushup", hard: "archer_pushup" });
  E("decline_diamond_pushup", "Decline Diamond Push-Up", { m: 'triceps', sec: "Chest, shoulders", pat: 'push', lvl: 3, needs: ['bench'], stress: ['wrist', 'elbow'],
    start: "Place your feet on a sturdy step and your hands in a diamond.",
    steps: ["Lower your chest to your hands.", "Press up."],
    tech: "Keep elbows tight to your ribs.", easy: "diamond_pushup", hard: null });
  E("wide_knee_pushup", "Wide Knee Push-Up", { m: 'chest', sec: "Shoulders", pat: 'push', lvl: 1, stress: ['wrist'],
    start: "Kneel with hands wider than your shoulders.",
    steps: ["Lower your chest to the floor.", "Press back up in a straight line from knees to head."],
    tech: "A gentle chest builder.", easy: "wall_pushup", hard: "pushup" });
  E("incline_archer_pushup", "Incline Archer Push-Up", { m: 'chest', sec: "Triceps, core", pat: 'push', lvl: 2, stress: ['wrist'],
    start: "Hands wide on a sturdy raised surface.",
    steps: ["Lower toward one hand while the other arm stays straight.", "Press up and switch sides."],
    tech: "The straight arm helps. Move slowly.", easy: "incline_pushup", hard: "archer_pushup" });
  E("halfway_hold_pushup", "Half-Way Hold Push-Up", { m: 'chest', sec: "Triceps, shoulders", pat: 'push', lvl: 2, stress: ['wrist'],
    start: "Start in a push-up position.",
    steps: ["Lower halfway and hold for 2 seconds.", "Lower all the way, then press up."],
    tech: "The pause builds strength in the hardest part.", easy: "pushup", hard: "pushup_hold_bottom" });
  E("planche_lean_hold", "Planche Lean Hold", { m: 'shoulders', sec: "Core, wrists", pat: 'push', lvl: 3, type: 'iso', timed: true, stress: ['wrist', 'shoulder'],
    start: "Start in a plank with fingers turned slightly out.",
    steps: ["Lean your shoulders forward past your hands.", "Hold with a flat back."],
    tech: "Build up slowly. Stop with any wrist pain.", easy: "plank", hard: null });
  E("bear_pushup", "Bear Push-Up", { m: 'chest', sec: "Shoulders, core", pat: 'push', lvl: 2, stress: ['wrist'],
    start: "Start in a bear position, knees just off the floor.",
    steps: ["Lower your chest toward the floor.", "Press up, keeping the knees hovering."],
    tech: "Back flat, knees hover.", easy: "knee_pushup", hard: "pushup" });
  E("one_leg_pushup", "One-Leg Push-Up", { m: 'chest', sec: "Core, glutes", pat: 'push', lvl: 3, stress: ['wrist'],
    start: "Start in a push-up position with one foot lifted.",
    steps: ["Do a push-up with one leg in the air.", "Switch legs each set."],
    tech: "Keep your hips level.", easy: "pushup", hard: null });
  E("wall_handstand_negative", "Wall Handstand Negative", { m: 'shoulders', sec: "Triceps, core", pat: 'push', lvl: 3, stress: ['wrist', 'shoulder'],
    start: "Kick up into a wall handstand (or hold on a wall in a pike).",
    steps: ["Lower slowly toward the floor for 5 seconds.", "Come back down safely."],
    tech: "Only with a clear wall space. Stop if dizzy.", easy: "pike_hold", hard: null });
  E("floor_triceps_extension", "Floor Triceps Extension", { m: 'triceps', sec: "Shoulders", pat: 'push', lvl: 2, stress: ['elbow', 'wrist'],
    start: "Start on hands and knees with your hands close together.",
    steps: ["Bend your elbows to lower your forehead toward your hands.", "Straighten your arms."],
    tech: "Keep your elbows pointing forward.", easy: "wall_triceps_extension", hard: "close_grip_pushup" });
  E("wall_clap_pushup", "Wall Clap Push-Up", { m: 'chest', sec: "Shoulders, triceps", pat: 'push', lvl: 2, stress: ['wrist'],
    start: "Stand an arm's length from a wall.",
    steps: ["Lean in and push off the wall explosively.", "Clap and catch yourself softly."],
    tech: "Land with soft elbows.", easy: "wall_pushup", hard: "clap_pushup" });
  E("pistol_squat_assisted", "Assisted Pistol Squat", { m: 'quads', sec: "Glutes, balance", pat: 'legs', lvl: 2, stress: ['knee'],
    start: "Stand on one leg next to a doorframe or sturdy post and hold it lightly.",
    steps: ["Lower slowly on one leg.", "Use your hand for balance and stand back up."],
    tech: "Use only as much help as you need.", easy: "sit_to_stand", hard: "pistol_squat" });
  E("skater_squat", "Skater Squat", { m: 'quads', sec: "Glutes, balance", pat: 'legs', lvl: 3, stress: ['knee'],
    start: "Stand on one leg with the other leg bent behind you.",
    steps: ["Lower until your back knee nearly touches the floor.", "Stand back up."],
    tech: "Control the descent.", easy: "pistol_squat_assisted", hard: "pistol_squat" });
  E("sissy_squat_bw", "Sissy Squat", { m: 'quads', pat: 'legs', lvl: 3, stress: ['knee'],
    start: "Stand holding a doorframe for balance.",
    steps: ["Lean back and bend your knees so they travel forward.", "Lift back up."],
    tech: "Quad exercise for strong knees. Stop with knee pain.", easy: "heel_elevated_squat", hard: "pistol_squat" });
  E("power_skip", "Power Skips", { m: 'calves', sec: "Quads, glutes", pat: 'legs', lvl: 2, type: 'iso', timed: true, cardio: true,
    start: "Stand tall with space ahead.",
    steps: ["Skip forward driving one knee high each step.", "Swing your opposite arm."],
    tech: "Light and bouncy.", easy: "high_knees", hard: null });
  E("bounding_stride", "Bounding Strides", { m: 'glutes', sec: "Quads, calves", pat: 'legs', lvl: 3, cardio: true, stress: ['knee'],
    start: "Stand with room to move.",
    steps: ["Push off one leg into a long stride.", "Land softly and bound again on the other leg."],
    tech: "Land on a soft knee. Use a clear space.", easy: "power_skip", hard: null });
  E("walking_lunge_pulse", "Walking Lunge Pulse", { m: 'quads', sec: "Glutes", pat: 'legs', lvl: 2, stress: ['knee'],
    start: "Stand tall with hands on your hips.",
    steps: ["Step forward into a lunge.", "Pulse up and down twice.", "Step through to the other leg."],
    tech: "Keep your torso upright.", easy: "walking_lunge", hard: null });
  E("reverse_to_forward_lunge", "Reverse-to-Forward Lunge", { m: 'quads', sec: "Glutes, hamstrings", pat: 'legs', lvl: 2, stress: ['knee'],
    start: "Stand tall with hands on your hips.",
    steps: ["Step back into a reverse lunge.", "Return and step forward into a forward lunge.", "Do the other leg."],
    tech: "Keep your pace smooth.", easy: "reverse_lunge", hard: null });
  E("lunge_with_twist", "Lunge with Twist", { m: 'quads', sec: "Core, glutes", pat: 'legs', lvl: 2, stress: ['knee'],
    start: "Stand tall with hands together at your chest.",
    steps: ["Step into a lunge.", "Twist toward the front leg.", "Return and switch sides."],
    tech: "Rotate from your trunk, not your knee.", easy: "reverse_lunge", hard: null });
  E("split_squat_pulse", "Split Squat Pulse", { m: 'quads', sec: "Glutes", pat: 'legs', lvl: 2, stress: ['knee'],
    start: "Start in a split stance, back heel up.",
    steps: ["Lower into the split squat.", "Pulse up and down a few centimetres."],
    tech: "Stay low for the burn.", easy: "split_squat", hard: null });
  E("split_squat_hold", "Split Squat Hold", { m: 'quads', sec: "Glutes", pat: 'legs', lvl: 2, type: 'iso', timed: true, stress: ['knee'],
    start: "Start in a split stance and lower halfway.",
    steps: ["Hold the position with good form.", "Switch legs after the time."],
    tech: "Do not let your front knee cave in.", easy: "static_lunge_hold", hard: null });
  E("prisoner_squat", "Prisoner Squat", { m: 'quads', sec: "Glutes, upper back", pat: 'legs', lvl: 1, stress: ['knee'],
    start: "Stand with hands behind your head, elbows wide.",
    steps: ["Squat down with your chest up.", "Stand tall."],
    tech: "Elbows back keeps your chest open.", easy: "bodyweight_squat", hard: null });
  E("overhead_squat_bw", "Arms-Overhead Squat", { m: 'quads', sec: "Shoulders, core", pat: 'legs', lvl: 1, stress: ['knee'],
    start: "Stand with arms straight overhead.",
    steps: ["Squat down keeping your arms overhead.", "Stand up."],
    tech: "A good mobility check.", easy: "bodyweight_squat", hard: null });
  E("feet_elevated_bridge", "Feet-Elevated Glute Bridge", { m: 'glutes', sec: "Hamstrings", pat: 'legs', lvl: 2, needs: ['bench'],
    start: "Lie on your back with your feet on a sturdy bench or step.",
    steps: ["Lift your hips until your body is straight.", "Squeeze your glutes and lower."],
    tech: "Drive through your heels.", easy: "glute_bridge", hard: "single_leg_bridge" });
  E("slow_negative_calf_raise", "Slow-Negative Calf Raise", { m: 'calves', sec: "Ankles", pat: 'legs', lvl: 1,
    start: "Stand on the edge of a step or flat floor.",
    steps: ["Rise on both feet.", "Lower slowly over 4 seconds."],
    tech: "Slow lowering builds calf strength.", easy: "calf_raise", hard: "single_leg_calf_raise" });
  E("wall_tibialis_raise", "Wall Tibialis Raise", { m: 'calves', sec: "Shins", pat: 'legs', lvl: 1,
    start: "Lean against a wall with feet a step forward.",
    steps: ["Lift your toes toward your shins.", "Lower slowly."],
    tech: "Good for shin and ankle health.", easy: null, hard: null });
  E("frog_squat", "Frog Squat", { m: 'glutes', sec: "Inner thighs", pat: 'legs', lvl: 1, stress: ['knee'],
    start: "Squat with feet wide and toes out, hands in prayer position.",
    steps: ["Sink your hips and press your elbows into your knees.", "Stand up."],
    tech: "Keep your heels down.", easy: "sumo_squat", hard: null });
  E("squat_to_lunge_jump", "Squat-to-Lunge Jump", { m: 'quads', sec: "Glutes, calves", pat: 'legs', lvl: 3, cardio: true, stress: ['knee'],
    start: "Stand with feet shoulder-width apart.",
    steps: ["Squat.", "Jump into a lunge.", "Jump back into the squat."],
    tech: "Land softly with bent knees.", easy: "jump_squat", hard: null });
  E("slow_bicycle_crunch", "Slow Bicycle Crunch", { m: 'core', sec: "Obliques", pat: 'core', lvl: 1,
    start: "Lie on your back, hands behind your head.",
    steps: ["Bring one elbow toward the opposite knee.", "Switch sides slowly."],
    tech: "Do not pull on your neck.", easy: "crunch", hard: "bicycle_crunch" });
  E("leg_raise_hip_lift", "Leg Raise with Hip Lift", { m: 'core', sec: "Hip flexors", pat: 'core', lvl: 3,
    start: "Lie on your back with legs straight up.",
    steps: ["Lift your hips off the floor toward the ceiling.", "Lower slowly."],
    tech: "Use your abs, not momentum.", easy: "leg_raise", hard: null });
  E("toe_reach_crunch", "Toe-Reach Crunch", { m: 'core', pat: 'core', lvl: 1,
    start: "Lie on your back with legs straight up.",
    steps: ["Reach toward your toes as you curl up.", "Lower slowly."],
    tech: "Short, controlled reach.", easy: "crunch", hard: "v_up" });
  E("butterfly_situp", "Butterfly Sit-Up", { m: 'core', sec: "Hip flexors", pat: 'core', lvl: 1,
    start: "Lie on your back with the soles of your feet together, knees out.",
    steps: ["Sit up and reach for your feet.", "Lower slowly."],
    tech: "Easy on your lower back.", easy: "crunch", hard: "situp" });
  E("twisting_situp", "Twisting Sit-Up", { m: 'core', sec: "Obliques", pat: 'core', lvl: 2,
    start: "Lie on your back with knees bent.",
    steps: ["Sit up and twist to one side.", "Lower and twist to the other side next time."],
    tech: "Keep your feet down.", easy: "situp", hard: null });
  E("v_sit_hold", "V-Sit Hold", { m: 'core', sec: "Hip flexors", pat: 'core', lvl: 3, type: 'iso', timed: true,
    start: "Sit with knees bent and lean back.",
    steps: ["Straighten your legs into a V.", "Hold with a long spine."],
    tech: "Bend your knees if your back rounds.", easy: "boat_hold", hard: "l_sit_hold" });
  E("tuck_sit_hold", "Tuck Sit Hold", { m: 'core', sec: "Hip flexors", pat: 'core', lvl: 2, type: 'iso', timed: true,
    start: "Sit with knees bent and lean back slightly.",
    steps: ["Lift your feet and hold.", "Arms forward for balance."],
    tech: "A softer boat hold.", easy: "dead_bug", hard: "boat_hold" });
  E("side_plank_knee", "Side Plank on Knee", { m: 'core', sec: "Obliques, shoulders", pat: 'core', lvl: 1, type: 'iso', timed: true, stress: ['shoulder'],
    start: "Lie on your side, elbow under your shoulder, knees bent.",
    steps: ["Lift your hips off the floor.", "Hold in a straight line from knee to head."],
    tech: "Easier than a full side plank.", easy: "plank", hard: "side_plank" });
  E("copenhagen_plank_bw", "Copenhagen Plank", { m: 'core', sec: "Inner thighs", pat: 'core', lvl: 3, needs: ['bench'], type: 'iso', timed: true,
    start: "Lie on your side, top leg on a sturdy bench.",
    steps: ["Lift your hips and hold.", "Lower and switch sides."],
    tech: "Start with a bent knee on the bench.", easy: "side_plank_knee", hard: null });
  E("plank_tuck_jump", "Plank Tuck Jump", { m: 'core', sec: "Heart rate", pat: 'core', lvl: 3, cardio: true, type: 'iso', timed: true, stress: ['wrist'],
    start: "Start in a high plank.",
    steps: ["Jump both feet toward your hands.", "Jump back to plank."],
    tech: "Keep control. Quick feet.", easy: "mountain_climber", hard: null });
  E("spider_plank", "Spider Plank", { m: 'core', sec: "Obliques, hips", pat: 'core', lvl: 2, type: 'iso', timed: true, stress: ['wrist'],
    start: "Start in a high plank.",
    steps: ["Bring one knee toward the same elbow.", "Return and switch."],
    tech: "Keep your hips low.", easy: "mountain_climber", hard: null });
  E("plank_hip_lift", "Plank Hip Lift", { m: 'core', sec: "Shoulders", pat: 'core', lvl: 2, type: 'iso', timed: true,
    start: "Start in a forearm plank.",
    steps: ["Push your hips up toward the ceiling.", "Lower back to plank."],
    tech: "Controlled movement.", easy: "plank", hard: null });
  E("elbow_plank_tap", "Elbow Plank Shoulder Tap", { m: 'core', sec: "Shoulders", pat: 'core', lvl: 2, type: 'iso', timed: true,
    start: "Start in a forearm plank.",
    steps: ["Tap one shoulder with the opposite hand.", "Switch."],
    tech: "Keep your hips still.", easy: "plank", hard: null });
  E("lying_knee_to_chest", "Lying Knee-to-Chest Crunch", { m: 'core', sec: "Hip flexors", pat: 'core', lvl: 1,
    start: "Lie on your back with knees bent.",
    steps: ["Pull your knees to your chest as you curl up.", "Lower slowly."],
    tech: "A gentle abs move.", easy: "crunch", hard: "reverse_crunch" });
  E("reverse_crunch_pulse", "Reverse Crunch Pulse", { m: 'core', sec: "Hip flexors", pat: 'core', lvl: 2,
    start: "Lie on your back with knees over your hips.",
    steps: ["Pulse your hips off the floor.", "Lower slowly."],
    tech: "Do not swing.", easy: "reverse_crunch", hard: null });
  E("hollow_hold_arms_up", "Hollow Hold, Arms Overhead", { m: 'core', sec: "Hip flexors", pat: 'core', lvl: 3, type: 'iso', timed: true,
    start: "Lie on your back with arms overhead.",
    steps: ["Lift your shoulders and legs a few centimetres.", "Hold with your lower back pressed down."],
    tech: "The longer the lever, the harder it is.", easy: "hollow_hold", hard: "hollow_rock" });
  E("slow_dead_bug", "Slow Dead Bug", { m: 'core', sec: "Hip flexors", pat: 'core', lvl: 1, type: 'iso',
    start: "Lie on your back with arms up and knees over hips.",
    steps: ["Lower the opposite arm and leg for 3 seconds.", "Return and switch."],
    tech: "Back stays flat.", easy: "heel_slide_dead_bug", hard: "dead_bug" });
  E("bird_dog_crunch", "Bird Dog Crunch", { m: 'core', sec: "Back, glutes", pat: 'core', lvl: 2, type: 'iso',
    start: "Start on hands and knees, one arm and the opposite leg extended.",
    steps: ["Bring your elbow to your knee.", "Extend again."],
    tech: "Keep your hips level.", easy: "bird_dog", hard: null });
  E("bird_dog_hold", "Bird Dog Hold", { m: 'core', sec: "Back, glutes", pat: 'core', lvl: 1, type: 'iso', timed: true,
    start: "Start on hands and knees.",
    steps: ["Extend one arm and the opposite leg.", "Hold, then switch."],
    tech: "Do not rotate your hips.", easy: "bird_dog", hard: null });
  E("cross_leg_crunch", "Crossed-Leg Crunch", { m: 'core', sec: "Obliques", pat: 'core', lvl: 1,
    start: "Lie on your back with one ankle on the opposite knee.",
    steps: ["Curl up toward the raised knee.", "Lower slowly."],
    tech: "Switch legs halfway.", easy: "crunch", hard: null });
  E("standing_side_crunch", "Standing Side Crunch", { m: 'core', sec: "Obliques", pat: 'core', lvl: 1,
    start: "Stand with feet hip-width, hands behind your head.",
    steps: ["Lift one knee out to the side and crunch toward it.", "Switch."],
    tech: "Light and quick.", easy: null, hard: null });
  E("seated_torso_twist", "Seated Torso Twist", { m: 'core', sec: "Obliques", pat: 'core', lvl: 1,
    start: "Sit with knees bent and feet down.",
    steps: ["Lean back slightly and twist side to side."],
    tech: "No weights needed.", easy: "crunch", hard: "russian_twist" });
  E("plank_to_side_plank", "Plank to Side Plank", { m: 'core', sec: "Obliques, shoulders", pat: 'core', lvl: 2, stress: ['wrist'],
    start: "Start in a high plank.",
    steps: ["Rotate into a side plank, top arm up.", "Return and switch sides."],
    tech: "Move slowly.", easy: "plank", hard: null });
  E("superman_pull_back", "Superman Pull-Back", { m: 'back', sec: "Rear shoulders", pat: 'pull', lvl: 1, stress: ['back'],
    start: "Lie face down with arms straight forward.",
    steps: ["Lift your chest and arms.", "Pull your elbows back toward your ribs.", "Extend and lower."],
    tech: "Squeeze your shoulder blades.", easy: "superman", hard: "prone_y_raise" });
  E("wall_angel_hold", "Wall Angel Hold", { m: 'back', sec: "Shoulders", pat: 'pull', lvl: 1, type: 'iso', timed: true,
    start: "Stand with your back against a wall, arms at 90 degrees.",
    steps: ["Slide your arms up and down the wall."],
    tech: "Keep your lower back close to the wall.", easy: "wall_angel", hard: null });
  E("swim_kicks", "Swim Kicks", { m: 'back', sec: "Glutes", pat: 'pull', lvl: 1, type: 'iso', timed: true, stress: ['back'],
    start: "Lie face down with arms and legs lifted.",
    steps: ["Flutter your arms and legs alternately."],
    tech: "Short, quick kicks.", easy: "superman", hard: null });
  E("thoracic_rotation", "Thoracic Rotation", { m: 'back', sec: "Obliques", pat: 'pull', lvl: 1, type: 'iso',
    start: "Start on hands and knees with one hand behind your head.",
    steps: ["Rotate your elbow toward the ceiling.", "Rotate back."],
    tech: "Move through your upper back.", easy: null, hard: null });
  E("wall_triceps_press", "Wall Triceps Press", { m: 'triceps', sec: "Chest", pat: 'push', lvl: 1, stress: ['wrist'],
    start: "Stand an arm's length from a wall with hands close together.",
    steps: ["Bend your elbows toward the wall.", "Press back."],
    tech: "A very easy triceps move.", easy: null, hard: "wall_triceps_extension" });
  E("forearm_to_high_plank", "Forearm to High Plank", { m: 'shoulders', sec: "Triceps, core", pat: 'push', lvl: 2, stress: ['wrist'],
    start: "Start in a forearm plank.",
    steps: ["Push up one hand at a time into a high plank.", "Return one arm at a time."],
    tech: "Alternate the leading arm.", easy: "plank", hard: null });
  E("single_leg_bridge_march", "Single-Leg Bridge March", { m: 'glutes', sec: "Hamstrings, core", pat: 'legs', lvl: 2,
    start: "Lie on your back, hips lifted in a bridge.",
    steps: ["Lift one foot at a time.", "Keep your hips level."],
    tech: "Slow marching.", easy: "bridge_march", hard: "single_leg_bridge" });
  E("quadruped_leg_lift", "Quadruped Leg Lift", { m: 'glutes', sec: "Core", pat: 'legs', lvl: 1,
    start: "Start on hands and knees.",
    steps: ["Lift one leg back and up.", "Lower slowly and switch."],
    tech: "Do not arch your lower back.", easy: null, hard: "donkey_kick" });
  E("quadruped_hip_circle", "Quadruped Hip Circles", { m: 'glutes', sec: "Hips", pat: 'legs', lvl: 1, type: 'iso',
    start: "Start on hands and knees.",
    steps: ["Lift one knee and draw a big circle.", "Reverse and switch sides."],
    tech: "Slow circles.", easy: null, hard: null });
  E("single_leg_jump_rope", "Single-Leg Jump Rope (air)", { m: 'calves', sec: "Heart rate", pat: 'legs', lvl: 2, type: 'iso', timed: true, cardio: true,
    start: "Stand on one leg.",
    steps: ["Mime jumping rope on one leg.", "Switch legs."],
    tech: "Light bounces.", easy: "jump_rope_air", hard: null });
  E("boxer_skip", "Boxer Skip", { m: 'calves', sec: "Heart rate", pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: "Stand with feet together.",
    steps: ["Bounce from foot to foot like a boxer."],
    tech: "Stay light on your feet.", easy: null, hard: null });
  E("scissor_jacks", "Scissor Jacks", { m: 'quads', sec: "Shoulders, heart rate", pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: "Stand with one foot forward and one back, arms opposite.",
    steps: ["Jump and switch your legs and arms."],
    tech: "Keep a soft landing.", easy: "jumping_jack", hard: null });
  E("sprint_start_drive", "Sprint Starts", { m: 'quads', sec: "Glutes, calves", pat: 'legs', lvl: 2, type: 'iso', timed: true, cardio: true,
    start: "Get into a sprinter's stance.",
    steps: ["Drive out for 3 fast steps.", "Walk back and repeat."],
    tech: "Lean forward, drive your knees.", easy: "high_knees", hard: null });
  E("bunny_hops", "Bunny Hops", { m: 'calves', sec: "Quads", pat: 'legs', lvl: 2, type: 'iso', timed: true, cardio: true,
    start: "Stand with feet together.",
    steps: ["Hop forward and back with both feet."],
    tech: "Quiet landings.", easy: "pogo_hop", hard: null });
  E("in_out_squat_jump", "In-and-Out Squat Jumps", { m: 'quads', sec: "Glutes", pat: 'legs', lvl: 2, type: 'iso', timed: true, cardio: true, stress: ['knee'],
    start: "Stand with feet together.",
    steps: ["Jump your feet out wide into a squat.", "Jump them back in."],
    tech: "Land softly.", easy: "squat_jack", hard: "jump_squat" });
  E("running_man", "Running Man", { m: 'quads', sec: "Heart rate", pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: "Stand tall, arms bent.",
    steps: ["Run on the spot, driving your knees and arms."],
    tech: "Light, quick steps.", easy: "march_in_place", hard: "high_knees" });
  E("jab_cross_squat", "Jab-Cross Squat", { m: 'quads', sec: "Shoulders", pat: 'legs', lvl: 1, type: 'iso', timed: true, cardio: true,
    start: "Stand in a boxing stance.",
    steps: ["Throw a jab and a cross.", "Squat down.", "Repeat."],
    tech: "Keep your hands up.", easy: null, hard: null });
  E("burpee_broad_jump", "Burpee Broad Jump", { m: 'quads', sec: "Chest, core", pat: 'legs', lvl: 3, cardio: true, stress: ['wrist', 'knee'],
    start: "Stand with room ahead.",
    steps: ["Do a burpee.", "Jump forward as far as you can.", "Turn and repeat."],
    tech: "Only when burpees are easy. Land softly.", easy: "burpee", hard: null });
  E("twisting_mountain_climber", "Twisting Mountain Climber", { m: 'core', sec: "Obliques", pat: 'core', lvl: 2, type: 'iso', timed: true, stress: ['wrist'],
    start: "Start in a high plank.",
    steps: ["Bring one knee toward the opposite elbow.", "Switch."],
    tech: "Slow enough to twist fully.", easy: "mountain_climber", hard: null });
  E("reverse_bear_crawl", "Reverse Bear Crawl", { m: 'core', sec: "Shoulders, quads", pat: 'core', lvl: 2, type: 'iso', timed: true, cardio: true, stress: ['wrist'],
    start: "Start in a bear position.",
    steps: ["Crawl backward, hand and foot at a time."],
    tech: "Keep your knees hovering.", easy: "bear_hold", hard: null });
  E("inchworm_pushup", "Inchworm Push-Up", { m: 'chest', sec: "Shoulders, hamstrings", pat: 'push', lvl: 2, stress: ['wrist'],
    start: "Stand tall.",
    steps: ["Walk your hands out to a plank.", "Do a push-up.", "Walk back and stand."],
    tech: "Soften your knees.", easy: "inchworm", hard: null });
  E("db_goblet_reverse_lunge", "Goblet Reverse Lunge", { m: 'quads', sec: "Glutes", pat: 'legs', lvl: 1, needs: ['dumbbells'], stress: ['knee'],
    start: "Hold one dumbbell at your chest.",
    steps: ["Step back into a lunge.", "Drive back up."],
    tech: "Keep your chest up.", easy: null, hard: "db_lunge" });
  E("db_split_squat", "Dumbbell Split Squat", { m: 'quads', sec: "Glutes", pat: 'legs', lvl: 2, needs: ['dumbbells'], stress: ['knee'],
    start: "Hold dumbbells by your sides in a split stance.",
    steps: ["Lower straight down.", "Press back up."],
    tech: "Keep weight on the front foot.", easy: "split_squat", hard: "db_bulgarian_split_squat" });
  E("db_bulgarian_split_squat", "Dumbbell Bulgarian Split Squat", { m: 'quads', sec: "Glutes", pat: 'legs', lvl: 3, needs: ['dumbbells', 'bench'], stress: ['knee'],
    start: "Place your back foot on a bench with dumbbells in your hands.",
    steps: ["Lower your back knee toward the floor.", "Press up through the front foot."],
    tech: "Use a stable bench.", easy: "db_split_squat", hard: null });
  E("db_single_arm_press", "Single-Arm Dumbbell Press", { m: 'shoulders', sec: "Core, triceps", pat: 'push', lvl: 2, needs: ['dumbbells'], stress: ['shoulder'],
    start: "Hold a dumbbell at your shoulder.",
    steps: ["Press overhead.", "Lower with control."],
    tech: "Stay tall, do not lean.", easy: "db_shoulder_press", hard: null });
  E("db_push_press", "Dumbbell Push Press", { m: 'shoulders', sec: "Quads, triceps", pat: 'push', lvl: 3, needs: ['dumbbells'], stress: ['shoulder'],
    start: "Hold dumbbells at your shoulders.",
    steps: ["Dip your knees.", "Drive up and press overhead."],
    tech: "Use your legs to help.", easy: "db_shoulder_press", hard: null });
  E("db_cross_body_hammer", "Cross-Body Hammer Curl", { m: 'biceps', sec: "Forearms", pat: 'pull', lvl: 1, needs: ['dumbbells'],
    start: "Hold dumbbells with palms facing in.",
    steps: ["Curl one dumbbell across your body.", "Lower and switch."],
    tech: "Elbows stay still.", easy: null, hard: "db_curl" });
  E("db_spider_curl", "Spider Curl", { m: 'biceps', pat: 'pull', lvl: 2, needs: ['dumbbells', 'bench'],
    start: "Lie chest-down on an incline bench with dumbbells hanging.",
    steps: ["Curl up without swinging.", "Lower slowly."],
    tech: "Great for the peak of the biceps.", easy: "db_curl", hard: null });
  E("db_glute_bridge", "Dumbbell Glute Bridge", { m: 'glutes', sec: "Hamstrings", pat: 'legs', lvl: 1, needs: ['dumbbells'],
    start: "Lie on your back with a dumbbell on your hips.",
    steps: ["Lift your hips.", "Squeeze at the top."],
    tech: "Hold the dumbbell steady.", easy: "glute_bridge", hard: null });
  E("db_single_arm_floor_press", "Single-Arm Floor Press", { m: 'chest', sec: "Triceps, core", pat: 'push', lvl: 2, needs: ['dumbbells'],
    start: "Lie on the floor with a dumbbell in one hand.",
    steps: ["Press up.", "Lower until your elbow touches the floor."],
    tech: "Keep your wrist straight.", easy: "floor_db_press", hard: null });
  E("db_floor_pullover", "Dumbbell Floor Pullover", { m: 'back', sec: "Chest", pat: 'pull', lvl: 2, needs: ['dumbbells'],
    start: "Lie on the floor holding one dumbbell with both hands over your chest.",
    steps: ["Lower the dumbbell behind your head.", "Pull it back over your chest."],
    tech: "Keep your ribs down.", easy: null, hard: null });
  E("db_deadlift", "Dumbbell Deadlift", { m: 'hamstrings', sec: "Glutes, back", pat: 'legs', lvl: 1, needs: ['dumbbells'], stress: ['back'],
    start: "Stand with dumbbells in front of your thighs.",
    steps: ["Hinge and lower the dumbbells.", "Stand tall."],
    tech: "Flat back, hips back.", easy: "romanian_deadlift", hard: null });
  E("db_lateral_lunge", "Dumbbell Lateral Lunge", { m: 'glutes', sec: "Quads", pat: 'legs', lvl: 2, needs: ['dumbbells'], stress: ['knee'],
    start: "Hold one dumbbell at your chest.",
    steps: ["Step wide to the side and sit back.", "Push back to the middle."],
    tech: "Keep your chest up.", easy: "lateral_lunge", hard: null });
  E("db_windmill", "Dumbbell Windmill", { m: 'core', sec: "Obliques, shoulders", pat: 'core', lvl: 3, needs: ['dumbbells'], stress: ['shoulder'],
    start: "Hold a dumbbell overhead and turn your feet slightly out.",
    steps: ["Push your hips to the side and slide your free hand down your leg.", "Return."],
    tech: "Keep your eyes on the dumbbell.", easy: null, hard: null });
  E("band_squat_walk", "Band Squat Walk", { m: 'glutes', sec: "Quads", pat: 'legs', lvl: 1, needs: ['bands'], stress: ['knee'],
    start: "Place a band above your knees and sit into a squat.",
    steps: ["Step sideways, keeping the squat.", "Step back."],
    tech: "Keep tension in the band.", easy: "band_lateral_walk", hard: null });
  E("band_hip_thrust", "Band Hip Thrust", { m: 'glutes', sec: "Hamstrings", pat: 'legs', lvl: 2, needs: ['bands'],
    start: "Lie on your back with a band across your hips anchored under your feet.",
    steps: ["Lift your hips.", "Squeeze and lower."],
    tech: "Keep your ribs down.", easy: "glute_bridge", hard: null });
  E("band_pull_through", "Band Pull-Through", { m: 'glutes', sec: "Hamstrings", pat: 'legs', lvl: 1, needs: ['bands'],
    start: "Anchor a band behind you and hold it between your legs.",
    steps: ["Hinge and let it pull back.", "Drive your hips forward."],
    tech: "Hinge, do not squat.", easy: null, hard: null });
  E("band_external_rotation", "Band External Rotation", { m: 'shoulders', sec: "Rotator cuff", pat: 'push', lvl: 1, needs: ['bands'], stress: ['shoulder'],
    start: "Hold a band with your elbow at your side, bent 90 degrees.",
    steps: ["Rotate your forearm out.", "Return slowly."],
    tech: "Elbow stays on your side.", easy: null, hard: null });
  E("band_kneeling_crunch", "Kneeling Band Crunch", { m: 'core', pat: 'core', lvl: 1, needs: ['bands'],
    start: "Kneel facing an anchored band.",
    steps: ["Crunch your elbows toward your knees.", "Return slowly."],
    tech: "Round your spine, not your hips.", easy: null, hard: null });
  E("band_leg_extension", "Band Leg Extension", { m: 'quads', pat: 'legs', lvl: 1, needs: ['bands'], stress: ['knee'],
    start: "Sit and loop a band around your ankle, anchored behind you.",
    steps: ["Straighten your leg.", "Lower slowly."],
    tech: "Pause at the top.", easy: null, hard: null });
  E("band_single_arm_press", "Single-Arm Band Press", { m: 'chest', sec: "Triceps, core", pat: 'push', lvl: 1, needs: ['bands'],
    start: "Anchor a band behind you and hold one end at your chest.",
    steps: ["Press forward.", "Return slowly."],
    tech: "Brace your core.", easy: "band_chest_press", hard: null });
  E("band_seated_abduction", "Seated Band Hip Abduction", { m: 'glutes', sec: "Hips", pat: 'legs', lvl: 1, needs: ['bands'],
    start: "Sit with a band around your thighs.",
    steps: ["Push your knees apart.", "Return slowly."],
    tech: "Sit tall.", easy: null, hard: null });
  E("barbell_split_squat", "Barbell Split Squat", { m: 'quads', sec: "Glutes", pat: 'legs', lvl: 3, needs: ['barbell'], stress: ['knee', 'back'],
    start: "Rest a barbell on your upper back in a split stance.",
    steps: ["Lower straight down.", "Press up."],
    tech: "Use a rack if you can.", easy: "barbell_lunge", hard: null });
  E("barbell_floor_press", "Barbell Floor Press", { m: 'chest', sec: "Triceps", pat: 'push', lvl: 2, needs: ['barbell'], stress: ['shoulder'],
    start: "Lie on the floor holding a barbell.",
    steps: ["Lower until your elbows touch the floor.", "Press up."],
    tech: "Safe way to bench without a rack.", easy: null, hard: null });
  E("barbell_underhand_row", "Underhand Barbell Row", { m: 'back', sec: "Biceps", pat: 'pull', lvl: 2, needs: ['barbell'], stress: ['back'],
    start: "Hinge forward holding the bar with palms up.",
    steps: ["Pull the bar to your belly.", "Lower slowly."],
    tech: "Flat back.", easy: "barbell_row", hard: null });
  E("barbell_push_press", "Barbell Push Press", { m: 'shoulders', sec: "Quads, triceps", pat: 'push', lvl: 3, needs: ['barbell'], stress: ['shoulder'],
    start: "Hold the bar at your shoulders.",
    steps: ["Dip and drive up.", "Press overhead."],
    tech: "Brace your core.", easy: "barbell_overhead_press", hard: null });
  E("barbell_sumo_deadlift", "Barbell Sumo Deadlift", { m: 'glutes', sec: "Quads, back", pat: 'legs', lvl: 3, needs: ['barbell'], stress: ['back'],
    start: "Stand wide with the bar over your feet.",
    steps: ["Grip inside your knees.", "Stand up with a flat back."],
    tech: "Push the floor away.", easy: "barbell_rdl", hard: null });
  E("barbell_overhead_triceps", "Barbell Overhead Triceps Extension", { m: 'triceps', pat: 'push', lvl: 2, needs: ['barbell'], stress: ['elbow', 'shoulder'],
    start: "Hold a light bar overhead.",
    steps: ["Lower behind your head.", "Extend back up."],
    tech: "Keep your elbows pointing forward.", easy: null, hard: null });
  E("machine_hip_thrust", "Machine Hip Thrust", { m: 'glutes', sec: "Hamstrings", pat: 'legs', lvl: 2, needs: ['machines'],
    start: "Sit in the hip thrust machine.",
    steps: ["Drive your hips up.", "Lower slowly."],
    tech: "Pause at the top.", easy: null, hard: null });
  E("machine_preacher_curl", "Machine Preacher Curl", { m: 'biceps', pat: 'pull', lvl: 1, needs: ['machines'],
    start: "Sit with your arms on the pad.",
    steps: ["Curl up.", "Lower slowly."],
    tech: "Do not lift your elbows.", easy: "machine_biceps_curl", hard: null });
  E("machine_pullover", "Machine Pullover", { m: 'back', sec: "Chest", pat: 'pull', lvl: 2, needs: ['machines'],
    start: "Sit in the pullover machine.",
    steps: ["Drive your elbows down.", "Return slowly."],
    tech: "Feel it in your lats.", easy: null, hard: null });
  E("smith_machine_squat", "Smith Machine Squat", { m: 'quads', sec: "Glutes", pat: 'legs', lvl: 2, needs: ['machines'], stress: ['knee'],
    start: "Stand under the bar with feet slightly forward.",
    steps: ["Squat down.", "Stand back up."],
    tech: "Set the safety stops.", easy: null, hard: "barbell_squat" });
  E("smith_machine_bench_press", "Smith Machine Bench Press", { m: 'chest', sec: "Triceps", pat: 'push', lvl: 2, needs: ['machines', 'bench'], stress: ['shoulder'],
    start: "Lie on a bench under the bar.",
    steps: ["Lower to your chest.", "Press up."],
    tech: "Set the safety stops.", easy: null, hard: null });
  E("single_leg_press", "Single-Leg Leg Press", { m: 'quads', sec: "Glutes", pat: 'legs', lvl: 2, needs: ['machines'], stress: ['knee'],
    start: "Sit in the leg press with one foot on the plate.",
    steps: ["Lower slowly.", "Press up."],
    tech: "Use a lighter load than two legs.", easy: "leg_press", hard: null });
  E("machine_dip", "Machine Dip", { m: 'triceps', sec: "Chest", pat: 'push', lvl: 2, needs: ['machines'], stress: ['shoulder'],
    start: "Sit in the dip machine.",
    steps: ["Press down.", "Return slowly."],
    tech: "Shoulders down.", easy: null, hard: null });
  E("single_arm_cable_row", "Single-Arm Cable Row", { m: 'back', sec: "Biceps", pat: 'pull', lvl: 1, needs: ['cables'],
    start: "Sit facing a low cable.",
    steps: ["Pull the handle to your waist.", "Return slowly."],
    tech: "Do not rotate your torso.", easy: "seated_cable_row", hard: null });
  E("low_to_high_cable_fly", "Low-to-High Cable Fly", { m: 'chest', sec: "Shoulders", pat: 'push', lvl: 2, needs: ['cables'], stress: ['shoulder'],
    start: "Set the cables low and stand between them.",
    steps: ["Sweep your hands up in front of your chest.", "Return slowly."],
    tech: "Slight bend in the elbows.", easy: "cable_fly", hard: null });
  E("cable_pallof_press", "Cable Pallof Press", { m: 'core', sec: "Obliques", pat: 'core', lvl: 1, needs: ['cables'],
    start: "Stand side-on to a cable at chest height.",
    steps: ["Press the handle straight out.", "Resist the pull and return."],
    tech: "Do not rotate.", easy: "pallof_press", hard: null });
  E("cable_triceps_kickback", "Cable Triceps Kickback", { m: 'triceps', pat: 'push', lvl: 1, needs: ['cables'], stress: ['elbow'],
    start: "Hinge forward holding a low cable.",
    steps: ["Straighten your arm behind you.", "Return slowly."],
    tech: "Elbow stays high.", easy: null, hard: null });
  E("cable_bayesian_curl", "Cable Bayesian Curl", { m: 'biceps', pat: 'pull', lvl: 2, needs: ['cables'],
    start: "Face away from a low cable, handle behind you.",
    steps: ["Curl up with your elbow behind your body.", "Lower slowly."],
    tech: "Great stretch for the biceps.", easy: "cable_curl", hard: null });
  E("close_grip_pullup", "Close-Grip Pull-Up", { m: 'back', sec: "Biceps", pat: 'pull', lvl: 2, needs: ['pullup_bar'], stress: ['elbow'],
    start: "Hang from a bar with hands close together.",
    steps: ["Pull your chest to the bar.", "Lower slowly."],
    tech: "Keep your shoulders away from your ears.", easy: "negative_chinup", hard: "pullup" });
  E("commando_pullup", "Commando Pull-Up", { m: 'back', sec: "Biceps, core", pat: 'pull', lvl: 3, needs: ['pullup_bar'], stress: ['elbow'],
    start: "Grip the bar side-on, one hand in front of the other.",
    steps: ["Pull your head to one side of the bar.", "Lower and alternate sides."],
    tech: "A tough variation.", easy: "pullup", hard: "archer_pullup" });
  E("typewriter_pullup", "Typewriter Pull-Up", { m: 'back', sec: "Biceps, core", pat: 'pull', lvl: 3, needs: ['pullup_bar'], stress: ['elbow', 'shoulder'],
    start: "Pull up to the top of a wide pull-up.",
    steps: ["Slide side to side at the top.", "Lower slowly."],
    tech: "Advanced move.", easy: "archer_pullup", hard: null });
  E("toes_to_bar", "Toes to Bar", { m: 'core', sec: "Grip, hip flexors", pat: 'core', lvl: 3, needs: ['pullup_bar'],
    start: "Hang from a bar.",
    steps: ["Lift your toes to the bar.", "Lower slowly."],
    tech: "Build up with knee raises first.", easy: "hanging_leg_raise", hard: null });
  E("hanging_oblique_raise", "Hanging Oblique Raise", { m: 'core', sec: "Obliques", pat: 'core', lvl: 3, needs: ['pullup_bar'],
    start: "Hang from a bar.",
    steps: ["Raise your knees to one side.", "Lower and alternate."],
    tech: "Control the swing.", easy: "hanging_knee_raise", hard: null });
  E("mixed_grip_hang", "Mixed-Grip Dead Hang", { m: 'back', sec: "Grip, shoulders", pat: 'pull', lvl: 1, needs: ['pullup_bar'], type: 'iso', timed: true,
    start: "Hang from a bar with one hand over and one under.",
    steps: ["Hold as long as you can.", "Switch the grip next set."],
    tech: "Keep your shoulders active.", easy: "dead_hang", hard: null });
  E("backpack_deadlift", "Backpack Deadlift", { m: 'hamstrings', sec: "Glutes, back", pat: 'legs', lvl: 1, stress: ['back'],
    start: "Hold a loaded backpack in front of your thighs.",
    steps: ["Hinge and lower it toward your shins.", "Stand tall."],
    tech: "Flat back.", easy: "backpack_rdl", hard: null });
  E("backpack_split_squat", "Backpack Split Squat", { m: 'quads', sec: "Glutes", pat: 'legs', lvl: 2, stress: ['knee'],
    start: "Hold a loaded backpack at your chest in a split stance.",
    steps: ["Lower straight down.", "Press up."],
    tech: "Keep the pack close.", easy: "split_squat", hard: null });
  E("backpack_pullover", "Backpack Pullover", { m: 'back', sec: "Chest", pat: 'pull', lvl: 2, stress: ['shoulder'],
    start: "Lie on the floor holding a loaded backpack.",
    steps: ["Lower it behind your head.", "Pull it back over your chest."],
    tech: "Keep your ribs down.", easy: null, hard: null });
  E("backpack_lateral_raise", "Backpack Lateral Raise", { m: 'shoulders', pat: 'push', lvl: 1, stress: ['shoulder'],
    start: "Hold the backpack handle at your side with a light load.",
    steps: ["Raise your arm to shoulder height.", "Lower slowly."],
    tech: "Light weight is plenty.", easy: null, hard: null });
  E("backpack_reverse_lunge", "Backpack Reverse Lunge", { m: 'quads', sec: "Glutes", pat: 'legs', lvl: 2, stress: ['knee'],
    start: "Wear or hold a loaded backpack.",
    steps: ["Step back into a lunge.", "Drive up."],
    tech: "Stay tall.", easy: "reverse_lunge", hard: null });
  E("backpack_bent_row_hold", "Backpack Bent-Over Row", { m: 'back', sec: "Biceps", pat: 'pull', lvl: 2, stress: ['back'],
    start: "Hold a loaded backpack by the handle and hinge forward.",
    steps: ["Pull it to your belly.", "Lower slowly."],
    tech: "Flat back.", easy: "backpack_row", hard: null });

  /* ---------- KETTLEBELL ---------- */
  E('kb_goblet_squat', 'Kettlebell Goblet Squat', { m: 'quads', sec: 'Glutes, core', pat: 'legs', needs: ['kettlebell'], lvl: 1, stress: ['knee'],
    start: 'Hold the kettlebell by the horns against your chest, elbows pointing down, feet shoulder-width apart.',
    steps: ['Brace your core and sit down between your knees.', 'Keep your chest tall and the bell close to your body.', 'Pause in the bottom, then stand up by pushing the floor away.'],
    tech: 'The weight in front helps you stay upright. Let your elbows slide inside your knees at the bottom.', easy: 'goblet_squat', hard: 'kb_front_rack_squat' });
  E('kb_front_rack_squat', 'Kettlebell Front-Rack Squat', { m: 'quads', sec: 'Glutes, core, shoulders', pat: 'legs', needs: ['kettlebell'], lvl: 2, stress: ['knee', 'wrist'],
    start: 'Hold one kettlebell in the rack position: handle in your hand, bell resting on your forearm and chest, elbow tucked in.',
    steps: ['Keep your elbow tight against your ribs.', 'Squat down with an upright chest.', 'Drive up and finish tall. Switch arms next set.'],
    tech: 'The one-sided load makes your core work to keep you straight.', easy: 'kb_goblet_squat', hard: null });
  E('kb_deadlift', 'Kettlebell Deadlift', { m: 'hamstrings', sec: 'Glutes, back', pat: 'legs', needs: ['kettlebell'], lvl: 1, stress: ['back'],
    start: 'Stand with the kettlebell between your feet, feet hip-width apart.',
    steps: ['Push your hips back and grip the handle with a flat back.', 'Pull your shoulder blades down and push the floor away.', 'Stand tall, squeezing your glutes, then lower with control.'],
    tech: 'Think of it as a hip hinge, not a squat. Keep the bell close to your shins.', easy: 'backpack_deadlift', hard: 'kb_swing' });
  E('kb_sumo_deadlift', 'Kettlebell Sumo Deadlift', { m: 'glutes', sec: 'Inner thighs, hamstrings, back', pat: 'legs', needs: ['kettlebell'], lvl: 1, stress: ['back'],
    start: 'Stand with feet wider than your shoulders, toes turned out, kettlebell between your feet.',
    steps: ['Sit your hips back and grab the handle with both hands.', 'Keep your chest up and push your knees out.', 'Stand up and squeeze your glutes at the top.'],
    tech: 'Keep your knees tracking over your toes the whole way.', easy: 'kb_goblet_squat', hard: null });
  E('kb_swing', 'Kettlebell Swing', { m: 'glutes', sec: 'Hamstrings, back, shoulders, heart rate', pat: 'legs', needs: ['kettlebell'], lvl: 2, stress: ['back'], cardio: true,
    start: 'Stand with feet slightly wider than your shoulders and the kettlebell on the floor in front of you. Hike it back between your legs.',
    steps: ['Snap your hips forward to drive the bell up to chest height.', 'Let the bell float. Your arms only guide it.', 'Hinge your hips back as the bell falls and let it swing between your legs.'],
    tech: 'The power comes from your hips, not your arms. Stand tall and squeeze your glutes at the top.', mist: ['Squatting the swing instead of hinging', 'Lifting the bell with the arms'], easy: 'kb_deadlift', hard: 'kb_single_arm_swing' });
  E('kb_single_arm_swing', 'Single-Arm Kettlebell Swing', { m: 'glutes', sec: 'Hamstrings, core, grip', pat: 'legs', needs: ['kettlebell'], lvl: 3, stress: ['back'], cardio: true,
    start: 'Set up like a two-hand swing but hold the handle with one hand. The free arm stays out for balance.',
    steps: ['Hike the bell back and snap your hips forward.', 'Keep your shoulders square as the bell rises.', 'Swap hands after each set.'],
    tech: 'Resist the bell trying to twist you. Keep your hips and shoulders facing forward.', easy: 'kb_swing', hard: 'kb_snatch' });
  E('kb_snatch', 'Kettlebell Snatch', { m: 'glutes', sec: 'Shoulders, back, heart rate', pat: 'legs', needs: ['kettlebell'], lvl: 3, stress: ['shoulder', 'back'], cardio: true,
    start: 'Set up like a single-arm swing with a lighter bell.',
    steps: ['Swing the bell up and let your elbow stay close to your body.', 'Punch your hand through at the top so the bell lands softly on your forearm.', 'Reach overhead, then drop it back into the swing.'],
    tech: 'Learn the single-arm swing first. Use a light bell until the catch feels smooth.', easy: 'kb_single_arm_swing', hard: null });
  E('kb_clean', 'Kettlebell Clean', { m: 'back', sec: 'Glutes, shoulders, grip', pat: 'pull', needs: ['kettlebell'], lvl: 3, stress: ['wrist'],
    start: 'Hike the bell back like a swing, using one hand.',
    steps: ['Snap your hips forward.', 'Pull the handle close and rotate your hand around the bell.', 'Catch it in the rack position and let it rest on your forearm.'],
    tech: 'Keep the bell close to your body so it does not slam into your wrist.', easy: 'kb_swing', hard: null });
  E('kb_press', 'Kettlebell Shoulder Press', { m: 'shoulders', sec: 'Triceps, core', pat: 'push', needs: ['kettlebell'], lvl: 1, stress: ['shoulder'],
    start: 'Hold the kettlebell in the rack position, standing tall with your glutes tight.',
    steps: ['Press the bell straight up beside your head.', 'Finish with your bicep next to your ear.', 'Lower under control back to the rack.'],
    tech: 'Do not lean back. Squeeze your glutes to keep your ribs down.', easy: 'db_shoulder_press', hard: 'kb_push_press' });
  E('kb_push_press', 'Kettlebell Push Press', { m: 'shoulders', sec: 'Legs, triceps', pat: 'push', needs: ['kettlebell'], lvl: 2, stress: ['shoulder'],
    start: 'Hold the bell in the rack position with soft knees.',
    steps: ['Dip a few centimetres and drive up through your legs.', 'Use that momentum to press the bell overhead.', 'Lower to the rack and reset.'],
    tech: 'The dip is short and vertical. Your legs start the press and your shoulders finish it.', easy: 'kb_press', hard: null });
  E('kb_halo', 'Kettlebell Halo', { m: 'shoulders', sec: 'Triceps, upper back, core', pat: 'push', needs: ['kettlebell'], lvl: 1, stress: ['shoulder'],
    start: 'Stand tall holding the kettlebell upside down by the horns at chest height.',
    steps: ['Circle the bell around your head slowly.', 'Keep your elbows close to your head.', 'Reverse direction halfway through the set.'],
    tech: 'Keep your ribs down so your lower back does not arch.', easy: 'db_halo', hard: null });
  E('kb_floor_press', 'Kettlebell Floor Press', { m: 'chest', sec: 'Triceps, shoulders', pat: 'push', needs: ['kettlebell'], lvl: 1,
    start: 'Lie on your back, knees bent, holding the bell by the handle with your elbow on the floor.',
    steps: ['Press the bell straight up with your wrist stacked.', 'Lower until your upper arm lightly touches the floor.', 'Press again. Switch arms next set.'],
    tech: 'Keep the bell upright. If it flops backward, the weight is too heavy.', easy: 'floor_db_press', hard: null });
  E('kb_row', 'Kettlebell Bent-Over Row', { m: 'back', sec: 'Biceps, rear shoulders', pat: 'pull', needs: ['kettlebell'], lvl: 1, stress: ['back'],
    start: 'Hinge forward with a flat back, bell hanging in one hand and your free hand on your thigh or a bench.',
    steps: ['Pull the bell to your hip.', 'Squeeze your shoulder blade toward your spine.', 'Lower slowly until the arm is straight.'],
    tech: 'Keep your torso still. Row with your back, not by swinging.', easy: 'db_row', hard: null });
  E('kb_high_pull', 'Kettlebell High Pull', { m: 'shoulders', sec: 'Upper back, glutes', pat: 'pull', needs: ['kettlebell'], lvl: 2, stress: ['shoulder'],
    start: 'Set up like a swing and hold the bell with one hand.',
    steps: ['Drive your hips forward.', 'Pull the bell up to chin height with your elbow high.', 'Let it drop back into the swing.'],
    tech: 'Lead with the elbow. The hips create the speed.', easy: 'kb_swing', hard: null });
  E('kb_goblet_curl', 'Kettlebell Goblet Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['kettlebell'], lvl: 1,
    start: 'Hold the kettlebell upside down by the horns, elbows at your sides.',
    steps: ['Curl the bell toward your chin.', 'Keep your elbows pinned.', 'Lower slowly.'],
    tech: 'The unstable bell makes your forearms work, so go lighter than a dumbbell curl.', easy: 'db_curl', hard: null });
  E('kb_overhead_triceps', 'Kettlebell Overhead Triceps Extension', { m: 'triceps', sec: 'Shoulders', pat: 'push', needs: ['kettlebell'], lvl: 1, stress: ['elbow'],
    start: 'Hold the bell upside down by the horns with both hands, arms overhead.',
    steps: ['Bend your elbows to lower the bell behind your head.', 'Keep your upper arms close to your ears.', 'Straighten your arms.'],
    tech: 'Do not let your elbows flare. Move only at the elbow.', easy: 'db_overhead_triceps', hard: null });
  E('kb_reverse_lunge', 'Kettlebell Reverse Lunge', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['kettlebell'], lvl: 2, stress: ['knee'],
    start: 'Hold the bell at your chest or in the rack position.',
    steps: ['Step back and lower until both knees are about 90 degrees.', 'Keep your front heel down.', 'Push through the front foot to stand.'],
    tech: 'Stay tall. The rack position makes your core work harder.', easy: 'reverse_lunge', hard: null });
  E('kb_single_leg_rdl', 'Kettlebell Single-Leg Deadlift', { m: 'hamstrings', sec: 'Glutes, balance', pat: 'legs', needs: ['kettlebell'], lvl: 2, stress: ['back'],
    start: 'Hold the bell in the hand opposite your standing leg.',
    steps: ['Hinge forward while your free leg lifts behind you.', 'Lower the bell toward the floor with a flat back.', 'Squeeze your glute to return to standing.'],
    tech: 'Keep your hips square to the floor.', easy: 'single_leg_rdl', hard: null });
  E('kb_turkish_getup', 'Turkish Get-Up', { m: 'core', sec: 'Shoulders, hips, whole body', pat: 'core', needs: ['kettlebell'], lvl: 3, stress: ['shoulder'],
    start: 'Lie on your back holding a light kettlebell straight up in one hand, the same-side knee bent.',
    steps: ['Roll onto your elbow, then your hand.', 'Lift your hips and sweep your leg back into a kneeling lunge.', 'Stand up, then reverse every step back to the floor.'],
    tech: 'Keep your eyes on the bell. Learn it with no weight or a shoe on your fist first.', easy: 'dead_bug', hard: null });
  E('kb_windmill', 'Kettlebell Windmill', { m: 'core', sec: 'Hips, shoulders', pat: 'core', needs: ['kettlebell'], lvl: 3, stress: ['shoulder', 'back'],
    start: 'Hold the bell overhead in one hand, feet wider than your hips, toes turned slightly away from the bell.',
    steps: ['Push your hip out toward the bell side.', 'Slide your free hand down your leg.', 'Keep your eyes on the bell and stand back up.'],
    tech: 'It is a hip hinge with a locked-out arm. Go slowly.', easy: 'side_plank', hard: null });
  E('kb_farmer_carry', 'Kettlebell Farmer Carry', { m: 'forearms', sec: 'Traps, core, grip', pat: 'pull', needs: ['kettlebell'], lvl: 1, type: 'iso', timed: true,
    start: 'Pick up a kettlebell in each hand (or one heavy bell), standing tall.',
    steps: ['Walk with short, steady steps.', 'Keep your shoulders back and down.', 'Set the bells down with control.'],
    tech: 'Do not let the bells pull your shoulders forward or tilt you sideways.', easy: 'db_farmer_carry', hard: null });
  E('kb_suitcase_carry', 'Kettlebell Suitcase Carry', { m: 'core', sec: 'Obliques, grip', pat: 'core', needs: ['kettlebell'], lvl: 2, type: 'iso', timed: true,
    start: 'Hold a heavy kettlebell in one hand at your side.',
    steps: ['Walk tall without leaning toward the weight.', 'Keep your ribs stacked over your hips.', 'Switch hands halfway.'],
    tech: 'Your core resists the side pull. Stay upright.', easy: 'db_suitcase_carry', hard: null });
  E('kb_russian_twist', 'Kettlebell Russian Twist', { m: 'core', sec: 'Obliques', pat: 'core', needs: ['kettlebell'], lvl: 2,
    start: 'Sit with knees bent, lean back slightly, hold the bell at your chest.',
    steps: ['Rotate your torso to one side.', 'Touch the bell down beside your hip.', 'Twist to the other side.'],
    tech: 'Turn from your ribs, not just your arms. Keep your chest up.', easy: 'russian_twist', hard: null });
  E('kb_around_the_world', 'Kettlebell Around the World', { m: 'core', sec: 'Shoulders, grip', pat: 'core', needs: ['kettlebell'], lvl: 1,
    start: 'Stand tall holding the bell with both hands at your waist.',
    steps: ['Pass the bell around your waist.', 'Keep your hips still.', 'Change direction every few reps.'],
    tech: 'Squeeze your glutes and keep your torso quiet.', easy: null, hard: null });
  E('kb_figure_eight', 'Kettlebell Figure Eight', { m: 'core', sec: 'Hips, grip, legs', pat: 'core', needs: ['kettlebell'], lvl: 2, stress: ['back'],
    start: 'Stand with feet wide, hinge slightly, hold the bell with one hand between your legs.',
    steps: ['Pass the bell under one leg to the other hand.', 'Circle it around the other leg and keep moving.', 'Keep your chest up and your back flat.'],
    tech: 'Stay low and keep a steady rhythm.', easy: 'kb_around_the_world', hard: null });
  E('kb_thruster', 'Kettlebell Thruster', { m: 'quads', sec: 'Shoulders, glutes, heart rate', pat: 'legs', needs: ['kettlebell'], lvl: 2, stress: ['knee', 'shoulder'], cardio: true,
    start: 'Hold the bell in the rack position, feet shoulder-width apart.',
    steps: ['Squat down.', 'Drive up powerfully and press the bell overhead in one motion.', 'Lower to the rack and repeat.'],
    tech: 'Use your legs to throw the bell upward. Do not press with your arm alone.', easy: 'kb_goblet_squat', hard: null });
  E('kb_goblet_cossack', 'Kettlebell Cossack Squat', { m: 'quads', sec: 'Adductors, glutes, hips', pat: 'legs', needs: ['kettlebell'], lvl: 2, stress: ['knee'],
    start: 'Hold the bell at your chest with feet wide and toes slightly turned out.',
    steps: ['Shift your weight to one side and squat deep on that leg.', 'Keep the other leg straight with the toes up.', 'Push back to the middle and switch sides.'],
    tech: 'Move slowly. This is as much hip mobility as strength.', easy: 'cossack_squat', hard: null });

  /* ---------- GYM RINGS ---------- */
  E('ring_row', 'Ring Row', { m: 'back', sec: 'Biceps, rear shoulders, core', pat: 'pull', needs: ['rings'], lvl: 1,
    start: 'Hold the rings with straight arms, lean back with your body in a straight line, feet flat on the floor.',
    steps: ['Pull your chest toward your hands.', 'Squeeze your shoulder blades together and turn your palms in.', 'Lower slowly until your arms are straight.'],
    tech: 'The more upright your body, the easier it is. Keep your hips up.', easy: 'inverted_row_bar', hard: 'ring_row_feet_elevated' });
  E('ring_row_feet_elevated', 'Feet-Elevated Ring Row', { m: 'back', sec: 'Biceps, core', pat: 'pull', needs: ['rings', 'bench'], lvl: 2,
    start: 'Put your feet on a bench and hold the rings, body in a straight line.',
    steps: ['Pull your chest to the rings.', 'Hold for one second.', 'Lower under control.'],
    tech: 'Keep your hips level with your shoulders.', easy: 'ring_row', hard: 'ring_archer_row' });
  E('ring_archer_row', 'Ring Archer Row', { m: 'back', sec: 'Biceps, lats', pat: 'pull', needs: ['rings'], lvl: 3,
    start: 'Set up like a ring row with a wide grip.',
    steps: ['Pull toward one hand while the other arm stays straight.', 'Lower slowly.', 'Alternate sides.'],
    tech: 'The straight arm only helps a little. It is a stepping stone to one-arm rows.', easy: 'ring_row_feet_elevated', hard: null });
  E('ring_face_pull', 'Ring Face Pull', { m: 'shoulders', sec: 'Rear delts, upper back', pat: 'pull', needs: ['rings'], lvl: 1, stress: ['shoulder'],
    start: 'Hold the rings and lean back at an angle, arms straight.',
    steps: ['Pull the rings toward your forehead, elbows high and wide.', 'Rotate your thumbs back at the end.', 'Lower slowly.'],
    tech: 'Keep your elbows above your hands. Great for posture.', easy: 'band_face_pull', hard: null });
  E('ring_pullup', 'Ring Pull-Up', { m: 'back', sec: 'Biceps, core, grip', pat: 'pull', needs: ['rings'], lvl: 3, stress: ['elbow', 'shoulder'],
    start: 'Hang from the rings with a firm grip and active shoulders.',
    steps: ['Pull your chest toward the rings.', 'Turn your palms toward each other as you rise.', 'Lower to full hang.'],
    tech: 'Rings move, so your body has to stabilise. Use a band or the bar pull-up first.', easy: 'pullup', hard: null });
  E('ring_chinup', 'Ring Chin-Up', { m: 'biceps', sec: 'Back, core', pat: 'pull', needs: ['rings'], lvl: 3, stress: ['elbow'],
    start: 'Hang from the rings with palms facing you.',
    steps: ['Pull up until your hands reach your chest.', 'Keep your elbows close.', 'Lower slowly.'],
    tech: 'Keep the rings close together.', easy: 'chinup', hard: null });
  E('ring_curl', 'Ring Curl', { m: 'biceps', sec: 'Forearms, core', pat: 'pull', needs: ['rings'], lvl: 2, stress: ['elbow'],
    start: 'Lean back holding the rings, palms up, arms straight, body in a line.',
    steps: ['Bend your elbows to bring your hands toward your head.', 'Keep your elbows high.', 'Lower with control.'],
    tech: 'Walk your feet forward to make it easier.', easy: 'self_resisted_curl', hard: null });
  E('ring_pushup', 'Ring Push-Up', { m: 'chest', sec: 'Triceps, shoulders, core', pat: 'push', needs: ['rings'], lvl: 2, stress: ['shoulder', 'wrist'],
    start: 'Set the rings low and get into a plank with your hands on them.',
    steps: ['Lower your chest between the rings.', 'Keep your elbows about 45 degrees from your body.', 'Press up and keep the rings still.'],
    tech: 'The wobble works small stabilising muscles. Use a push-up first if the rings feel unsteady.', easy: 'pushup', hard: 'ring_flye' });
  E('ring_flye', 'Ring Fly', { m: 'chest', sec: 'Shoulders, core', pat: 'push', needs: ['rings'], lvl: 3, stress: ['shoulder'],
    start: 'Plank on low rings with arms straight.',
    steps: ['Slowly open your arms out to the sides, keeping them slightly bent.', 'Stop when your chest is just above the rings.', 'Squeeze your chest to bring them back.'],
    tech: 'This is hard on the shoulders. Start with a very short range.', easy: 'ring_pushup', hard: null });
  E('ring_dip', 'Ring Dip', { m: 'triceps', sec: 'Chest, shoulders', pat: 'push', needs: ['rings'], lvl: 3, stress: ['shoulder', 'elbow'],
    start: 'Hold the rings at your sides in a support position, arms straight and rings turned out.',
    steps: ['Lower yourself until your upper arms are parallel to the floor.', 'Keep your elbows close and the rings by your ribs.', 'Press back to the top.'],
    tech: 'Build up with the support hold first.', easy: 'ring_support_hold', hard: null });
  E('ring_support_hold', 'Ring Support Hold', { m: 'triceps', sec: 'Shoulders, chest, core', pat: 'push', needs: ['rings'], lvl: 2, type: 'iso', timed: true, stress: ['shoulder'],
    start: 'Set the rings at hip height and jump up so your arms are straight at your sides.',
    steps: ['Lock your elbows and push down through the rings.', 'Keep your body tight and the rings by your hips.', 'Hold, then step down.'],
    tech: 'Turn the rings slightly outward. Keep your shoulders away from your ears.', easy: 'wall_handstand_hold', hard: 'ring_dip' });
  E('ring_triceps_extension', 'Ring Triceps Extension', { m: 'triceps', sec: 'Shoulders, core', pat: 'push', needs: ['rings'], lvl: 2, stress: ['elbow'],
    start: 'Lean forward holding rings with straight arms, body in a plank line.',
    steps: ['Bend your elbows to bring your forehead toward your hands.', 'Keep your upper arms still.', 'Press back to straight arms.'],
    tech: 'Go to the height that lets you do all the reps with control.', easy: 'bodyweight_skullcrusher', hard: null });
  E('ring_fallout', 'Ring Fallout', { m: 'core', sec: 'Shoulders, lats', pat: 'core', needs: ['rings'], lvl: 2, stress: ['back'],
    start: 'Kneel holding low rings in front of you, arms straight.',
    steps: ['Roll your arms forward as you lean.', 'Keep your body in one straight line.', 'Pull back to the start using your core.'],
    tech: 'Do not let your lower back sag. Reduce the range if it does.', easy: 'plank', hard: null });
  E('ring_knee_raise', 'Ring Hanging Knee Raise', { m: 'core', sec: 'Hip flexors, grip', pat: 'core', needs: ['rings'], lvl: 2,
    start: 'Hang from rings with straight arms.',
    steps: ['Lift your knees toward your chest.', 'Curl your pelvis up slightly.', 'Lower slowly.'],
    tech: 'Do not swing.', easy: 'hanging_knee_raise', hard: 'ring_hollow_hang' });
  E('ring_hollow_hang', 'Ring Hollow Hang', { m: 'core', sec: 'Lats, shoulders, grip', pat: 'core', needs: ['rings'], lvl: 3, type: 'iso', timed: true,
    start: 'Hang from rings and tuck your pelvis.',
    steps: ['Squeeze your glutes and point your toes.', 'Hold a hollow body shape.', 'Lower down when you start to swing.'],
    tech: 'Keep your arms straight and your shoulders active.', easy: 'ring_knee_raise', hard: null });
  E('ring_assisted_squat', 'Ring-Assisted Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['rings'], lvl: 1, stress: ['knee'],
    start: 'Hold the rings with your arms straight and stand with feet shoulder-width apart.',
    steps: ['Squat down as deep as is comfortable.', 'Use the rings only for balance.', 'Stand back up.'],
    tech: 'A good way to practise a deep squat or build toward a pistol squat.', easy: 'bodyweight_squat', hard: 'pistol_squat_assisted' });

  /* ---------- ATHLETIC / CONDITIONING ---------- */
  E('a_skip', 'A-Skip', { m: 'calves', sec: 'Hip flexors, coordination', pat: 'legs', lvl: 1, cardio: true, type: 'iso',
    start: 'Stand tall with a slight forward lean.',
    steps: ['Drive one knee up as you hop on the other foot.', 'Swing your arms opposite to your legs.', 'Skip forward in a smooth rhythm.'],
    tech: 'Stay light on the balls of your feet. It teaches running mechanics.', easy: 'march_in_place', hard: 'power_skip' });
  E('shuttle_run', 'Shuttle Run', { m: 'quads', sec: 'Glutes, calves, heart rate', pat: 'legs', lvl: 2, cardio: true, type: 'iso', stress: ['knee'],
    start: 'Mark two lines about 5 to 10 metres apart.',
    steps: ['Sprint to the far line and touch it.', 'Turn, stay low and sprint back.', 'Rest after each full round.'],
    tech: 'Plant your outside foot and keep your hips low on turns.', easy: 'high_knees', hard: null });
  E('single_leg_hop', 'Single-Leg Hop', { m: 'quads', sec: 'Calves, glutes, balance', pat: 'legs', lvl: 2, stress: ['knee'], cardio: true,
    start: 'Stand on one leg with a slight knee bend.',
    steps: ['Hop forward a short distance.', 'Land softly and hold for a second.', 'Switch legs.'],
    tech: 'Land quietly with your knee over your toes.', easy: 'pogo_hop', hard: 'lateral_bound' });
  E('box_jump', 'Box Jump', { m: 'quads', sec: 'Glutes, calves', pat: 'legs', needs: ['bench'], lvl: 2, stress: ['knee'], cardio: true,
    start: 'Stand facing a sturdy low bench or box, feet shoulder-width apart.',
    steps: ['Swing your arms back and dip into a quarter squat.', 'Jump up and land softly on the box with both feet.', 'Step down, do not jump down.'],
    tech: 'Land quietly with bent knees. A lower box is better than a higher one done badly.', easy: 'step_up', hard: 'tuck_jump' });
  E('lateral_step_up', 'Lateral Step-Up', { m: 'quads', sec: 'Glutes, balance', pat: 'legs', needs: ['bench'], lvl: 1, stress: ['knee'],
    start: 'Stand beside a sturdy bench, one foot on top.',
    steps: ['Push through the top foot to stand tall.', 'Lower under control.', 'Finish all reps, then switch sides.'],
    tech: 'Use the top leg only. Do not push off the floor foot.', easy: 'step_up', hard: null });
  E('lateral_bench_hop', 'Lateral Bench Hop', { m: 'calves', sec: 'Quads, glutes', pat: 'legs', needs: ['bench'], lvl: 2, cardio: true, stress: ['knee'],
    start: 'Stand beside a low bench.',
    steps: ['Hop over to the other side with both feet.', 'Land softly and go straight back.', 'Keep the rhythm quick.'],
    tech: 'Use a low obstacle first. Quiet landings are the goal.', easy: 'lateral_hop', hard: null });
  E('mountain_climber_sprint', 'Fast Mountain Climbers', { m: 'core', sec: 'Shoulders, hip flexors, heart rate', pat: 'core', lvl: 2, cardio: true,
    start: 'Start in a high plank, hands under shoulders.',
    steps: ['Drive one knee toward your chest.', 'Switch legs quickly, like sprinting.', 'Keep your hips low and your back flat.'],
    tech: 'Brace your core and keep the pace steady.', easy: 'mountain_climber', hard: 'cross_body_mountain_climber' });
  E('squat_jump_stick', 'Squat Jump and Stick', { m: 'quads', sec: 'Glutes, calves', pat: 'legs', lvl: 2, stress: ['knee'],
    start: 'Stand with feet shoulder-width apart.',
    steps: ['Squat and jump as high as you can.', 'Land softly in a squat.', 'Hold the landing for two seconds.'],
    tech: 'Control the landing. It trains the knees to absorb force.', easy: 'bodyweight_squat', hard: 'jump_squat_180' });
  E('bear_crawl_forward', 'Bear Crawl Forward', { m: 'shoulders', sec: 'Core, quads', pat: 'push', lvl: 2, cardio: true,
    start: 'Get on hands and toes with knees hovering just above the floor.',
    steps: ['Crawl forward moving opposite hand and foot together.', 'Keep your hips low.', 'Crawl back the same way.'],
    tech: 'Keep your back flat and move smoothly.', easy: 'bear_hold', hard: 'side_bear_crawl' });
  E('sprawl_to_jump', 'Sprawl to Jump', { m: 'quads', sec: 'Core, chest, heart rate', pat: 'legs', lvl: 2, cardio: true,
    start: 'Stand with feet shoulder-width apart.',
    steps: ['Drop your hands down and kick your feet back.', 'Pop your feet back under you.', 'Jump up with your arms overhead.'],
    tech: 'A burpee without the push-up, which makes it faster and easier on the shoulders.', easy: 'half_burpee', hard: 'burpee' });
  E('med_ball_free_slam', 'Pillow Slam', { m: 'core', sec: 'Shoulders, lats', pat: 'core', lvl: 1, cardio: true,
    start: 'Hold a cushion or a soft ball overhead.',
    steps: ['Slam it down hard in front of you.', 'Squat to pick it back up.', 'Raise it overhead again.'],
    tech: 'Use your whole body, not just your arms.', easy: null, hard: null });

  /* ---------- MORE DUMBBELL WORK ---------- */
  E('db_cuban_press', 'Dumbbell Cuban Press', { m: 'shoulders', sec: 'Rotator cuff, upper back', pat: 'push', needs: ['dumbbells'], lvl: 2, stress: ['shoulder'],
    start: 'Hold light dumbbells at your sides.',
    steps: ['Upright-row them to chest height with elbows high.', 'Rotate your forearms until the weights point up.', 'Press overhead, then reverse the path.'],
    tech: 'Use light weights. It works the small shoulder muscles.', easy: 'db_upright_row', hard: null });
  E('db_gorilla_row', 'Dumbbell Gorilla Row', { m: 'back', sec: 'Biceps, core', pat: 'pull', needs: ['dumbbells'], lvl: 2, stress: ['back'],
    start: 'Stand with feet wide, hinged over with a flat back, a dumbbell on the floor beside each foot.',
    steps: ['Row one dumbbell to your hip.', 'Lower it and row the other.', 'Keep your hips steady.'],
    tech: 'Brace your core and do not twist.', easy: 'db_row', hard: null });
  E('db_y_raise', 'Dumbbell Y Raise', { m: 'shoulders', sec: 'Traps, upper back', pat: 'pull', needs: ['dumbbells'], lvl: 1, stress: ['shoulder'],
    start: 'Lie face-down on an incline bench or hinge forward holding light dumbbells.',
    steps: ['Raise your arms diagonally into a Y.', 'Keep your thumbs pointing up.', 'Lower slowly.'],
    tech: 'Use very light weights and keep your neck relaxed.', easy: 'prone_y_raise', hard: null });
  E('db_alternating_curl', 'Alternating Dumbbell Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['dumbbells'], lvl: 1, type: 'iso', stress: ['elbow'], 
    start: 'Stand tall with a dumbbell in each hand, palms forward, elbows at your sides.',
    steps: ['Curl one dumbbell up to your shoulder.', 'Lower it slowly.', 'Curl the other arm.'],
    tech: 'Keep your elbows still and do not swing.', easy: null, hard: null });
  E('db_alternating_hammer_curl', 'Alternating Hammer Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['dumbbells'], lvl: 1, type: 'iso', stress: ['elbow'], 
    start: 'Stand tall with a dumbbell in each hand, palms facing your legs.',
    steps: ['Curl one dumbbell up with your thumb on top.', 'Lower it slowly.', 'Curl the other arm.'],
    tech: 'Keep your upper arms still at your sides.', easy: null, hard: null });
  E('db_alternating_front_raise', 'Alternating Dumbbell Front Raise', { m: 'shoulders', sec: 'Upper chest', pat: 'push', needs: ['dumbbells'], lvl: 1, type: 'iso', stress: ['shoulder'], 
    start: 'Stand tall with dumbbells in front of your thighs.',
    steps: ['Raise one arm straight to shoulder height.', 'Lower it slowly.', 'Raise the other arm.'],
    tech: 'Do not lean back or swing the weight.', easy: null, hard: null });
  E('db_alternating_shoulder_press', 'Alternating Dumbbell Shoulder Press', { m: 'shoulders', sec: 'Triceps', pat: 'push', needs: ['dumbbells'], lvl: 1, stress: ['shoulder'], 
    start: 'Dumbbells at your shoulders, palms forward, ribs down.',
    steps: ['Press one dumbbell straight overhead.', 'Lower it to your shoulder.', 'Press the other.'],
    tech: 'Keep your core tight and do not arch your back.', easy: null, hard: null });
  E('db_alternating_lateral_raise', 'Alternating Dumbbell Lateral Raise', { m: 'shoulders', sec: 'Traps', pat: 'push', needs: ['dumbbells'], lvl: 1, type: 'iso', stress: ['shoulder'], 
    start: 'Stand tall with dumbbells at your sides and a soft bend in your elbows.',
    steps: ['Raise one arm out to shoulder height.', 'Lower it slowly.', 'Raise the other arm.'],
    tech: 'Lead with your elbow and do not swing your body.', easy: null, hard: null });
  E('db_alternating_reverse_curl', 'Alternating Reverse Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['dumbbells'], lvl: 1, type: 'iso', stress: ['elbow', 'wrist'], 
    start: 'Stand tall with dumbbells in an overhand grip, palms facing back.',
    steps: ['Curl one dumbbell up with knuckles forward.', 'Lower it slowly.', 'Curl the other arm.'],
    tech: 'Keep your wrists straight and elbows at your sides.', easy: null, hard: null });
  E('db_cross_body_hammer_curl', 'Cross-Body Hammer Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['dumbbells'], lvl: 1, type: 'iso', stress: ['elbow'], 
    start: 'Stand tall with dumbbells at your sides, palms facing your legs.',
    steps: ['Curl one dumbbell across your chest.', 'Lower it slowly.', 'Switch arms.'],
    tech: 'Keep your upper arm still.', easy: null, hard: null });
  E('db_alternating_neutral_press', 'Alternating Neutral-Grip Press', { m: 'shoulders', sec: 'Triceps', pat: 'push', needs: ['dumbbells'], lvl: 1, stress: ['shoulder'], 
    start: 'Dumbbells at your shoulders, palms facing each other.',
    steps: ['Press one dumbbell straight up.', 'Lower it to your shoulder.', 'Press the other.'],
    tech: 'Brace your core and keep your ribs down.', easy: null, hard: null });
  E('backpack_tempo_squat', 'Backpack Tempo Squat', { m: 'quads', sec: 'Glutes, core', pat: 'legs', lvl: 1, stress: ['knee'], 
    start: 'Wear a loaded backpack on both shoulders, feet shoulder-width apart.',
    steps: ['Lower for three slow seconds.', 'Pause briefly at the bottom.', 'Stand up firmly.'],
    tech: 'Keep your chest up and your heels flat.', easy: null, hard: null });
  E('backpack_low_hold_squat', 'Backpack Front-Hold Squat', { m: 'quads', sec: 'Glutes, core', pat: 'legs', lvl: 1, stress: ['knee'], 
    start: 'Hold a loaded backpack in front of your thighs with both hands.',
    steps: ['Sit down and back with your chest up.', 'Keep your arms straight.', 'Stand tall.'],
    tech: 'Do not let the pack swing.', easy: null, hard: null });
  E('backpack_chest_press', 'Backpack Chest Press', { m: 'chest', sec: 'Triceps, front shoulders', pat: 'push', lvl: 1, stress: ['shoulder'], 
    start: 'Hold a loaded backpack at your chest by its sides.',
    steps: ['Push it straight out in front.', 'Hold for a moment.', 'Bring it back slowly.'],
    tech: 'Keep your shoulders down and your core tight.', easy: null, hard: null });
  E('backpack_upright_row', 'Backpack Upright Row', { m: 'shoulders', sec: 'Traps, biceps', pat: 'pull', lvl: 1, stress: ['shoulder'], 
    start: 'Hold a loaded backpack by its sides in front of your thighs.',
    steps: ['Pull it up close to your chest, elbows leading.', 'Pause.', 'Lower slowly.'],
    tech: 'Keep the pack close to your body.', easy: null, hard: null });
  E('backpack_eye_raise', 'Backpack Raise to Eye Level', { m: 'shoulders', sec: 'Upper chest', pat: 'push', lvl: 1, stress: ['shoulder'], 
    start: 'Hold a loaded backpack by its sides in front of your thighs.',
    steps: ['Lift it up in front of you to eye level.', 'Hold for a moment.', 'Lower slowly.'],
    tech: 'Do not lean back.', easy: null, hard: null });
  E('db_incline_fly', 'Dumbbell Incline Fly', { m: 'chest', sec: 'Front shoulders', pat: 'push', needs: ['dumbbells', 'bench'], lvl: 2, stress: ['shoulder'],
    start: 'Lie on an inclined bench holding dumbbells over your chest with a slight elbow bend.',
    steps: ['Open your arms in a wide arc.', 'Stop when you feel a stretch in your chest.', 'Squeeze to bring them back together.'],
    tech: 'Use a light weight. Keep the same elbow bend throughout.', easy: 'db_floor_fly', hard: null });
  E('db_neutral_press', 'Dumbbell Neutral-Grip Press', { m: 'chest', sec: 'Triceps, shoulders', pat: 'push', needs: ['dumbbells', 'bench'], lvl: 1,
    start: 'Lie on a bench with dumbbells held with palms facing each other.',
    steps: ['Lower until your elbows are just below the bench.', 'Keep your elbows tucked.', 'Press up.'],
    tech: 'A kinder grip for sore shoulders.', easy: 'floor_db_press', hard: 'db_bench_press' });
  E('db_tate_press', 'Dumbbell Tate Press', { m: 'triceps', sec: 'Chest', pat: 'push', needs: ['dumbbells', 'bench'], lvl: 2, stress: ['elbow'],
    start: 'Lie on a bench with dumbbells over your chest, palms facing your feet.',
    steps: ['Bend your elbows so the weights come toward your chest.', 'Keep your upper arms still and elbows pointing up.', 'Extend your arms.'],
    tech: 'Use a light weight and move slowly.', easy: 'db_skullcrusher', hard: null });
  E('db_incline_hammer_curl', 'Incline Hammer Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['dumbbells', 'bench'], lvl: 2,
    start: 'Sit back on an incline bench with dumbbells hanging at your sides, palms facing in.',
    steps: ['Curl up without moving your upper arms.', 'Squeeze at the top.', 'Lower to a full stretch.'],
    tech: 'The incline stretches the biceps at the start of each rep.', easy: 'hammer_curl', hard: null });
  E('db_front_squat', 'Dumbbell Front Squat', { m: 'quads', sec: 'Glutes, core', pat: 'legs', needs: ['dumbbells'], lvl: 2, stress: ['knee'],
    start: 'Hold two dumbbells at your shoulders, elbows forward.',
    steps: ['Squat down with your chest tall.', 'Keep the weights on your shoulders.', 'Drive up.'],
    tech: 'Keep your elbows up so you do not fold forward.', easy: 'goblet_squat', hard: null });
  E('db_walking_lunge', 'Dumbbell Walking Lunge', { m: 'quads', sec: 'Glutes, hamstrings', pat: 'legs', needs: ['dumbbells'], lvl: 2, stress: ['knee'],
    start: 'Hold a dumbbell in each hand at your sides.',
    steps: ['Step forward and lower your back knee toward the floor.', 'Push off the front foot into the next step.', 'Keep your torso upright.'],
    tech: 'Take long enough steps so your front shin stays vertical.', easy: 'walking_lunge', hard: null });
  E('db_curtsy_lunge', 'Dumbbell Curtsy Lunge', { m: 'glutes', sec: 'Quads, hips', pat: 'legs', needs: ['dumbbells'], lvl: 2, stress: ['knee'],
    start: 'Hold dumbbells at your sides or one at your chest.',
    steps: ['Step one leg diagonally behind the other.', 'Lower until your front thigh is about parallel.', 'Push back to standing.'],
    tech: 'Keep your hips square and your front knee tracking over your toes.', easy: 'curtsy_lunge', hard: null });
  E('db_sumo_deadlift', 'Dumbbell Sumo Deadlift', { m: 'glutes', sec: 'Hamstrings, inner thighs', pat: 'legs', needs: ['dumbbells'], lvl: 1, stress: ['back'],
    start: 'Stand with a wide stance holding one dumbbell between your legs.',
    steps: ['Hinge and lower the weight toward the floor.', 'Keep your chest up.', 'Stand and squeeze your glutes.'],
    tech: 'Push your knees out over your toes.', easy: 'kb_sumo_deadlift', hard: null });
  E('db_clean_and_press', 'Dumbbell Clean and Press', { m: 'shoulders', sec: 'Legs, back, whole body', pat: 'push', needs: ['dumbbells'], lvl: 2, stress: ['shoulder', 'back'], cardio: true,
    start: 'Stand with dumbbells hanging in front of your thighs.',
    steps: ['Hinge, then drive your hips and pull the weights to your shoulders.', 'Dip slightly and press overhead.', 'Lower under control.'],
    tech: 'Keep the weights close to your body.', easy: 'db_shoulder_press', hard: 'db_thruster' });
  E('db_devils_press', 'Devil’s Press', { m: 'shoulders', sec: 'Chest, glutes, heart rate', pat: 'push', needs: ['dumbbells'], lvl: 3, stress: ['back', 'shoulder'], cardio: true,
    start: 'Stand with a dumbbell in each hand.',
    steps: ['Do a push-up with hands on the dumbbells.', 'Jump your feet in and swing the weights overhead.', 'Lower and repeat.'],
    tech: 'Choose a light weight. It is very demanding.', easy: 'db_thruster', hard: null });
  E('db_waiter_carry', 'Dumbbell Waiter Carry', { m: 'core', sec: 'Shoulders, obliques', pat: 'core', needs: ['dumbbells'], lvl: 2, type: 'iso', timed: true, stress: ['shoulder'],
    start: 'Hold one dumbbell overhead with a straight arm.',
    steps: ['Walk slowly with your ribs down.', 'Keep your wrist stacked.', 'Switch arms halfway.'],
    tech: 'Do not lean away from the weight.', easy: 'db_suitcase_carry', hard: null });

  /* ---------- MORE BARBELL / BENCH ---------- */
  E('barbell_pause_squat', 'Barbell Pause Squat', { m: 'quads', sec: 'Glutes, core', pat: 'legs', needs: ['barbell'], lvl: 2, stress: ['knee', 'back'],
    start: 'Set the bar on your upper back in a rack, feet shoulder-width apart.',
    steps: ['Squat to depth and hold for two seconds.', 'Stay tight, do not relax at the bottom.', 'Drive up out of the hole.'],
    tech: 'The pause removes the bounce and builds strength out of the bottom.', easy: 'barbell_squat', hard: null });
  E('barbell_rack_pull', 'Barbell Rack Pull', { m: 'back', sec: 'Traps, glutes, hamstrings', pat: 'pull', needs: ['barbell'], lvl: 2, stress: ['back'],
    start: 'Set the bar on pins at knee height and stand close to it.',
    steps: ['Grip the bar and brace your core.', 'Stand tall by driving your hips forward.', 'Lower under control back to the pins.'],
    tech: 'Keep your back flat and the bar against your legs.', easy: 'barbell_rdl', hard: null });
  E('barbell_stiff_leg_deadlift', 'Barbell Stiff-Leg Deadlift', { m: 'hamstrings', sec: 'Glutes, back', pat: 'legs', needs: ['barbell'], lvl: 2, stress: ['back'],
    start: 'Stand holding the bar with a slight knee bend.',
    steps: ['Push your hips back and lower the bar along your legs.', 'Stop when you feel a strong hamstring stretch.', 'Stand tall.'],
    tech: 'Keep your back flat. Do not bounce.', easy: 'barbell_rdl', hard: null });
  E('barbell_front_raise', 'Barbell Front Raise', { m: 'shoulders', sec: 'Upper chest', pat: 'push', needs: ['barbell'], lvl: 1, stress: ['shoulder'],
    start: 'Hold a light bar in front of your thighs.',
    steps: ['Raise the bar to shoulder height.', 'Keep your arms nearly straight.', 'Lower slowly.'],
    tech: 'Do not swing. Use a light bar or plates.', easy: 'db_front_raise', hard: null });
  E('barbell_decline_press', 'Barbell Decline-Style Press', { m: 'chest', sec: 'Triceps, lower chest', pat: 'push', needs: ['barbell', 'bench'], lvl: 2, stress: ['shoulder'],
    start: 'Lie on a flat bench with your hips slightly raised by bridging.',
    steps: ['Lower the bar to your lower chest.', 'Press up.', 'Keep your hips stable.'],
    tech: 'A decline bench is better, but a hip bridge shifts the emphasis a little.', easy: 'barbell_bench_press', hard: null });
  E('barbell_jm_press', 'Barbell JM Press', { m: 'triceps', sec: 'Chest', pat: 'push', needs: ['barbell', 'bench'], lvl: 3, stress: ['elbow'],
    start: 'Lie on a bench holding the bar over your chest with a close grip.',
    steps: ['Lower the bar toward your chin by bending your elbows forward.', 'Stop just above your throat.', 'Press back up.'],
    tech: 'A hybrid of a close-grip press and a skullcrusher. Use a light weight.', easy: 'barbell_close_grip_press', hard: null });
  E('barbell_zercher_squat', 'Barbell Zercher Squat', { m: 'quads', sec: 'Glutes, core, upper back', pat: 'legs', needs: ['barbell'], lvl: 3, stress: ['knee', 'back'],
    start: 'Set the bar in the crook of your elbows against your chest.',
    steps: ['Squat down keeping your chest tall.', 'Keep your elbows pointing forward.', 'Drive up.'],
    tech: 'Use padding on the bar. It is uncomfortable but great for core strength.', easy: 'barbell_front_squat', hard: null });
  E('barbell_overhead_squat', 'Barbell Overhead Squat', { m: 'quads', sec: 'Shoulders, core, hips', pat: 'legs', needs: ['barbell'], lvl: 3, stress: ['knee', 'shoulder'],
    start: 'Hold a light bar overhead in a wide grip, arms locked.',
    steps: ['Squat down with the bar over your mid-foot.', 'Keep your arms strong.', 'Stand up.'],
    tech: 'Start with a broomstick or empty bar.', easy: 'barbell_front_squat', hard: null });

  /* ---------- MORE CABLE / MACHINE ---------- */
  E('high_to_low_cable_fly', 'High-to-Low Cable Fly', { m: 'chest', sec: 'Lower chest', pat: 'push', needs: ['cables'], lvl: 1, stress: ['shoulder'],
    start: 'Set both cables high. Stand in a split stance with a slight lean, handles in each hand.',
    steps: ['Bring the handles down and together in front of your hips.', 'Squeeze your chest.', 'Return slowly.'],
    tech: 'Keep a slight bend in your elbows.', easy: 'cable_fly', hard: null });
  E('cable_incline_fly', 'Cable Incline Fly', { m: 'chest', sec: 'Upper chest', pat: 'push', needs: ['cables', 'bench'], lvl: 2, stress: ['shoulder'],
    start: 'Set the cables low and lie on an inclined bench between them.',
    steps: ['Bring the handles up and together above your chest.', 'Squeeze.', 'Lower with control.'],
    tech: 'Keep constant tension on your chest.', easy: 'cable_fly', hard: null });
  E('cable_overhead_curl', 'Cable Overhead Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['cables'], lvl: 2,
    start: 'Set cables to head height and stand between them, arms out to the sides.',
    steps: ['Curl the handles toward your head.', 'Keep your upper arms level.', 'Straighten slowly.'],
    tech: 'Keep your elbows high.', easy: 'cable_curl', hard: null });
  E('cable_reverse_pushdown', 'Reverse-Grip Cable Pushdown', { m: 'triceps', sec: 'Forearms', pat: 'push', needs: ['cables'], lvl: 1, stress: ['elbow'],
    start: 'Hold a bar with an underhand grip at chest height.',
    steps: ['Press down until your arms are straight.', 'Keep your elbows tucked.', 'Return slowly.'],
    tech: 'Use less weight than a regular pushdown.', easy: 'triceps_pushdown', hard: null });
  E('cable_single_arm_row_standing', 'Standing Single-Arm Cable Row', { m: 'back', sec: 'Biceps, core', pat: 'pull', needs: ['cables'], lvl: 1,
    start: 'Stand facing the cable with a staggered stance, handle in one hand.',
    steps: ['Row the handle to your ribs.', 'Squeeze your shoulder blade back.', 'Return slowly without twisting.'],
    tech: 'Keep your torso square.', easy: 'seated_cable_row', hard: null });
  E('close_grip_lat_pulldown', 'Close-Grip Lat Pulldown', { m: 'back', sec: 'Biceps', pat: 'pull', needs: ['cables'], lvl: 1,
    start: 'Sit at the pulldown with a narrow handle, knees under the pad.',
    steps: ['Pull the handle to your upper chest.', 'Drive your elbows down and back.', 'Return slowly to a full stretch.'],
    tech: 'Do not lean back too far.', easy: 'lat_pulldown', hard: 'pullup' });
  E('wide_grip_cable_row', 'Wide-Grip Cable Row', { m: 'back', sec: 'Rear shoulders, traps', pat: 'pull', needs: ['cables'], lvl: 1,
    start: 'Sit at a cable row with a wide bar, chest up.',
    steps: ['Pull the bar to your upper belly or chest.', 'Flare your elbows slightly.', 'Return slowly.'],
    tech: 'Target the upper back. Do not swing.', easy: 'seated_cable_row', hard: null });
  E('leg_press_calf_raise', 'Leg Press Calf Raise', { m: 'calves', pat: 'legs', needs: ['machines'], lvl: 1,
    start: 'Sit at a leg press with the balls of your feet on the lower edge of the platform and legs straight.',
    steps: ['Press the platform away by pointing your toes.', 'Pause at the top.', 'Lower to a deep stretch.'],
    tech: 'Never lock your knees hard. Go slowly through the full range.', easy: 'calf_raise', hard: null });
  E('smith_incline_press', 'Smith Machine Incline Press', { m: 'chest', sec: 'Shoulders, triceps', pat: 'push', needs: ['machines', 'bench'], lvl: 1, stress: ['shoulder'],
    start: 'Set a bench at a low incline under the bar and unrack it.',
    steps: ['Lower the bar to your upper chest.', 'Press it back up.', 'Re-rack with control.'],
    tech: 'The fixed path lets you focus on pushing.', easy: 'machine_incline_press', hard: 'barbell_incline_press' });
  E('smith_split_squat', 'Smith Machine Split Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['machines'], lvl: 2, stress: ['knee'],
    start: 'Stand in a split stance with the bar across your upper back.',
    steps: ['Lower your back knee toward the floor.', 'Keep your front shin vertical.', 'Press up.'],
    tech: 'A more stable way to train one leg at a time.', easy: 'split_squat', hard: null });
  E('machine_chest_supported_row', 'Chest-Supported Machine Row', { m: 'back', sec: 'Biceps, rear shoulders', pat: 'pull', needs: ['machines'], lvl: 1,
    start: 'Sit with your chest on the pad and hold the handles.',
    steps: ['Pull the handles toward your ribs.', 'Squeeze your shoulder blades together.', 'Return slowly.'],
    tech: 'The pad takes your lower back out of the work.', easy: 'machine_row', hard: null });
  E('machine_glute_press', 'Machine Glute Press', { m: 'glutes', sec: 'Hamstrings, quads', pat: 'legs', needs: ['machines'], lvl: 1,
    start: 'Sit or lie in the machine with your feet high on the platform.',
    steps: ['Press the platform away through your heels.', 'Squeeze your glutes at the top.', 'Return slowly.'],
    tech: 'Place your feet higher to work your glutes more.', easy: 'glute_bridge', hard: null });

  /* ---------- BATCH 2: more of every kind (grip, traps, arms, legs, calisthenics skills, core, conditioning) ---------- */
  E('db_reverse_curl', 'Dumbbell Reverse Curl', { m: 'forearms', sec: 'Biceps', pat: 'pull', needs: ['dumbbells'], lvl: 1, stress: ['elbow'], start: 'Stand holding dumbbells with an overhand grip, arms at your sides.', steps: ['Curl the weights up keeping your palms facing down.', 'Pause at the top without letting your wrists bend.', 'Lower slowly.'], tech: 'Use lighter weights than a normal curl. It builds the top of the forearm.', easy: 'db_wrist_curl', hard: null });
  E('db_pronation_supination', 'Dumbbell Forearm Rotation', { m: 'forearms', sec: 'Wrist stability', pat: 'pull', needs: ['dumbbells'], lvl: 1, stress: ['wrist'], start: 'Sit with your forearm resting on your thigh holding a light dumbbell by one end.', steps: ['Rotate your palm up as far as is comfortable.', 'Rotate it down slowly.', 'Finish all reps, then switch arms.'], tech: 'Keep your forearm still and use a very light weight. Good for tennis and golfer elbow prevention.', easy: null, hard: null });
  E('db_finger_curl', 'Dumbbell Finger Curl', { m: 'forearms', sec: 'Grip', pat: 'pull', needs: ['dumbbells'], lvl: 1, start: 'Stand holding a dumbbell with your palms facing forward, fingers open.', steps: ['Let the weight roll down to your fingertips.', 'Curl your fingers back to close your hand.', 'Finish with a wrist curl, then repeat.'], tech: 'Slow reps build grip strength fast.', easy: 'db_wrist_curl', hard: null });
  E('db_static_hold', 'Dumbbell Static Hold', { m: 'forearms', sec: 'Grip, traps', pat: 'pull', needs: ['dumbbells'], lvl: 1, type: 'iso', timed: true, start: 'Pick up a heavy pair of dumbbells and stand tall.', steps: ['Hold them at your sides with your shoulders back and down.', 'Keep your grip tight.', 'Set them down when your grip gives out.'], tech: 'A simple test of grip. Use straps only if you want to train your back instead.', easy: 'db_farmer_carry', hard: null });
  E('towel_hang', 'Towel Hang', { m: 'forearms', sec: 'Back, shoulders', pat: 'pull', needs: ['pullup_bar'], lvl: 2, stress: ['shoulder'], type: 'iso', timed: true, start: 'Throw a towel over a pull-up bar and grip both ends.', steps: ['Hang with your arms straight.', 'Keep your shoulders active and your core tight.', 'Hold as long as you can.'], tech: 'The thick towel is much harder on your grip than the bar.', easy: 'dead_hang', hard: null });
  E('band_finger_extension', 'Band Finger Extension', { m: 'forearms', sec: 'Hands', pat: 'push', needs: ['bands'], lvl: 1, start: 'Put a small band or hair tie around your fingers and thumb.', steps: ['Open your hand wide against the band.', 'Hold for one second.', 'Close slowly.'], tech: 'Balances all the gripping you do. Great for climbers and lifters.', easy: null, hard: null });
  E('cable_wrist_curl', 'Cable Wrist Curl', { m: 'forearms', sec: 'Grip', pat: 'pull', needs: ['cables'], lvl: 1, start: 'Sit facing a low cable holding a short bar, forearms on your thighs.', steps: ['Curl your wrists up.', 'Squeeze at the top.', 'Lower slowly to a full stretch.'], tech: 'Keep your forearms still on your thighs.', easy: 'db_wrist_curl', hard: null });
  E('kb_bottoms_up_hold', 'Kettlebell Bottoms-Up Hold', { m: 'forearms', sec: 'Shoulders, core', pat: 'pull', needs: ['kettlebell'], lvl: 2, stress: ['wrist'], type: 'iso', timed: true, start: 'Hold a kettlebell by the handle with the bell pointing up.', steps: ['Keep your wrist straight and the bell balanced.', 'Stand tall with your elbow at your side.', 'Hold, then switch arms.'], tech: 'If the bell tips, lower the weight. It trains grip and shoulder stability.', easy: null, hard: 'kb_bottoms_up_press' });
  E('db_incline_shrug', 'Incline Dumbbell Shrug', { m: 'traps', sec: 'Upper back', pat: 'pull', needs: ['dumbbells', 'bench'], lvl: 1, start: 'Lie chest-down on an incline bench holding dumbbells with straight arms.', steps: ['Shrug your shoulder blades up and back.', 'Hold for one second.', 'Lower to a full stretch.'], tech: 'Chest support takes your lower back out of it.', easy: 'db_shrug', hard: null });
  E('kb_shrug', 'Kettlebell Shrug', { m: 'traps', sec: 'Grip', pat: 'pull', needs: ['kettlebell'], lvl: 1, start: 'Stand holding a kettlebell in each hand, arms straight.', steps: ['Lift your shoulders straight up toward your ears.', 'Pause at the top.', 'Lower slowly.'], tech: 'Do not roll your shoulders. Straight up and down.', easy: 'db_shrug', hard: null });
  E('machine_shrug', 'Machine Shrug', { m: 'traps', sec: 'Upper back', pat: 'pull', needs: ['machines'], lvl: 1, start: 'Stand in a shrug machine or use a loaded handle machine with straight arms.', steps: ['Shrug your shoulders up.', 'Squeeze for a second.', 'Lower with control.'], tech: 'A smooth path lets you go heavy and safe.', easy: 'barbell_shrug', hard: null });
  E('band_y_raise', 'Band Y Raise', { m: 'traps', sec: 'Rear delts, lower traps', pat: 'pull', needs: ['bands'], lvl: 1, stress: ['shoulder'], start: 'Hold a light band with both hands in front of you at hip height.', steps: ['Raise your arms in a Y shape above your head.', 'Pull the band apart slightly.', 'Lower slowly.'], tech: 'Think about pulling your shoulder blades down and back.', easy: null, hard: null });
  E('band_w_raise', 'Band W Raise', { m: 'shoulders', sec: 'Rear delts, upper back', pat: 'pull', needs: ['bands'], lvl: 1, stress: ['shoulder'], start: 'Hold a band with elbows bent at your sides, palms up.', steps: ['Pull the band apart by squeezing your shoulder blades.', 'Hold the W shape for a second.', 'Return slowly.'], tech: 'Keep your elbows close to your ribs.', easy: 'band_pull_apart', hard: null });
  E('db_preacher_curl', 'Dumbbell Preacher Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['dumbbells', 'bench'], lvl: 2, stress: ['elbow'], start: 'Rest your upper arm on an inclined bench, holding a dumbbell.', steps: ['Curl the weight up.', 'Squeeze at the top.', 'Lower slowly to a nearly straight arm.'], tech: 'The pad stops cheating. Do not drop into the bottom.', easy: 'db_curl', hard: null });
  E('db_drag_curl', 'Dumbbell Drag Curl', { m: 'biceps', sec: 'Rear delts', pat: 'pull', needs: ['dumbbells'], lvl: 2, start: 'Stand holding dumbbells with an underhand grip.', steps: ['Curl while sliding your elbows back.', 'Keep the weights close to your torso.', 'Lower slowly.'], tech: 'The elbows going back puts the focus on the biceps.', easy: 'db_curl', hard: null });
  E('barbell_drag_curl', 'Barbell Drag Curl', { m: 'biceps', sec: 'Rear delts', pat: 'pull', needs: ['barbell'], lvl: 2, start: 'Stand holding a barbell with an underhand grip.', steps: ['Pull your elbows back as you curl the bar up your body.', 'Keep the bar touching your torso.', 'Lower under control.'], tech: 'The bar travels up your body. A shorter, stronger range.', easy: 'barbell_curl', hard: null });
  E('cable_preacher_curl', 'Cable Preacher Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['cables', 'bench'], lvl: 2, stress: ['elbow'], start: 'Sit at a preacher bench with a low cable and a short bar.', steps: ['Curl the bar up.', 'Squeeze your biceps.', 'Lower under control.'], tech: 'The cable keeps tension on the muscle the whole time.', easy: 'cable_curl', hard: null });
  E('db_seated_alternating_curl', 'Seated Alternating Dumbbell Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['dumbbells', 'bench'], lvl: 1, start: 'Sit upright holding dumbbells at your sides.', steps: ['Curl one arm up while rotating your palm up.', 'Lower and curl the other arm.', 'Keep your torso still.'], tech: 'Sitting removes leg drive. Slow reps work best.', easy: 'db_curl', hard: null });
  E('db_21s_curl', 'Dumbbell 21s Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['dumbbells'], lvl: 2, start: 'Stand holding dumbbells with an underhand grip.', steps: ['Do 7 curls in the bottom half of the range.', 'Do 7 in the top half.', 'Finish with 7 full curls.'], tech: 'A burner. Use about half your normal weight.', easy: 'db_curl', hard: null });
  E('seated_db_calf_raise', 'Seated Dumbbell Calf Raise', { m: 'calves', sec: 'Soleus', pat: 'legs', needs: ['dumbbells', 'bench'], lvl: 1, start: 'Sit on a bench with a dumbbell resting on your thighs, the balls of your feet on the floor.', steps: ['Lift your heels as high as you can.', 'Pause at the top.', 'Lower to a deep stretch.'], tech: 'Bent knees train the soleus, the deeper calf muscle.', easy: 'calf_raise', hard: null });
  E('db_single_leg_calf_raise', 'Dumbbell Single-Leg Calf Raise', { m: 'calves', sec: 'Ankle stability', pat: 'legs', needs: ['dumbbells'], lvl: 2, start: 'Stand on one foot on a step edge holding a dumbbell and a wall or rail for balance.', steps: ['Rise up onto your toes.', 'Pause at the top.', 'Lower below the step level for a full stretch.'], tech: 'Slow and full range beats heavy and short.', easy: 'single_leg_calf_raise', hard: null });
  E('smith_calf_raise', 'Smith Machine Calf Raise', { m: 'calves', sec: 'Ankles', pat: 'legs', needs: ['machines'], lvl: 1, start: 'Stand with the balls of your feet on a plate under the bar, the bar on your upper back.', steps: ['Rise onto your toes.', 'Squeeze at the top.', 'Lower to a full stretch.'], tech: 'The fixed bar helps with balance so you can go heavy.', easy: 'calf_raise', hard: null });
  E('band_tibialis_raise', 'Band Tibialis Raise', { m: 'calves', sec: 'Shins', pat: 'legs', needs: ['bands'], lvl: 1, start: 'Sit with a band around the top of your foot, anchored in front.', steps: ['Pull your toes up toward your shin.', 'Hold for a second.', 'Lower slowly.'], tech: 'Strong shins help with shin splints and running.', easy: null, hard: null });
  E('eccentric_calf_drop', 'Eccentric Calf Drop', { m: 'calves', sec: 'Achilles', pat: 'legs', needs: ['bench'], lvl: 2, start: 'Stand on the edge of a step on both feet and rise onto your toes.', steps: ['Shift onto one leg.', 'Lower your heel slowly over four seconds.', 'Rise with both feet and repeat.'], tech: 'A well-proven move for Achilles tendon health.', easy: 'calf_raise', hard: 'single_leg_calf_raise' });
  E('calf_isometric_hold', 'Calf Raise Isometric Hold', { m: 'calves', sec: 'Achilles', pat: 'legs', lvl: 1, type: 'iso', timed: true, start: 'Stand on your toes with your hands on a wall.', steps: ['Rise to the top of a calf raise.', 'Hold without letting your heels drop.', 'Lower slowly when done.'], tech: 'Useful for calf and Achilles tendon strength.', easy: 'calf_raise', hard: null });
  E('db_stiff_leg_deadlift', 'Dumbbell Stiff-Leg Deadlift', { m: 'hamstrings', sec: 'Glutes, back', pat: 'legs', needs: ['dumbbells'], lvl: 1, stress: ['back'], start: 'Stand holding dumbbells in front of your thighs.', steps: ['Push your hips back with almost straight legs.', 'Lower the weights down your legs.', 'Stand tall.'], tech: 'Keep your back flat and feel your hamstrings stretch.', easy: 'romanian_deadlift', hard: null });
  E('db_kickstand_rdl', 'Dumbbell Kickstand Romanian Deadlift', { m: 'hamstrings', sec: 'Glutes', pat: 'legs', needs: ['dumbbells'], lvl: 2, stress: ['back'], start: 'Stand with most of your weight on the front leg and the back toe lightly on the floor, dumbbells in hand.', steps: ['Hinge forward on the front leg.', 'Lower the weights along your leg.', 'Squeeze your glute to stand.'], tech: 'A good halfway step to a single-leg deadlift.', easy: 'romanian_deadlift', hard: 'single_leg_rdl' });
  E('barbell_single_leg_rdl', 'Barbell Single-Leg Romanian Deadlift', { m: 'hamstrings', sec: 'Glutes, balance', pat: 'legs', needs: ['barbell'], lvl: 3, stress: ['back'], start: 'Hold a light barbell in front of your thighs and balance on one leg.', steps: ['Hinge forward as your free leg rises behind you.', 'Lower the bar to mid-shin.', 'Squeeze your glute and stand.'], tech: 'Keep your hips level.', easy: 'single_leg_rdl', hard: null });
  E('barbell_glute_bridge', 'Barbell Glute Bridge', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', needs: ['barbell'], lvl: 1, start: 'Sit on the floor with the bar over your hips on a pad, knees bent.', steps: ['Drive through your heels and lift your hips.', 'Squeeze your glutes at the top.', 'Lower slowly.'], tech: 'Roll the bar into position while seated. A pad avoids bruising.', easy: 'glute_bridge', hard: 'barbell_hip_thrust' });
  E('smith_hip_thrust', 'Smith Machine Hip Thrust', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', needs: ['machines', 'bench'], lvl: 2, start: 'Sit with your upper back on a bench and the bar over your hips.', steps: ['Drive your hips up.', 'Squeeze at the top.', 'Lower under control.'], tech: 'Chin tucked, ribs down. Stop when your body is straight.', easy: 'db_hip_thrust', hard: 'barbell_hip_thrust' });
  E('single_leg_machine_curl', 'Single-Leg Machine Hamstring Curl', { m: 'hamstrings', sec: 'Calves', pat: 'legs', needs: ['machines'], lvl: 2, start: 'Set up in a leg curl machine with one leg under the pad.', steps: ['Curl the pad toward your glutes.', 'Pause for a second.', 'Lower slowly.'], tech: 'Fixes imbalances between the legs.', easy: 'leg_curl', hard: null });
  E('band_glute_bridge_abduction', 'Banded Glute Bridge', { m: 'glutes', sec: 'Outer hips', pat: 'legs', needs: ['bands'], lvl: 1, start: 'Lie on your back with a band above your knees, feet flat.', steps: ['Lift your hips and push your knees out against the band.', 'Hold for a second.', 'Lower slowly.'], tech: 'Keep pressing your knees out the entire set.', easy: 'glute_bridge', hard: null });
  E('band_clamshell', 'Banded Clamshell', { m: 'glutes', sec: 'Outer hips', pat: 'legs', needs: ['bands'], lvl: 1, start: 'Lie on your side with knees bent and a band above your knees.', steps: ['Keep your feet together and open your top knee.', 'Do not roll your hips back.', 'Lower slowly.'], tech: 'Small and controlled. A key glute-med exercise.', easy: 'clamshell', hard: null });
  E('band_fire_hydrant', 'Banded Fire Hydrant', { m: 'glutes', sec: 'Outer hips', pat: 'legs', needs: ['bands'], lvl: 1, start: 'On hands and knees with a band above your knees.', steps: ['Lift one knee out to the side.', 'Keep your hips level.', 'Lower and repeat.'], tech: 'Do not twist your torso.', easy: 'fire_hydrant', hard: null });
  E('db_frog_pump', 'Dumbbell Frog Pump', { m: 'glutes', sec: 'Hips', pat: 'legs', needs: ['dumbbells'], lvl: 1, start: 'Lie on your back with the soles of your feet together and a dumbbell on your hips.', steps: ['Drive your hips up.', 'Squeeze your glutes at the top.', 'Lower and repeat quickly.'], tech: 'Great for a glute burn and a nice warm-up.', easy: 'frog_pump', hard: null });
  E('band_standing_hip_extension', 'Banded Standing Hip Extension', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', needs: ['bands'], lvl: 1, start: 'Stand with a band around your ankles, holding a support.', steps: ['Kick one leg straight back.', 'Squeeze your glute.', 'Return slowly.'], tech: 'Do not lean forward or arch your back.', easy: 'band_glute_kickback', hard: null });
  E('nordic_curl_negative', 'Nordic Curl Negative', { m: 'hamstrings', sec: 'Calves', pat: 'legs', needs: ['bench'], lvl: 3, stress: ['knee'], start: 'Kneel on a pad with your feet anchored under a sturdy bench or partner.', steps: ['Lower your torso toward the floor as slowly as you can.', 'Catch yourself with your hands.', 'Push back up with your arms.'], tech: 'One of the best hamstring strength exercises. Start with a few reps.', easy: 'nordic_curl_assisted', hard: null });
  E('barbell_box_squat', 'Barbell Box Squat', { m: 'quads', sec: 'Glutes, hamstrings', pat: 'legs', needs: ['barbell', 'bench'], lvl: 2, stress: ['back'], start: 'Set a bench behind you and the bar on your upper back.', steps: ['Sit back and down until you touch the bench.', 'Pause without relaxing.', 'Drive up with force.'], tech: 'Teaches depth and a strong hip drive.', easy: 'barbell_squat', hard: null });
  E('db_box_squat', 'Dumbbell Box Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['dumbbells', 'bench'], lvl: 1, start: 'Stand in front of a bench holding a dumbbell at your chest.', steps: ['Sit back until you touch the bench.', 'Keep your shins vertical.', 'Stand up powerfully.'], tech: 'A friendly way to learn squat depth.', easy: 'goblet_squat', hard: null });
  E('db_deficit_reverse_lunge', 'Deficit Reverse Lunge', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['dumbbells', 'bench'], lvl: 2, stress: ['knee'], start: 'Stand on a low step holding dumbbells.', steps: ['Step back off the step into a lunge.', 'Lower your back knee toward the floor.', 'Drive up through the front foot.'], tech: 'The extra depth works your glutes and hips.', easy: 'db_reverse_lunge', hard: null });
  E('single_leg_leg_extension', 'Single-Leg Leg Extension', { m: 'quads', sec: 'Knee stability', pat: 'legs', needs: ['machines'], lvl: 1, stress: ['knee'], start: 'Sit in a leg extension machine with one foot under the pad.', steps: ['Extend your knee until your leg is straight.', 'Squeeze your quad.', 'Lower slowly.'], tech: 'Do not swing the weight up.', easy: 'leg_extension', hard: null });
  E('spanish_squat_band', 'Spanish Squat', { m: 'quads', sec: 'Knee tendons', pat: 'legs', needs: ['bands'], lvl: 2, stress: ['knee'], start: 'Loop a strong band behind your knees and anchor it in front of you. Lean back against it.', steps: ['Sit down with your shins vertical.', 'Hold the position at the bottom.', 'Stand up slowly.'], tech: 'Famous for helping sore knees. Keep your shins upright.', easy: 'wall_sit', hard: null });
  E('band_terminal_knee_extension', 'Band Terminal Knee Extension', { m: 'quads', sec: 'Knee stability', pat: 'legs', needs: ['bands'], lvl: 1, stress: ['knee'], start: 'Anchor a band behind your knee and stand with your knee slightly bent.', steps: ['Straighten your knee against the band.', 'Squeeze your quad.', 'Return slowly.'], tech: 'A knee-friendly rehab and warm-up favourite.', easy: 'leg_extension', hard: null });
  E('barbell_hack_squat', 'Barbell Hack Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['barbell'], lvl: 2, stress: ['back', 'knee'], start: 'Hold a barbell behind your legs with straight arms.', steps: ['Squat down keeping your chest up.', 'Keep the bar close to your legs.', 'Stand tall.'], tech: 'A tough move for quads. Use light weight first.', easy: 'barbell_squat', hard: null });
  E('db_lateral_step_up', 'Dumbbell Lateral Step-Up', { m: 'quads', sec: 'Glutes, hips', pat: 'legs', needs: ['dumbbells', 'bench'], lvl: 2, stress: ['knee'], start: 'Stand beside a bench holding dumbbells.', steps: ['Step the near foot onto the bench.', 'Stand up fully.', 'Lower slowly and finish all reps.'], tech: 'Use only the top leg to push.', easy: 'lateral_step_up', hard: null });
  E('backpack_sumo_squat', 'Backpack Sumo Squat', { m: 'glutes', sec: 'Inner thighs, quads', pat: 'legs', needs: ['backpack'], lvl: 1, stress: ['knee'], start: 'Hold a loaded backpack in front with a wide stance.', steps: ['Sit down between your legs.', 'Keep your knees over your toes.', 'Stand up and squeeze your glutes.'], tech: 'A simple way to add load at home.', easy: 'sumo_squat', hard: null });
  E('backpack_bulgarian_split_squat', 'Backpack Bulgarian Split Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['backpack', 'bench'], lvl: 3, stress: ['knee'], start: 'Place your back foot on a bench and hold a loaded backpack.', steps: ['Lower straight down.', 'Keep your front shin vertical.', 'Drive up.'], tech: 'A hard move. Start without weight.', easy: 'bulgarian_split_squat', hard: null });
  E('backpack_pause_squat', 'Backpack Pause Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['backpack'], lvl: 2, stress: ['knee'], start: 'Hold a loaded backpack at your chest.', steps: ['Squat down and hold for two seconds.', 'Stay tight.', 'Stand up.'], tech: 'The pause builds strength at the bottom.', easy: 'backpack_goblet_squat', hard: null });
  E('db_squeeze_press', 'Dumbbell Squeeze Press', { m: 'chest', sec: 'Triceps', pat: 'push', needs: ['dumbbells', 'bench'], lvl: 1, start: 'Lie on a bench holding dumbbells together over your chest.', steps: ['Squeeze the dumbbells together hard.', 'Press them up and down while keeping them pressed together.', 'Keep your elbows tucked.'], tech: 'The constant squeeze keeps your chest working throughout.', easy: 'db_bench_press', hard: null });
  E('svend_press', 'Svend Press', { m: 'chest', sec: 'Front shoulders', pat: 'push', needs: ['dumbbells'], lvl: 1, start: 'Stand holding a dumbbell flat between your palms at chest height.', steps: ['Squeeze your palms together.', 'Press the dumbbell straight out.', 'Bring it back to your chest.'], tech: 'A great chest burner with a light weight.', easy: null, hard: null });
  E('machine_decline_press', 'Machine Decline Press', { m: 'chest', sec: 'Triceps', pat: 'push', needs: ['machines'], lvl: 1, start: 'Sit in a decline chest press machine.', steps: ['Press the handles forward.', 'Do not lock your elbows.', 'Return slowly.'], tech: 'Targets the lower chest.', easy: 'machine_chest_press', hard: null });
  E('band_incline_press', 'Band Incline Press', { m: 'chest', sec: 'Shoulders', pat: 'push', needs: ['bands'], lvl: 1, start: 'Anchor a band low behind you and press up and forward.', steps: ['Hold the handles at your chest.', 'Press up at about 45 degrees.', 'Return slowly.'], tech: 'Keep the band tension from start to finish.', easy: 'band_chest_press', hard: null });
  E('single_arm_cable_press', 'Single-Arm Cable Press', { m: 'chest', sec: 'Core, shoulders', pat: 'push', needs: ['cables'], lvl: 2, start: 'Stand in a split stance facing away from the cable, handle at chest height.', steps: ['Press the handle straight forward.', 'Resist the twist with your core.', 'Return slowly.'], tech: 'Your core works to resist rotation.', easy: 'cable_chest_press', hard: null });
  E('barbell_wide_grip_press', 'Wide-Grip Barbell Bench Press', { m: 'chest', sec: 'Front shoulders', pat: 'push', needs: ['barbell', 'bench'], lvl: 2, stress: ['shoulder'], start: 'Lie on a bench and hold the bar wider than normal.', steps: ['Lower to your chest.', 'Keep your forearms vertical.', 'Press up.'], tech: 'Use a bit less weight than a normal bench press.', easy: 'barbell_bench_press', hard: null });
  E('db_hex_press', 'Dumbbell Hex Press', { m: 'chest', sec: 'Triceps', pat: 'push', needs: ['dumbbells', 'bench'], lvl: 1, start: 'Lie on a bench with dumbbells pressed together over your chest.', steps: ['Lower them while keeping them touching.', 'Press up.', 'Keep the squeeze.'], tech: 'Similar to the squeeze press, with slightly different angles.', easy: 'db_squeeze_press', hard: null });
  E('pushup_plus', 'Push-Up Plus', { m: 'chest', sec: 'Serratus', pat: 'push', lvl: 1, stress: ['wrist'], start: 'Get into a normal push-up position.', steps: ['Do a push-up.', 'At the top, push your upper back toward the ceiling.', 'Lower and repeat.'], tech: 'The extra push works the muscles that keep your shoulder blades healthy.', easy: 'pushup', hard: null });
  E('decline_close_pushup', 'Decline Close-Grip Push-Up', { m: 'triceps', sec: 'Chest, shoulders', pat: 'push', needs: ['bench'], lvl: 2, stress: ['wrist'], start: 'Put your feet on a bench and your hands close together.', steps: ['Lower your chest to your hands.', 'Keep your elbows tucked.', 'Press up.'], tech: 'A tough triceps pushup.', easy: 'close_grip_pushup', hard: null });
  E('meadows_row', 'Meadows Row', { m: 'back', sec: 'Rear delts, biceps', pat: 'pull', needs: ['barbell'], lvl: 3, stress: ['back'], start: 'Stand side-on to a barbell anchored in the corner, hold the end of the bar.', steps: ['Hinge forward and row the end of the bar toward your hip.', 'Squeeze your lat.', 'Lower slowly.'], tech: 'Pull your elbow toward your back pocket.', easy: 'db_row', hard: null });
  E('yates_row', 'Yates Row', { m: 'back', sec: 'Biceps', pat: 'pull', needs: ['barbell'], lvl: 2, stress: ['back'], start: 'Hold a barbell with an underhand grip and stand with your torso at about 45 degrees.', steps: ['Pull the bar to your belly button.', 'Keep your elbows near your body.', 'Lower under control.'], tech: 'A more upright torso than a standard barbell row.', easy: 'barbell_row', hard: null });
  E('landmine_row', 'Landmine Row', { m: 'back', sec: 'Biceps', pat: 'pull', needs: ['barbell'], lvl: 2, stress: ['back'], start: 'Hold the end of a barbell anchored in a corner and hinge forward.', steps: ['Pull the end of the bar to your chest.', 'Squeeze your shoulder blades.', 'Lower slowly.'], tech: 'A friendly path for your lower back.', easy: 'barbell_row', hard: null });
  E('band_single_arm_pulldown', 'Band Single-Arm Pulldown', { m: 'back', sec: 'Biceps', pat: 'pull', needs: ['bands'], lvl: 1, start: 'Anchor a band high and kneel holding one end.', steps: ['Pull your elbow down to your side.', 'Squeeze your lat.', 'Return slowly.'], tech: 'Do not twist your torso.', easy: 'band_lat_pulldown', hard: null });
  E('inverted_row_wide', 'Wide Inverted Row', { m: 'back', sec: 'Rear shoulders', pat: 'pull', needs: ['pullup_bar'], lvl: 2, start: 'Hang under a low bar with a wide overhand grip.', steps: ['Pull your chest to the bar.', 'Squeeze your shoulder blades.', 'Lower slowly.'], tech: 'A wider grip hits the upper back more.', easy: 'inverted_row_bar', hard: null });
  E('inverted_row_underhand', 'Underhand Inverted Row', { m: 'back', sec: 'Biceps', pat: 'pull', needs: ['pullup_bar'], lvl: 1, start: 'Hang under a low bar with an underhand grip.', steps: ['Pull your chest to the bar.', 'Keep your body straight.', 'Lower slowly.'], tech: 'More biceps than the overhand version.', easy: 'inverted_row_bar', hard: null });
  E('inverted_row_feet_elevated', 'Feet-Elevated Inverted Row', { m: 'back', sec: 'Biceps, core', pat: 'pull', needs: ['pullup_bar', 'bench'], lvl: 2, start: 'Put your feet on a bench and hold a low bar.', steps: ['Pull your chest to the bar.', 'Keep your hips high.', 'Lower slowly.'], tech: 'A step up in difficulty.', easy: 'inverted_row_bar', hard: 'archer_pullup' });
  E('flexed_arm_hang', 'Flexed-Arm Hang', { m: 'back', sec: 'Biceps, grip', pat: 'pull', needs: ['pullup_bar'], lvl: 2, stress: ['elbow'], type: 'iso', timed: true, start: 'Jump up so your chin is above the bar.', steps: ['Hold your chin above the bar.', 'Keep your body still.', 'Lower slowly when done.'], tech: 'Builds the top of the pull-up.', easy: 'dead_hang', hard: null });
  E('chest_to_bar_pullup', 'Chest-to-Bar Pull-Up', { m: 'back', sec: 'Biceps, core', pat: 'pull', needs: ['pullup_bar'], lvl: 3, stress: ['elbow', 'shoulder'], start: 'Hang from a bar with a shoulder-width grip.', steps: ['Pull explosively until your chest touches the bar.', 'Lean back slightly.', 'Lower under control.'], tech: 'Master regular pull-ups first.', easy: 'pullup', hard: null });
  E('negative_pullup', 'Negative Pull-Up', { m: 'back', sec: 'Biceps', pat: 'pull', needs: ['pullup_bar'], lvl: 2, stress: ['elbow'], start: 'Jump or step so your chin is above the bar.', steps: ['Lower yourself as slowly as possible, 4 to 6 seconds.', 'Reach a full hang.', 'Reset and repeat.'], tech: 'The best way to build up to your first pull-up.', easy: 'scapular_pullup', hard: 'pullup' });
  E('assisted_pullup_band', 'Band-Assisted Pull-Up', { m: 'back', sec: 'Biceps', pat: 'pull', needs: ['pullup_bar', 'bands'], lvl: 1, stress: ['elbow'], start: 'Loop a band around the bar and put a knee or foot in it.', steps: ['Pull your chest toward the bar.', 'Control the way down.', 'Use a lighter band over time.'], tech: 'A good way to build up the strength for unassisted pull-ups.', easy: 'negative_pullup', hard: 'pullup' });
  E('l_sit_pullup', 'L-Sit Pull-Up', { m: 'back', sec: 'Core, hip flexors', pat: 'pull', needs: ['pullup_bar'], lvl: 3, stress: ['elbow'], start: 'Hang from a bar and lift your legs in front of you in an L shape.', steps: ['Keep your legs straight and up.', 'Pull your chest to the bar.', 'Lower slowly.'], tech: 'Very demanding. Be solid at pull-ups and L-sits first.', easy: 'pullup', hard: null });
  E('muscle_up_negative', 'Muscle-Up Negative', { m: 'back', sec: 'Triceps, chest', pat: 'pull', needs: ['pullup_bar'], lvl: 3, stress: ['shoulder', 'elbow'], start: 'Jump to the top position with your chest over the bar.', steps: ['Lower yourself over 4 to 5 seconds.', 'Control the transition.', 'Reach a full hang.'], tech: 'A step toward the bar muscle-up. Use a low bar.', easy: 'chest_to_bar_pullup', hard: null });
  E('db_lu_raise', 'Lu Raise', { m: 'shoulders', sec: 'Upper traps', pat: 'push', needs: ['dumbbells'], lvl: 2, stress: ['shoulder'], start: 'Stand holding light dumbbells at your sides.', steps: ['Raise your arms out to the sides.', 'Continue overhead in a smooth arc.', 'Lower the same way.'], tech: 'Light weights, slow tempo.', easy: 'db_lateral_raise', hard: null });
  E('db_leaning_lateral_raise', 'Leaning Lateral Raise', { m: 'shoulders', sec: 'Upper traps', pat: 'push', needs: ['dumbbells'], lvl: 1, start: 'Hold a support with one hand and lean away, a dumbbell in the other.', steps: ['Raise your arm out to the side.', 'Pause at shoulder height.', 'Lower slowly.'], tech: 'The lean keeps tension on the side delt at the bottom.', easy: 'db_lateral_raise', hard: null });
  E('band_w_to_y', 'Band Pull-Apart to Y', { m: 'shoulders', sec: 'Upper back', pat: 'pull', needs: ['bands'], lvl: 1, stress: ['shoulder'], start: 'Hold a band in front of you.', steps: ['Pull the band apart to chest height.', 'Raise your arms overhead in a Y.', 'Return slowly.'], tech: 'A good shoulder health move.', easy: 'band_pull_apart', hard: null });
  E('handstand_shoulder_tap', 'Wall Handstand Shoulder Tap', { m: 'shoulders', sec: 'Core, wrists', pat: 'push', lvl: 3, stress: ['wrist', 'shoulder'], start: 'Kick up into a handstand against a wall.', steps: ['Shift your weight to one arm.', 'Tap that shoulder with the other hand.', 'Switch sides.'], tech: 'Only try when you can hold the handstand comfortably.', easy: 'wall_handstand_hold', hard: null });
  E('wall_handstand_pushup', 'Wall Handstand Push-Up', { m: 'shoulders', sec: 'Triceps, upper chest', pat: 'push', lvl: 3, stress: ['shoulder', 'wrist'], start: 'Kick up with your belly facing the wall.', steps: ['Lower your head toward the floor under control.', 'Keep your body straight.', 'Press back up.'], tech: 'Build up with pike push-ups first. Use a pad under your head.', easy: 'elevated_pike_pushup', hard: null });
  E('frog_stand', 'Frog Stand', { m: 'shoulders', sec: 'Core, wrists', pat: 'push', lvl: 2, stress: ['wrist'], type: 'iso', timed: true, start: 'Squat down and place your hands on the floor.', steps: ['Rest your knees on the backs of your upper arms.', 'Lean forward and lift your feet.', 'Hold for time.'], tech: 'A first step to handstands and arm balances.', easy: 'wall_walk', hard: null });
  E('crow_pose_hold', 'Crow Pose Hold', { m: 'shoulders', sec: 'Core, wrists', pat: 'push', lvl: 2, stress: ['wrist'], type: 'iso', timed: true, start: 'Squat with your hands flat on the floor, fingers spread.', steps: ['Bend your elbows and place your knees on your upper arms.', 'Lean forward until your feet lift.', 'Hold, then lower with control.'], tech: 'Place a cushion in front of your face in case you fall.', easy: 'frog_stand', hard: null });
  E('tuck_planche_hold', 'Tuck Planche Hold', { m: 'shoulders', sec: 'Chest, core', pat: 'push', lvl: 3, stress: ['wrist', 'shoulder'], type: 'iso', timed: true, start: 'Squat with your hands on the floor beside your hips.', steps: ['Lean forward and lift your feet and knees off the floor.', 'Keep your arms straight.', 'Hold, then lower.'], tech: 'A challenging static hold. Work up with the planche lean.', easy: 'planche_lean_hold', hard: null });
  E('kb_bottoms_up_press', 'Kettlebell Bottoms-Up Press', { m: 'shoulders', sec: 'Core, grip', pat: 'push', needs: ['kettlebell'], lvl: 3, stress: ['shoulder', 'wrist'], start: 'Hold a kettlebell upside down in the rack position.', steps: ['Press the bell overhead keeping it balanced.', 'Stay tight.', 'Lower slowly.'], tech: 'Use a light bell. It is great for shoulder stability.', easy: 'kb_press', hard: null });
  E('kb_arnold_press', 'Kettlebell Arnold Press', { m: 'shoulders', sec: 'Triceps', pat: 'push', needs: ['kettlebell'], lvl: 2, stress: ['shoulder'], start: 'Hold a kettlebell by the horns in front of your chest.', steps: ['Rotate your palms away as you press.', 'Reach overhead.', 'Reverse the move down.'], tech: 'Slow reps train the shoulder through a bigger range.', easy: 'kb_press', hard: null });
  E('cable_lateral_behind_back', 'Cable Lateral Raise Behind the Back', { m: 'shoulders', sec: 'Upper traps', pat: 'push', needs: ['cables'], lvl: 2, start: 'Stand side-on to a low cable, handle across your body behind your back.', steps: ['Raise your arm out to the side.', 'Pause at shoulder height.', 'Lower slowly.'], tech: 'The cable keeps tension at the bottom.', easy: 'cable_lateral_raise', hard: null });
  E('bench_dip_feet_elevated', 'Feet-Elevated Bench Dip', { m: 'triceps', sec: 'Chest, shoulders', pat: 'push', needs: ['bench'], lvl: 2, stress: ['shoulder', 'wrist'], start: 'Hands on a bench behind you, heels on another surface.', steps: ['Lower until your elbows are at 90 degrees.', 'Keep your back close to the bench.', 'Press up.'], tech: 'Skip this if it bothers your shoulders.', easy: 'bench_dip', hard: null });
  E('db_close_grip_press', 'Dumbbell Close-Grip Press', { m: 'triceps', sec: 'Chest', pat: 'push', needs: ['dumbbells', 'bench'], lvl: 1, stress: ['elbow'], start: 'Lie on a bench with dumbbells held together over your chest.', steps: ['Lower with your elbows tucked.', 'Press up.', 'Keep your palms facing each other.'], tech: 'A pressing move that leans on the triceps.', easy: 'db_bench_press', hard: null });
  E('cable_cross_body_triceps', 'Cable Cross-Body Triceps Extension', { m: 'triceps', sec: 'Shoulders', pat: 'push', needs: ['cables'], lvl: 2, stress: ['elbow'], start: 'Stand side-on to a high cable and hold the handle with the opposite hand.', steps: ['Push the handle down and across your body.', 'Squeeze your triceps.', 'Return slowly.'], tech: 'A different angle for the triceps.', easy: 'triceps_pushdown', hard: null });
  E('band_skullcrusher', 'Band Skullcrusher', { m: 'triceps', sec: 'Shoulders', pat: 'push', needs: ['bands'], lvl: 1, stress: ['elbow'], start: 'Lie on your back with a band anchored above your head.', steps: ['Bend your elbows to bring your hands to your forehead.', 'Extend your arms.', 'Keep your upper arms still.'], tech: 'Elbow-friendly with lighter bands.', easy: 'db_skullcrusher', hard: null });
  E('barbell_rollout', 'Barbell Rollout', { m: 'core', sec: 'Lats, shoulders', pat: 'core', needs: ['barbell'], lvl: 3, stress: ['back'], start: 'Kneel holding a loaded barbell with small plates.', steps: ['Roll the bar forward keeping your back flat.', 'Go as far as you can with control.', 'Pull back using your core.'], tech: 'Do not let your hips sag.', easy: 'plank', hard: null });
  E('cable_side_bend', 'Cable Side Bend', { m: 'core', sec: 'Obliques', pat: 'core', needs: ['cables'], lvl: 1, start: 'Stand holding a low cable handle in one hand.', steps: ['Bend sideways away from the cable.', 'Return upright.', 'Do all reps, then switch.'], tech: 'Move only your torso.', easy: 'side_plank', hard: null });
  E('landmine_rotation', 'Landmine Rotation', { m: 'core', sec: 'Shoulders, obliques', pat: 'core', needs: ['barbell'], lvl: 2, start: 'Stand holding the end of a barbell anchored in a corner.', steps: ['Swing the bar side to side by rotating your torso.', 'Keep your arms mostly straight.', 'Move with control.'], tech: 'A strong, safe twist.', easy: 'russian_twist', hard: null });
  E('plank_pull_through_db', 'Plank Dumbbell Pull-Through', { m: 'core', sec: 'Lats, shoulders', pat: 'core', needs: ['dumbbells'], lvl: 2, start: 'High plank with a dumbbell on the floor beside one hand.', steps: ['Reach across and drag the dumbbell under your body.', 'Switch hands.', 'Keep your hips steady.'], tech: 'Wide feet help stability.', easy: 'plank_shoulder_tap', hard: null });
  E('weighted_plank_backpack', 'Backpack Weighted Plank', { m: 'core', sec: 'Shoulders', pat: 'core', needs: ['backpack'], lvl: 2, type: 'iso', timed: true, start: 'Place a loaded backpack on your upper back and get into a plank.', steps: ['Brace your core.', 'Hold a flat body line.', 'Rest when your form slips.'], tech: 'Add weight slowly.', easy: 'plank', hard: null });
  E('hanging_l_sit', 'Hanging L-Sit', { m: 'core', sec: 'Hip flexors, grip', pat: 'core', needs: ['pullup_bar'], lvl: 3, type: 'iso', timed: true, start: 'Hang from a bar with straight arms.', steps: ['Lift your straight legs to horizontal.', 'Hold the shape.', 'Lower slowly.'], tech: 'Build up with knee raises first.', easy: 'hanging_leg_raise', hard: null });
  E('decline_situp', 'Decline Sit-Up', { m: 'core', sec: 'Hip flexors', pat: 'core', needs: ['bench'], lvl: 2, stress: ['back'], start: 'Hook your feet under a decline bench or secure a flat bench.', steps: ['Curl your torso up.', 'Keep your chin off your chest.', 'Lower slowly.'], tech: 'Hands across the chest. Do not pull on your neck.', easy: 'situp', hard: null });
  E('bench_leg_raise', 'Bench Leg Raise', { m: 'core', sec: 'Hip flexors', pat: 'core', needs: ['bench'], lvl: 2, start: 'Lie on a bench holding the sides behind your head.', steps: ['Lift your straight legs to vertical.', 'Lower without touching the floor.', 'Keep your lower back flat.'], tech: 'Bend your knees if your back arches.', easy: 'leg_raise', hard: null });
  E('dragon_flag_negative', 'Dragon Flag Negative', { m: 'core', sec: 'Lats, glutes', pat: 'core', needs: ['bench'], lvl: 3, stress: ['back'], start: 'Lie on a bench holding behind your head, body vertical.', steps: ['Lower your whole body slowly as one straight line.', 'Stop before your back arches.', 'Bring your knees in to return.'], tech: 'Very advanced. Lower for several seconds.', easy: 'dragon_flag_tuck', hard: null });
  E('copenhagen_plank', 'Copenhagen Plank', { m: 'core', sec: 'Inner thighs, obliques', pat: 'core', needs: ['bench'], lvl: 3, type: 'iso', timed: true, start: 'Lie on your side with your top leg on a bench and your body off the floor.', steps: ['Lift your hips so your body forms a line.', 'Hold.', 'Lower slowly.'], tech: 'Use your knee on the bench to make it easier.', easy: 'side_plank', hard: null });
  E('bench_knee_tuck', 'Bench Knee Tuck', { m: 'core', sec: 'Hip flexors', pat: 'core', needs: ['bench'], lvl: 2, start: 'Sit on the edge of a bench holding the sides.', steps: ['Lean back and extend your legs.', 'Pull your knees in.', 'Extend again.'], tech: 'Keep your chest up.', easy: 'reverse_crunch', hard: null });
  E('db_side_plank_row', 'Side Plank Row', { m: 'core', sec: 'Back, shoulders', pat: 'core', needs: ['dumbbells'], lvl: 3, stress: ['shoulder'], start: 'In a side plank with a dumbbell in your top hand.', steps: ['Row the dumbbell to your ribs.', 'Keep your hips high.', 'Lower slowly.'], tech: 'Use a light weight.', easy: 'side_plank', hard: null });
  E('depth_drop_land', 'Depth Drop and Land', { m: 'quads', sec: 'Calves, glutes', pat: 'legs', needs: ['bench'], lvl: 2, stress: ['knee'], cardio: true, start: 'Stand on a low bench or step.', steps: ['Step off and land softly on both feet.', 'Absorb the landing in a squat.', 'Hold for two seconds.'], tech: 'Great for learning how to land safely.', easy: 'squat_jump_stick', hard: null });
  E('box_step_over', 'Box Step-Over', { m: 'quads', sec: 'Glutes, calves', pat: 'legs', needs: ['bench'], lvl: 1, stress: ['knee'], cardio: true, start: 'Stand beside a bench.', steps: ['Step up and over to the other side.', 'Step down with control.', 'Repeat in the other direction.'], tech: 'Moves you in a new plane. Good for conditioning.', easy: 'step_up', hard: null });
  E('skater_bound_stick', 'Skater Bound and Stick', { m: 'glutes', sec: 'Outer hips, quads', pat: 'legs', lvl: 2, stress: ['knee'], start: 'Stand on one leg.', steps: ['Bound sideways to the other leg.', 'Land softly and hold.', 'Bound back.'], tech: 'Stay low and balanced on the landing.', easy: 'skater_hop', hard: 'lateral_bound' });
  E('skip_for_height', 'Skip for Height', { m: 'calves', sec: 'Quads, glutes', pat: 'legs', lvl: 2, cardio: true, start: 'Skip forward with big arm swings.', steps: ['Drive your knee and opposite arm up.', 'Land softly.', 'Repeat with the other side.'], tech: 'Smooth rhythm. It trains explosiveness.', easy: 'a_skip', hard: 'power_skip' });
  E('carioca_run', 'Carioca', { m: 'glutes', sec: 'Hips, calves', pat: 'legs', lvl: 1, cardio: true, start: 'Stand sideways with feet apart.', steps: ['Cross one foot in front, then behind.', 'Rotate your hips.', 'Move sideways quickly.'], tech: 'Great for coordination.', easy: 'lateral_shuffle', hard: null });
  E('backpedal_run', 'Backpedal', { m: 'quads', sec: 'Hamstrings, calves', pat: 'legs', lvl: 1, cardio: true, start: 'Mark a 10-metre line.', steps: ['Run backward with short strides.', 'Look over your shoulder.', 'Turn and run forward.'], tech: 'Check the space behind you first.', easy: null, hard: null });
  E('burpee_pullup', 'Burpee Pull-Up', { m: 'back', sec: 'Chest, legs, heart rate', pat: 'pull', needs: ['pullup_bar'], lvl: 3, stress: ['shoulder'], cardio: true, start: 'Stand beneath a pull-up bar.', steps: ['Do a burpee.', 'Jump to the bar and do a pull-up.', 'Lower and repeat.'], tech: 'Very demanding. Reduce the reps.', easy: 'burpee', hard: null });
  E('db_burpee_deadlift', 'Dumbbell Burpee Deadlift', { m: 'hamstrings', sec: 'Whole body', pat: 'legs', needs: ['dumbbells'], lvl: 3, stress: ['back'], cardio: true, start: 'Stand with a dumbbell on the floor in front of you.', steps: ['Do a burpee with hands on the dumbbell.', 'Stand while holding the dumbbell.', 'Reset.'], tech: 'Use light weights.', easy: 'burpee', hard: null });
  E('stair_sprint', 'Stair Sprint', { m: 'quads', sec: 'Glutes, calves, heart rate', pat: 'legs', lvl: 2, stress: ['knee'], cardio: true, start: 'Stand at the bottom of a flight of stairs.', steps: ['Sprint up two steps at a time.', 'Walk back down.', 'Rest and repeat.'], tech: 'Do not run down. Walk.', easy: 'step_up', hard: null });
  E('bear_crawl_sprint', 'Bear Crawl Sprint', { m: 'shoulders', sec: 'Core, quads', pat: 'push', lvl: 3, stress: ['wrist'], cardio: true, start: 'Get into a bear crawl.', steps: ['Crawl quickly forward.', 'Keep your hips low.', 'Crawl back at a steady pace.'], tech: 'Short bursts only.', easy: 'bear_crawl_forward', hard: null });
  E('kb_clean_and_press', 'Kettlebell Clean and Press', { m: 'shoulders', sec: 'Whole body', pat: 'push', needs: ['kettlebell'], lvl: 3, stress: ['shoulder'], cardio: true, start: 'Hike the bell back.', steps: ['Clean the bell to the rack.', 'Press it overhead.', 'Lower and repeat.'], tech: 'Do both movements smoothly.', easy: 'kb_clean', hard: null });
  E('kb_lunge_forward', 'Kettlebell Goblet Forward Lunge', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['kettlebell'], lvl: 2, stress: ['knee'], start: 'Hold a kettlebell at your chest.', steps: ['Step forward and lower your back knee.', 'Push back to the start.', 'Alternate legs.'], tech: 'Keep your chest tall.', easy: 'forward_lunge', hard: null });
  E('kb_goblet_lateral_lunge', 'Kettlebell Goblet Lateral Lunge', { m: 'glutes', sec: 'Inner thighs, quads', pat: 'legs', needs: ['kettlebell'], lvl: 2, stress: ['knee'], start: 'Hold a kettlebell at your chest.', steps: ['Step wide to one side.', 'Sit your hips back.', 'Push back to center.'], tech: 'Keep your toes forward.', easy: 'lateral_lunge', hard: null });
  E('kb_hip_thrust', 'Kettlebell Hip Thrust', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', needs: ['kettlebell'], lvl: 1, start: 'Sit with your upper back on a bench and the bell on your hips.', steps: ['Lift your hips.', 'Squeeze your glutes.', 'Lower.'], tech: 'Hold the bell in place with both hands.', easy: 'glute_bridge', hard: 'db_hip_thrust' });
  E('kb_pullover', 'Kettlebell Pullover', { m: 'back', sec: 'Chest', pat: 'pull', needs: ['kettlebell'], lvl: 2, stress: ['shoulder'], start: 'Lie on your back holding the bell upright over your chest.', steps: ['Lower it behind your head.', 'Keep your ribs down.', 'Pull back over your chest.'], tech: 'Use a light bell.', easy: 'db_pullover', hard: null });
  E('kb_good_morning', 'Kettlebell Good Morning', { m: 'hamstrings', sec: 'Glutes, lower back', pat: 'legs', needs: ['kettlebell'], lvl: 1, stress: ['back'], start: 'Hold a kettlebell at your chest.', steps: ['Hinge at the hips.', 'Keep your back flat.', 'Stand up.'], tech: 'Move slowly.', easy: 'band_good_morning', hard: null });
  E('kb_staggered_deadlift', 'Kettlebell Staggered Deadlift', { m: 'hamstrings', sec: 'Glutes', pat: 'legs', needs: ['kettlebell'], lvl: 2, stress: ['back'], start: 'Stand with one foot slightly behind.', steps: ['Hinge and lower the bell.', 'Keep your hips square.', 'Stand tall.'], tech: 'A bridge to single-leg deadlifts.', easy: 'kb_deadlift', hard: 'kb_single_leg_rdl' });
  E('kb_side_bend', 'Kettlebell Side Bend', { m: 'core', sec: 'Obliques', pat: 'core', needs: ['kettlebell'], lvl: 1, start: 'Hold a kettlebell in one hand at your side.', steps: ['Bend sideways toward the weight.', 'Return to upright.', 'Switch sides.'], tech: 'Do not lean forward.', easy: 'side_plank', hard: null });
  E('ring_body_saw', 'Ring Body Saw', { m: 'core', sec: 'Shoulders, lats', pat: 'core', needs: ['rings'], lvl: 3, stress: ['back', 'shoulder'], start: 'Plank with your forearms on the rings.', steps: ['Slide your body forward and back a few centimetres.', 'Keep your body straight.', 'Control the movement.'], tech: 'Unstable and hard. Start with a small range.', easy: 'plank', hard: null });
  E('ring_hamstring_curl', 'Ring Hamstring Curl', { m: 'hamstrings', sec: 'Glutes, core', pat: 'legs', needs: ['rings'], lvl: 2, start: 'Lie on your back with your heels in low rings.', steps: ['Lift your hips.', 'Curl your heels toward your glutes.', 'Extend slowly.'], tech: 'Keep your hips up the entire time.', easy: 'slider_hamstring_curl', hard: null });
  E('ring_inverted_hang', 'Ring Inverted Hang', { m: 'back', sec: 'Shoulders, core', pat: 'pull', needs: ['rings'], lvl: 3, stress: ['shoulder'], type: 'iso', timed: true, start: 'Hang from rings and tuck your knees to your chest.', steps: ['Rotate your hips up.', 'Hang inverted with your legs extended.', 'Lower slowly.'], tech: 'Use a spotter and mats until it feels solid.', easy: 'ring_hollow_hang', hard: null });
  E('ring_l_sit', 'Ring L-Sit', { m: 'core', sec: 'Triceps, shoulders', pat: 'core', needs: ['rings'], lvl: 3, stress: ['shoulder'], type: 'iso', timed: true, start: 'Support yourself on the rings with straight arms.', steps: ['Lift your legs straight out in front.', 'Keep your arms locked.', 'Hold the position.'], tech: 'Hard but effective. Start with tucked knees.', easy: 'ring_support_hold', hard: null });
  E('ring_turnout_pushup', 'Ring Turn-Out Push-Up', { m: 'chest', sec: 'Shoulders, triceps', pat: 'push', needs: ['rings'], lvl: 3, stress: ['shoulder', 'wrist'], start: 'Set the rings low.', steps: ['Do a push-up.', 'Rotate the rings outward at the top.', 'Lower with control.'], tech: 'Stabilises your shoulders.', easy: 'ring_pushup', hard: null });
  E('ring_dip_negative', 'Ring Dip Negative', { m: 'triceps', sec: 'Chest, shoulders', pat: 'push', needs: ['rings'], lvl: 3, stress: ['shoulder'], start: 'Hold the rings in support.', steps: ['Lower yourself slowly over 4 to 5 seconds.', 'Keep the rings close.', 'Step down to reset.'], tech: 'Build toward your first ring dip.', easy: 'ring_support_hold', hard: 'ring_dip' });

  /* ---------- BATCH 3: gym machines, cables, barbell, dumbbell, calisthenics skills, conditioning ---------- */
  E('plate_loaded_chest_press', 'Plate-Loaded Chest Press', { m: 'chest', sec: 'Triceps, front shoulders', pat: 'push', needs: ['machines'], lvl: 1, stress: ['shoulder'], start: 'Sit with your back flat against the pad and the handles at mid-chest.', steps: ['Press the handles forward until your arms are almost straight.', 'Squeeze your chest at the front.', 'Return slowly until you feel a stretch across your chest.'], tech: 'Each arm works on its own, which evens out strength differences.', easy: 'machine_chest_press', hard: 'db_bench_press' });
  E('plate_loaded_incline_press', 'Plate-Loaded Incline Press', { m: 'chest', sec: 'Upper chest, shoulders', pat: 'push', needs: ['machines'], lvl: 1, stress: ['shoulder'], start: 'Sit in the incline press machine with your back firmly against the pad.', steps: ['Press the handles up and forward.', 'Pause at the top.', 'Lower under control.'], tech: 'Adjust the seat so the handles line up with your upper chest.', easy: 'machine_incline_press', hard: 'barbell_incline_press' });
  E('single_arm_chest_press_machine', 'Single-Arm Machine Chest Press', { m: 'chest', sec: 'Triceps, core', pat: 'push', needs: ['machines'], lvl: 1, start: 'Sit in a chest press machine and hold one handle.', steps: ['Press forward.', 'Resist twisting your torso.', 'Return slowly, then switch arms.'], tech: 'Do the same number on each side.', easy: 'machine_chest_press', hard: null });
  E('plate_loaded_high_row', 'High Row Machine', { m: 'back', sec: 'Rear delts, biceps', pat: 'pull', needs: ['machines'], lvl: 1, start: 'Sit chest-on-pad with the handles above your chest level.', steps: ['Pull the handles toward your upper chest.', 'Drive your elbows down and back.', 'Return to a full stretch.'], tech: 'Good for the upper back and lats.', easy: 'machine_row', hard: null });
  E('plate_loaded_low_row', 'Low Row Machine', { m: 'back', sec: 'Biceps, rear delts', pat: 'pull', needs: ['machines'], lvl: 1, start: 'Sit chest-on-pad with the handles near the bottom.', steps: ['Pull the handles toward your hips.', 'Squeeze your back.', 'Return slowly.'], tech: 'Keep your chest against the pad the whole time.', easy: 'machine_row', hard: null });
  E('machine_wide_pulldown', 'Wide-Grip Pulldown Machine', { m: 'back', sec: 'Biceps, rear shoulders', pat: 'pull', needs: ['machines'], lvl: 1, start: 'Sit with your thighs under the pads and grip the wide handles.', steps: ['Pull the handles to your upper chest.', 'Squeeze your shoulder blades down.', 'Return to a full stretch.'], tech: 'Do not lean back far.', easy: 'lat_pulldown', hard: 'wide_pullup' });
  E('machine_neutral_pulldown', 'Neutral-Grip Pulldown Machine', { m: 'back', sec: 'Biceps', pat: 'pull', needs: ['machines'], lvl: 1, start: 'Sit and take the neutral-grip handles.', steps: ['Pull your elbows down to your sides.', 'Pause.', 'Return slowly.'], tech: 'A comfortable grip for the shoulders and elbows.', easy: 'lat_pulldown', hard: 'neutral_pullup' });
  E('machine_single_arm_row', 'Single-Arm Machine Row', { m: 'back', sec: 'Biceps, core', pat: 'pull', needs: ['machines'], lvl: 1, start: 'Sit chest-on-pad and take one handle.', steps: ['Pull the handle to your ribs.', 'Squeeze your shoulder blade.', 'Return slowly, then switch.'], tech: 'Keep your shoulders level.', easy: 'machine_row', hard: null });
  E('machine_rear_delt_row', 'Rear-Delt Row Machine', { m: 'shoulders', sec: 'Upper back', pat: 'pull', needs: ['machines'], lvl: 1, start: 'Sit chest-on-pad and grip the handles wide.', steps: ['Pull your elbows out and back.', 'Squeeze your rear delts.', 'Return slowly.'], tech: 'Keep your elbows at shoulder height.', easy: 'reverse_pec_deck', hard: null });
  E('plate_loaded_shoulder_press', 'Plate-Loaded Shoulder Press', { m: 'shoulders', sec: 'Triceps', pat: 'push', needs: ['machines'], lvl: 1, stress: ['shoulder'], start: 'Sit with your back on the pad and the handles at shoulder height.', steps: ['Press the handles overhead.', 'Stop just short of locking out.', 'Lower slowly.'], tech: 'Do not shrug.', easy: 'machine_shoulder_press', hard: 'db_shoulder_press' });
  E('smith_shoulder_press', 'Smith Machine Shoulder Press', { m: 'shoulders', sec: 'Triceps', pat: 'push', needs: ['machines', 'bench'], lvl: 1, stress: ['shoulder'], start: 'Sit on a bench under the bar and unrack it at chin height.', steps: ['Press the bar overhead.', 'Lower to your chin.', 'Re-rack when done.'], tech: 'Keep your ribs down.', easy: 'machine_shoulder_press', hard: 'barbell_overhead_press' });
  E('smith_upright_row', 'Smith Machine Upright Row', { m: 'shoulders', sec: 'Traps', pat: 'pull', needs: ['machines'], lvl: 1, stress: ['shoulder'], start: 'Stand holding the bar with a shoulder-width grip.', steps: ['Pull the bar up to your chest, leading with your elbows.', 'Pause.', 'Lower under control.'], tech: 'Stop at chest height to protect your shoulders.', easy: 'db_upright_row', hard: null });
  E('smith_rdl', 'Smith Machine Romanian Deadlift', { m: 'hamstrings', sec: 'Glutes, back', pat: 'legs', needs: ['machines'], lvl: 1, stress: ['back'], start: 'Stand holding the bar at your thighs.', steps: ['Push your hips back and lower the bar down your legs.', 'Feel a stretch in your hamstrings.', 'Stand tall.'], tech: 'The fixed bar path helps you learn the hinge.', easy: 'romanian_deadlift', hard: 'barbell_rdl' });
  E('smith_lunge', 'Smith Machine Lunge', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['machines'], lvl: 2, stress: ['knee'], start: 'Stand with the bar on your upper back and one foot forward.', steps: ['Lower straight down.', 'Keep your front shin vertical.', 'Push back up.'], tech: 'Find a stance that feels stable.', easy: 'split_squat', hard: null });
  E('smith_front_squat', 'Smith Machine Front Squat', { m: 'quads', sec: 'Core, glutes', pat: 'legs', needs: ['machines'], lvl: 2, stress: ['knee'], start: 'Rest the bar on your front shoulders with crossed arms or a clean grip.', steps: ['Squat down with an upright chest.', 'Pause.', 'Stand up.'], tech: 'Keep your elbows up.', easy: 'smith_machine_squat', hard: null });
  E('smith_bent_row', 'Smith Machine Bent-Over Row', { m: 'back', sec: 'Biceps, rear delts', pat: 'pull', needs: ['machines'], lvl: 2, stress: ['back'], start: 'Hinge forward holding the bar with an overhand grip.', steps: ['Pull the bar to your belly.', 'Squeeze your shoulder blades.', 'Lower slowly.'], tech: 'Keep your back flat.', easy: 'barbell_row', hard: null });
  E('smith_shrug', 'Smith Machine Shrug', { m: 'traps', sec: 'Grip', pat: 'pull', needs: ['machines'], lvl: 1, start: 'Stand holding the bar at your thighs.', steps: ['Lift your shoulders straight up.', 'Hold for a second.', 'Lower slowly.'], tech: 'Do not roll your shoulders.', easy: 'barbell_shrug', hard: null });
  E('pendulum_squat', 'Pendulum Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['machines'], lvl: 2, stress: ['knee'], start: 'Stand in the machine with your shoulders under the pads.', steps: ['Squat down along the curved path.', 'Keep your heels flat.', 'Stand up.'], tech: 'A deep range with little lower-back stress.', easy: 'hack_squat_machine', hard: null });
  E('belt_squat', 'Belt Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['machines'], lvl: 2, stress: ['knee'], start: 'Attach the belt and stand on the platforms.', steps: ['Squat down with your chest tall.', 'Keep your weight over your mid-foot.', 'Stand up.'], tech: 'Great for loading the legs without loading the spine.', easy: 'goblet_squat', hard: null });
  E('leg_press_high_feet', 'High-Feet Leg Press', { m: 'glutes', sec: 'Hamstrings, quads', pat: 'legs', needs: ['machines'], lvl: 1, stress: ['knee'], start: 'Place your feet high and shoulder-width on the platform.', steps: ['Lower until your knees are at 90 degrees or deeper.', 'Do not let your hips curl off the seat.', 'Press up.'], tech: 'Feet higher means more glutes and hamstrings.', easy: 'leg_press', hard: null });
  E('leg_press_narrow_feet', 'Narrow-Stance Leg Press', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['machines'], lvl: 1, stress: ['knee'], start: 'Place your feet low and close together.', steps: ['Lower under control.', 'Keep your heels down.', 'Press up.'], tech: 'Feet lower puts more work on the quads.', easy: 'leg_press', hard: null });
  E('leg_press_wide_feet', 'Wide-Stance Leg Press', { m: 'glutes', sec: 'Inner thighs, quads', pat: 'legs', needs: ['machines'], lvl: 1, stress: ['knee'], start: 'Place your feet wide with toes slightly out.', steps: ['Lower until your knees are at 90 degrees.', 'Push your knees out over your toes.', 'Press up.'], tech: 'Works your inner thighs and glutes more.', easy: 'leg_press', hard: null });
  E('standing_leg_curl_machine', 'Standing Leg Curl Machine', { m: 'hamstrings', sec: 'Calves', pat: 'legs', needs: ['machines'], lvl: 1, start: 'Stand facing the machine with one heel under the pad.', steps: ['Curl your heel toward your glute.', 'Squeeze for a second.', 'Lower slowly.'], tech: 'Do not lean over.', easy: 'leg_curl', hard: null });
  E('donkey_calf_raise_machine', 'Donkey Calf Raise Machine', { m: 'calves', sec: 'Soleus', pat: 'legs', needs: ['machines'], lvl: 1, start: 'Lean forward with the pad on your hips.', steps: ['Raise your heels as high as you can.', 'Pause.', 'Lower to a deep stretch.'], tech: 'A deep stretch helps the calves grow.', easy: 'standing_calf_raise_machine', hard: null });
  E('machine_oblique_crunch', 'Oblique Crunch Machine', { m: 'core', sec: 'Obliques', pat: 'core', needs: ['machines'], lvl: 1, start: 'Sit in the machine and brace against the pads.', steps: ['Crunch sideways.', 'Squeeze your obliques.', 'Return slowly.'], tech: 'Move from your core, not your arms.', easy: 'machine_ab_crunch', hard: null });
  E('machine_rotary_torso', 'Rotary Torso Machine', { m: 'core', sec: 'Obliques', pat: 'core', needs: ['machines'], lvl: 1, start: 'Sit in the machine with your hips locked.', steps: ['Rotate your torso.', 'Pause.', 'Return slowly.'], tech: 'Keep your hips still.', easy: 'russian_twist', hard: null });
  E('captains_chair_knee_raise', 'Captain’s Chair Knee Raise', { m: 'core', sec: 'Hip flexors', pat: 'core', needs: ['machines'], lvl: 1, start: 'Rest your forearms on the pads and let your legs hang.', steps: ['Lift your knees to your chest.', 'Curl your pelvis up slightly.', 'Lower slowly.'], tech: 'No swinging.', easy: 'hanging_knee_raise', hard: 'captains_chair_leg_raise' });
  E('captains_chair_leg_raise', 'Captain’s Chair Leg Raise', { m: 'core', sec: 'Hip flexors', pat: 'core', needs: ['machines'], lvl: 2, start: 'Rest your forearms on the pads with your back against the pad.', steps: ['Raise your straight legs to hip height.', 'Pause.', 'Lower under control.'], tech: 'Bend your knees if you cannot keep your back flat.', easy: 'captains_chair_knee_raise', hard: 'toes_to_bar' });
  E('cable_squat', 'Cable Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['cables'], lvl: 1, stress: ['knee'], start: 'Hold a low cable handle at your chest and stand facing the machine.', steps: ['Squat down with an upright chest.', 'The cable pulls you forward, so brace.', 'Stand up.'], tech: 'Good for learning to sit back.', easy: 'goblet_squat', hard: null });
  E('cable_deadlift', 'Cable Deadlift', { m: 'hamstrings', sec: 'Glutes', pat: 'legs', needs: ['cables'], lvl: 1, stress: ['back'], start: 'Stand over a low cable holding the bar or handle.', steps: ['Hinge and grip the handle.', 'Stand tall.', 'Lower with control.'], tech: 'Keep your back flat.', easy: 'cable_pull_through', hard: null });
  E('cable_split_squat', 'Cable Split Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['cables'], lvl: 2, stress: ['knee'], start: 'Hold a low cable at your chest in a split stance.', steps: ['Lower your back knee.', 'Keep your torso upright.', 'Push up.'], tech: 'The cable adds a pulling force you need to resist.', easy: 'split_squat', hard: null });
  E('cable_hip_adduction', 'Cable Hip Adduction', { m: 'glutes', sec: 'Inner thighs', pat: 'legs', needs: ['cables'], lvl: 1, start: 'Attach an ankle strap and stand side-on to a low cable.', steps: ['Swing your leg across your body.', 'Squeeze.', 'Return slowly.'], tech: 'Hold a support for balance.', easy: 'hip_adduction_machine', hard: null });
  E('cable_hip_flexion', 'Cable Hip Flexion', { m: 'core', sec: 'Hip flexors', pat: 'core', needs: ['cables'], lvl: 1, start: 'Attach an ankle strap and face away from the cable.', steps: ['Lift your knee up.', 'Hold for a second.', 'Lower slowly.'], tech: 'Keep your torso upright.', easy: null, hard: null });
  E('cable_standing_crunch', 'Standing Cable Crunch', { m: 'core', sec: 'Obliques', pat: 'core', needs: ['cables'], lvl: 1, start: 'Stand facing a high cable holding a rope.', steps: ['Crunch your ribs toward your hips.', 'Round your spine slightly.', 'Return slowly.'], tech: 'Do not use your arms.', easy: 'cable_crunch', hard: null });
  E('cable_lift_low_to_high', 'Cable Low-to-High Chop', { m: 'core', sec: 'Obliques, shoulders', pat: 'core', needs: ['cables'], lvl: 2, start: 'Stand side-on to a low cable and hold the handle with both hands.', steps: ['Pull the handle up and across your body.', 'Rotate your hips and shoulders together.', 'Return slowly.'], tech: 'Pivot on your back foot.', easy: 'cable_woodchop', hard: null });
  E('cable_kneeling_face_pull', 'Kneeling Cable Face Pull', { m: 'shoulders', sec: 'Upper back', pat: 'pull', needs: ['cables'], lvl: 1, stress: ['shoulder'], start: 'Kneel facing a high cable with a rope.', steps: ['Pull the rope to your forehead.', 'Pull the ends apart.', 'Return slowly.'], tech: 'Squeeze your rear delts.', easy: 'face_pull', hard: null });
  E('cable_lying_curl', 'Lying Cable Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['cables'], lvl: 1, start: 'Lie on your back with your head toward a low cable.', steps: ['Curl the bar to your forehead.', 'Keep your upper arms still.', 'Lower slowly.'], tech: 'Constant tension from the start of the rep.', easy: 'cable_curl', hard: null });
  E('cable_incline_curl', 'Incline Cable Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['cables', 'bench'], lvl: 2, start: 'Sit back on an incline bench facing away from a low cable.', steps: ['Curl up.', 'Squeeze.', 'Lower to a full stretch.'], tech: 'The stretch at the bottom is the key.', easy: 'cable_curl', hard: null });
  E('cable_lying_triceps_extension', 'Lying Cable Triceps Extension', { m: 'triceps', sec: 'Shoulders', pat: 'push', needs: ['cables', 'bench'], lvl: 2, stress: ['elbow'], start: 'Lie on a bench with your head toward a low cable and a rope in your hands.', steps: ['Extend your arms.', 'Keep your upper arms still.', 'Lower slowly.'], tech: 'Use a lighter weight than a pushdown.', easy: 'triceps_pushdown', hard: null });
  E('cable_lat_pullover', 'Cable Lat Pullover', { m: 'back', sec: 'Core', pat: 'pull', needs: ['cables'], lvl: 1, start: 'Stand facing a high cable with a straight bar.', steps: ['Hinge slightly.', 'Pull the bar down in an arc to your thighs.', 'Return slowly.'], tech: 'Keep your arms nearly straight.', easy: 'cable_straight_arm_pulldown', hard: null });
  E('cable_neutral_row', 'Neutral-Grip Cable Row', { m: 'back', sec: 'Biceps', pat: 'pull', needs: ['cables'], lvl: 1, start: 'Sit at a cable row with a neutral handle.', steps: ['Pull the handle to your belly.', 'Squeeze your shoulder blades.', 'Return slowly.'], tech: 'Keep your chest tall.', easy: 'seated_cable_row', hard: null });
  E('cable_kneeling_row', 'Kneeling Single-Arm Cable Row', { m: 'back', sec: 'Biceps, core', pat: 'pull', needs: ['cables'], lvl: 1, start: 'Kneel side-on to a low cable.', steps: ['Row the handle to your ribs.', 'Keep your torso still.', 'Return slowly.'], tech: 'Great if you want a stable base.', easy: 'seated_cable_row', hard: null });
  E('cable_half_kneeling_press', 'Half-Kneeling Cable Press', { m: 'shoulders', sec: 'Core, triceps', pat: 'push', needs: ['cables'], lvl: 2, start: 'Kneel on one knee side-on to a low cable.', steps: ['Press the handle overhead.', 'Brace your core.', 'Lower slowly.'], tech: 'Squeeze your glute on the kneeling side.', easy: 'db_shoulder_press', hard: null });
  E('cable_press_around', 'Cable Press Around', { m: 'core', sec: 'Shoulders', pat: 'core', needs: ['cables'], lvl: 2, start: 'Hold a cable handle at your chest.', steps: ['Press forward and rotate.', 'Bring it back slowly.', 'Switch sides.'], tech: 'Resist the twist.', easy: 'pallof_press', hard: null });
  E('cable_single_arm_fly', 'Single-Arm Cable Fly', { m: 'chest', sec: 'Front shoulders', pat: 'push', needs: ['cables'], lvl: 2, stress: ['shoulder'], start: 'Stand side-on to a cable at shoulder height.', steps: ['Bring the handle across your body.', 'Squeeze your chest.', 'Return slowly.'], tech: 'Do not rotate your torso.', easy: 'cable_fly', hard: null });
  E('cable_reverse_curl_ez', 'Cable Reverse Curl', { m: 'forearms', sec: 'Biceps', pat: 'pull', needs: ['cables'], lvl: 1, stress: ['wrist'], start: 'Hold a bar with an overhand grip at a low cable.', steps: ['Curl the bar.', 'Keep your wrists straight.', 'Lower slowly.'], tech: 'Use less weight than a standard curl.', easy: 'cable_reverse_curl', hard: null });
  E('barbell_pin_press', 'Barbell Pin Press', { m: 'chest', sec: 'Triceps', pat: 'push', needs: ['barbell', 'bench'], lvl: 3, stress: ['shoulder'], start: 'Set the bar on pins in a power rack at the sticking point.', steps: ['Press the bar from a dead stop.', 'Lock out.', 'Lower to the pins and reset.'], tech: 'Builds strength from a standstill.', easy: 'barbell_bench_press', hard: null });
  E('barbell_seated_press', 'Seated Barbell Overhead Press', { m: 'shoulders', sec: 'Triceps', pat: 'push', needs: ['barbell', 'bench'], lvl: 2, stress: ['shoulder'], start: 'Sit on an upright bench with the bar at shoulder height.', steps: ['Press overhead.', 'Lower to your chin.', 'Keep your ribs down.'], tech: 'The bench supports your lower back.', easy: 'barbell_overhead_press', hard: null });
  E('barbell_reverse_lunge', 'Barbell Reverse Lunge', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['barbell'], lvl: 2, stress: ['knee'], start: 'Hold the bar on your upper back.', steps: ['Step back into a lunge.', 'Keep your front heel down.', 'Push up.'], tech: 'Easier on the knees than a forward lunge.', easy: 'db_reverse_lunge', hard: null });
  E('barbell_walking_lunge', 'Barbell Walking Lunge', { m: 'quads', sec: 'Glutes, hamstrings', pat: 'legs', needs: ['barbell'], lvl: 3, stress: ['knee'], start: 'Hold the bar on your upper back.', steps: ['Step forward and lower.', 'Push through the front foot.', 'Alternate legs.'], tech: 'Keep your torso upright.', easy: 'barbell_lunge', hard: null });
  E('barbell_step_up', 'Barbell Step-Up', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['barbell', 'bench'], lvl: 2, stress: ['knee'], start: 'Hold the bar on your upper back in front of a bench.', steps: ['Step up and stand tall.', 'Lower under control.', 'Switch legs.'], tech: 'Push through the heel of the top foot.', easy: 'step_up', hard: null });
  E('barbell_bulgarian_split_squat', 'Barbell Bulgarian Split Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['barbell', 'bench'], lvl: 3, stress: ['knee'], start: 'Put your back foot on a bench with the bar on your shoulders.', steps: ['Lower straight down.', 'Keep your front shin vertical.', 'Push up.'], tech: 'Start with no weight.', easy: 'bulgarian_split_squat', hard: null });
  E('barbell_power_clean', 'Barbell Power Clean', { m: 'back', sec: 'Glutes, legs, traps', pat: 'pull', needs: ['barbell'], lvl: 3, stress: ['back', 'wrist'], cardio: true, start: 'Stand with the bar over your mid-foot.', steps: ['Pull the bar from the floor.', 'Extend your hips explosively.', 'Catch it on your shoulders in a quarter squat.'], tech: 'Technique first. Work with a coach if you can.', easy: 'barbell_hang_clean_pull', hard: null });
  E('barbell_thruster', 'Barbell Thruster', { m: 'quads', sec: 'Shoulders, glutes, heart rate', pat: 'legs', needs: ['barbell'], lvl: 3, stress: ['knee', 'shoulder'], cardio: true, start: 'Hold the bar in the front rack.', steps: ['Squat down.', 'Drive up and press the bar overhead.', 'Lower to the rack.'], tech: 'One smooth motion.', easy: 'db_thruster', hard: null });
  E('barbell_preacher_curl', 'Barbell Preacher Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['barbell', 'bench'], lvl: 2, stress: ['elbow'], start: 'Sit with your upper arms on a preacher pad.', steps: ['Curl the bar.', 'Squeeze at the top.', 'Lower slowly.'], tech: 'Do not drop into the bottom.', easy: 'barbell_curl', hard: null });
  E('barbell_spider_curl', 'Barbell Spider Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['barbell', 'bench'], lvl: 2, start: 'Lie chest-down on an incline bench with your arms hanging.', steps: ['Curl the bar up.', 'Hold for a second.', 'Lower slowly.'], tech: 'No swinging possible. Great for the short head.', easy: 'barbell_curl', hard: null });
  E('barbell_landmine_squat', 'Landmine Squat', { m: 'quads', sec: 'Glutes, core', pat: 'legs', needs: ['barbell'], lvl: 1, stress: ['knee'], start: 'Hold the end of an angled barbell at your chest.', steps: ['Squat down.', 'Stay upright.', 'Stand up.'], tech: 'A friendly squat for beginners.', easy: 'goblet_squat', hard: null });
  E('barbell_landmine_rdl', 'Landmine Romanian Deadlift', { m: 'hamstrings', sec: 'Glutes', pat: 'legs', needs: ['barbell'], lvl: 1, stress: ['back'], start: 'Hold the end of the barbell in front of your thighs.', steps: ['Hinge back.', 'Lower along your legs.', 'Stand tall.'], tech: 'Keeps the weight close to your body.', easy: 'romanian_deadlift', hard: null });
  E('barbell_snatch_grip_deadlift', 'Snatch-Grip Deadlift', { m: 'back', sec: 'Hamstrings, glutes, traps', pat: 'pull', needs: ['barbell'], lvl: 3, stress: ['back'], start: 'Grip the bar with a very wide grip.', steps: ['Set your back flat.', 'Stand up with the bar.', 'Lower under control.'], tech: 'More range of motion than a normal deadlift. Use less weight.', easy: 'barbell_deadlift', hard: null });
  E('barbell_pause_deadlift', 'Barbell Pause Deadlift', { m: 'hamstrings', sec: 'Back, glutes', pat: 'legs', needs: ['barbell'], lvl: 3, stress: ['back'], start: 'Stand with the bar over your mid-foot.', steps: ['Lift the bar just below the knee and hold for 2 seconds.', 'Finish the lift.', 'Lower under control.'], tech: 'Builds strength off the floor.', easy: 'barbell_deadlift', hard: null });
  E('barbell_hang_power_clean', 'Barbell Hang Power Clean', { m: 'back', sec: 'Glutes, traps', pat: 'pull', needs: ['barbell'], lvl: 3, stress: ['back', 'wrist'], cardio: true, start: 'Hold the bar at mid-thigh.', steps: ['Hinge slightly.', 'Extend and pull the bar to your shoulders.', 'Catch with elbows forward.'], tech: 'Use light weight.', easy: 'barbell_hang_clean_pull', hard: null });
  E('db_seal_row', 'Dumbbell Seal Row', { m: 'back', sec: 'Biceps, rear delts', pat: 'pull', needs: ['dumbbells', 'bench'], lvl: 2, start: 'Lie face-down on a raised bench with dumbbells hanging.', steps: ['Row the weights to your ribs.', 'Squeeze your shoulder blades.', 'Lower slowly.'], tech: 'No help from your legs or back.', easy: 'db_chest_supported_row', hard: null });
  E('db_incline_rear_fly', 'Incline Rear-Delt Fly', { m: 'shoulders', sec: 'Upper back', pat: 'pull', needs: ['dumbbells', 'bench'], lvl: 1, stress: ['shoulder'], start: 'Lie face-down on an incline bench with light dumbbells.', steps: ['Raise your arms out to the sides.', 'Squeeze your shoulder blades.', 'Lower slowly.'], tech: 'Use light weights.', easy: 'db_rear_delt_fly', hard: null });
  E('db_bent_lateral_raise', 'Bent-Over Lateral Raise', { m: 'shoulders', sec: 'Upper back', pat: 'pull', needs: ['dumbbells'], lvl: 1, start: 'Hinge forward holding light dumbbells.', steps: ['Raise your arms to the sides.', 'Squeeze.', 'Lower slowly.'], tech: 'Keep your back flat.', easy: 'db_rear_delt_fly', hard: null });
  E('db_goblet_lunge', 'Goblet Lunge', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['dumbbells'], lvl: 1, stress: ['knee'], start: 'Hold a dumbbell at your chest.', steps: ['Step forward and lower.', 'Keep your torso tall.', 'Push back up.'], tech: 'Alternate legs.', easy: 'forward_lunge', hard: null });
  E('db_cossack_squat', 'Dumbbell Cossack Squat', { m: 'quads', sec: 'Adductors, glutes', pat: 'legs', needs: ['dumbbells'], lvl: 2, stress: ['knee'], start: 'Hold a dumbbell at your chest with a wide stance.', steps: ['Shift to one side and squat deep.', 'Keep the other leg straight.', 'Switch.'], tech: 'Good for hip mobility.', easy: 'cossack_squat', hard: null });
  E('db_hang_clean', 'Dumbbell Hang Clean', { m: 'back', sec: 'Glutes, legs, traps', pat: 'pull', needs: ['dumbbells'], lvl: 2, stress: ['back'], cardio: true, start: 'Hold dumbbells at mid-thigh.', steps: ['Hinge slightly.', 'Extend and pull the weights to your shoulders.', 'Lower under control.'], tech: 'Keep the weights close.', easy: 'db_swing', hard: null });
  E('db_snatch', 'Dumbbell Snatch', { m: 'shoulders', sec: 'Glutes, back, heart rate', pat: 'pull', needs: ['dumbbells'], lvl: 3, stress: ['shoulder', 'back'], cardio: true, start: 'Hold one dumbbell between your feet.', steps: ['Swing it up.', 'Extend your hips and pull to overhead.', 'Lower under control.'], tech: 'Use a lighter weight at first.', easy: 'db_hang_clean', hard: null });
  E('db_single_leg_hip_thrust', 'Dumbbell Single-Leg Hip Thrust', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', needs: ['dumbbells', 'bench'], lvl: 2, start: 'Sit with your upper back on a bench and a dumbbell on your hips.', steps: ['Lift one leg and drive up.', 'Squeeze your glute.', 'Lower slowly.'], tech: 'Keep your hips level.', easy: 'single_leg_hip_thrust', hard: null });
  E('db_overhead_split_squat', 'Overhead Split Squat', { m: 'quads', sec: 'Shoulders, core', pat: 'legs', needs: ['dumbbells'], lvl: 3, stress: ['knee', 'shoulder'], start: 'Hold a dumbbell overhead in a split stance.', steps: ['Lower your back knee.', 'Keep the weight steady.', 'Push up.'], tech: 'Use light weight.', easy: 'split_squat', hard: null });
  E('db_one_arm_overhead_triceps', 'One-Arm Overhead Triceps Extension', { m: 'triceps', sec: 'Shoulders', pat: 'push', needs: ['dumbbells'], lvl: 1, stress: ['elbow'], start: 'Hold a dumbbell overhead in one hand.', steps: ['Lower it behind your head.', 'Keep your elbow pointing up.', 'Extend your arm.'], tech: 'Use your other hand to support your elbow.', easy: 'db_overhead_triceps', hard: null });
  E('db_seated_rear_fly', 'Seated Dumbbell Reverse Fly', { m: 'shoulders', sec: 'Upper back', pat: 'pull', needs: ['dumbbells', 'bench'], lvl: 1, start: 'Sit at the edge of a bench, torso forward.', steps: ['Raise your arms.', 'Squeeze.', 'Lower slowly.'], tech: 'Do not swing.', easy: 'db_rear_delt_fly', hard: null });
  E('db_farmer_march', 'Dumbbell Farmer March', { m: 'core', sec: 'Grip, hips', pat: 'core', needs: ['dumbbells'], lvl: 1, type: 'iso', timed: true, start: 'Hold dumbbells at your sides.', steps: ['March in place or walk with high knees.', 'Stay tall.', 'Do not lean.'], tech: 'A good core and grip combo.', easy: 'db_farmer_carry', hard: null });
  E('db_alternating_press', 'Alternating Dumbbell Shoulder Press', { m: 'shoulders', sec: 'Triceps, core', pat: 'push', needs: ['dumbbells'], lvl: 1, stress: ['shoulder'], start: 'Hold dumbbells at shoulder height.', steps: ['Press one arm up.', 'Lower and press the other.', 'Keep your torso still.'], tech: 'More core work than pressing both together.', easy: 'db_shoulder_press', hard: null });
  E('db_pistol_assisted', 'Dumbbell Counterbalance Pistol Squat', { m: 'quads', sec: 'Glutes, balance', pat: 'legs', needs: ['dumbbells'], lvl: 3, stress: ['knee'], start: 'Hold a dumbbell out in front of you on one leg.', steps: ['Squat down on one leg.', 'The weight acts as a counterbalance.', 'Stand back up.'], tech: 'Hold a doorframe if needed.', easy: 'pistol_squat_assisted', hard: 'pistol_squat' });
  E('handstand_kick_up', 'Handstand Kick-Up', { m: 'shoulders', sec: 'Core, wrists', pat: 'push', lvl: 2, stress: ['wrist'], start: 'Face a wall with your hands about 20 cm from it.', steps: ['Kick one leg up and then the other.', 'Hold for a second.', 'Come down under control.'], tech: 'Learn to fall safely first.', easy: 'wall_walk', hard: null });
  E('back_lever_tuck', 'Tuck Back Lever', { m: 'back', sec: 'Core, shoulders', pat: 'pull', needs: ['pullup_bar'], lvl: 3, stress: ['shoulder', 'elbow'], type: 'iso', timed: true, start: 'Hang from a bar and pull your knees to your chest.', steps: ['Rotate backward until your back faces the floor.', 'Keep your arms straight.', 'Hold, then lower.'], tech: 'Very advanced. Use skin the cat as a bridge.', easy: 'dead_hang', hard: null });
  E('front_lever_tuck', 'Tuck Front Lever', { m: 'back', sec: 'Core, lats', pat: 'pull', needs: ['pullup_bar'], lvl: 3, stress: ['shoulder'], type: 'iso', timed: true, start: 'Hang from a bar with your knees tucked.', steps: ['Lift your hips to bring your back flat.', 'Keep your arms straight.', 'Hold for time.'], tech: 'Build up with hanging knee raises and rows.', easy: 'hanging_leg_raise', hard: null });
  E('tuck_front_lever_row', 'Tuck Front Lever Row', { m: 'back', sec: 'Biceps, core', pat: 'pull', needs: ['pullup_bar'], lvl: 3, stress: ['shoulder', 'elbow'], start: 'Hold a tuck front lever.', steps: ['Pull your body toward the bar.', 'Squeeze your lats.', 'Lower slowly.'], tech: 'Only try once you can hold the lever.', easy: 'front_lever_tuck', hard: null });
  E('dragon_squat', 'Dragon Squat', { m: 'quads', sec: 'Glutes, balance', pat: 'legs', lvl: 3, stress: ['knee'], start: 'Stand on one leg with the other leg crossing behind.', steps: ['Lower into a one-legged squat.', 'Keep your back leg off the floor.', 'Stand back up.'], tech: 'Very advanced. Build up with shrimp and pistol squats.', easy: 'shrimp_squat', hard: null });
  E('box_pistol_squat', 'Box Pistol Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['bench'], lvl: 2, stress: ['knee'], start: 'Stand on one leg in front of a bench.', steps: ['Sit down onto the bench slowly.', 'Stand back up on one leg.', 'Keep the other leg out front.'], tech: 'Lower the bench over time.', easy: 'single_leg_chair_squat', hard: 'pistol_squat' });
  E('rocking_pushup', 'Rocking Push-Up', { m: 'chest', sec: 'Shoulders, wrists', pat: 'push', lvl: 2, stress: ['wrist'], start: 'Get into a plank with your hands slightly wide.', steps: ['Rock forward so your shoulders pass over your hands.', 'Rock back.', 'Do a push-up.'], tech: 'Preparation for the planche.', easy: 'pseudo_planche_pushup', hard: null });
  E('hollow_body_row', 'Hollow Body Row', { m: 'back', sec: 'Core', pat: 'pull', needs: ['pullup_bar'], lvl: 3, start: 'Hang from a low bar in a hollow body shape.', steps: ['Pull your chest to the bar.', 'Keep the hollow shape.', 'Lower slowly.'], tech: 'Hard on your core. Start with feet on the floor.', easy: 'inverted_row_bar', hard: null });
  E('pullup_to_chest_hold', 'Pull-Up Isometric Hold', { m: 'back', sec: 'Biceps, core', pat: 'pull', needs: ['pullup_bar'], lvl: 2, type: 'iso', timed: true, start: 'Pull up to the halfway point.', steps: ['Hold with your elbows at 90 degrees.', 'Keep your body still.', 'Lower slowly.'], tech: 'Break up the strength curve.', easy: 'flexed_arm_hang', hard: null });
  E('skin_the_cat', 'Skin the Cat', { m: 'back', sec: 'Shoulders, core', pat: 'pull', needs: ['pullup_bar'], lvl: 3, stress: ['shoulder'], start: 'Hang from a bar and tuck your knees.', steps: ['Rotate backward through your arms.', 'Reach a deep stretch.', 'Reverse the motion.'], tech: 'Be gentle with the shoulders at first.', easy: 'dead_hang', hard: null });
  E('bodyweight_thruster', 'Bodyweight Thruster', { m: 'quads', sec: 'Shoulders, heart rate', pat: 'legs', lvl: 1, stress: ['knee'], cardio: true, start: 'Stand with your fists at your shoulders.', steps: ['Squat down.', 'Stand and punch your fists overhead.', 'Return your hands.'], tech: 'A simple conditioning move.', easy: 'bodyweight_squat', hard: null });
  E('squat_to_reach_jump', 'Squat Reach Jump', { m: 'quads', sec: 'Calves, heart rate', pat: 'legs', lvl: 2, stress: ['knee'], cardio: true, start: 'Stand with your feet shoulder-width apart.', steps: ['Squat.', 'Jump and reach overhead.', 'Land softly.'], tech: 'Soft landings every time.', easy: 'jump_squat', hard: null });
  E('toe_tap_run', 'Toe-Tap Run', { m: 'calves', sec: 'Core, heart rate', pat: 'legs', lvl: 1, cardio: true, start: 'Stand facing a low step or line.', steps: ['Tap your toes alternately.', 'Stay on the balls of your feet.', 'Go fast.'], tech: 'A quick warm-up or conditioning move.', easy: 'march_in_place', hard: null });
  E('cross_jack', 'Cross Jack', { m: 'core', sec: 'Shoulders, heart rate', pat: 'legs', lvl: 1, cardio: true, start: 'Stand tall.', steps: ['Jump your feet out and arms overhead.', 'Jump your feet and arms crossed.', 'Keep a steady rhythm.'], tech: 'A low-impact cardio move.', easy: 'jumping_jack', hard: null });
  E('speed_skater_cardio', 'Speed Skaters', { m: 'glutes', sec: 'Quads, balance, heart rate', pat: 'legs', lvl: 2, stress: ['knee'], cardio: true, start: 'Stand on one leg.', steps: ['Leap sideways to the other leg.', 'Swing your arms for balance.', 'Repeat quickly.'], tech: 'Land softly.', easy: 'skater_hop', hard: null });
  E('band_single_arm_row', 'Band Single-Arm Row', { m: 'back', sec: 'Biceps', pat: 'pull', needs: ['bands'], lvl: 1, start: 'Anchor a band at chest height.', steps: ['Pull your elbow back.', 'Squeeze your shoulder blade.', 'Return slowly.'], tech: 'Keep your torso still.', easy: 'band_row', hard: null });
  E('band_thruster', 'Band Thruster', { m: 'quads', sec: 'Shoulders, heart rate', pat: 'legs', needs: ['bands'], lvl: 2, stress: ['knee'], cardio: true, start: 'Stand on a band holding the handles at your shoulders.', steps: ['Squat.', 'Stand and press overhead.', 'Lower.'], tech: 'A full-body cardio move.', easy: 'bodyweight_thruster', hard: null });
  E('band_reverse_lunge', 'Band Reverse Lunge', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['bands'], lvl: 2, stress: ['knee'], start: 'Stand on a band holding the handles at your shoulders.', steps: ['Step back.', 'Lower.', 'Push up.'], tech: 'The band adds resistance on the way up.', easy: 'reverse_lunge', hard: null });
  E('band_pallof_press', 'Band Pallof Press', { m: 'core', sec: 'Obliques', pat: 'core', needs: ['bands'], lvl: 1, start: 'Anchor a band at chest height and stand side-on.', steps: ['Press your hands forward.', 'Resist the pull.', 'Return slowly.'], tech: 'Do not rotate.', easy: 'pallof_press', hard: null });
  E('band_single_arm_chest_press', 'Band Single-Arm Chest Press', { m: 'chest', sec: 'Core', pat: 'push', needs: ['bands'], lvl: 1, start: 'Anchor the band behind you.', steps: ['Press forward.', 'Resist twisting.', 'Return slowly.'], tech: 'Do both sides.', easy: 'band_chest_press', hard: null });
  E('backpack_thruster', 'Backpack Thruster', { m: 'quads', sec: 'Shoulders, heart rate', pat: 'legs', needs: ['backpack'], lvl: 2, stress: ['knee', 'shoulder'], cardio: true, start: 'Hold a loaded backpack at your chest.', steps: ['Squat.', 'Stand and press overhead.', 'Lower.'], tech: 'A good home conditioning move.', easy: 'backpack_goblet_squat', hard: null });
  E('backpack_single_leg_rdl', 'Backpack Single-Leg RDL', { m: 'hamstrings', sec: 'Glutes, balance', pat: 'legs', needs: ['backpack'], lvl: 2, stress: ['back'], start: 'Hold a loaded backpack with both hands.', steps: ['Hinge on one leg.', 'Lower the pack toward the floor.', 'Stand tall.'], tech: 'Keep your hips level.', easy: 'single_leg_rdl', hard: null });
  E('backpack_lateral_lunge', 'Backpack Lateral Lunge', { m: 'glutes', sec: 'Inner thighs, quads', pat: 'legs', needs: ['backpack'], lvl: 2, stress: ['knee'], start: 'Hold a loaded backpack at your chest.', steps: ['Step to the side.', 'Sit back.', 'Push back to center.'], tech: 'Keep your toes forward.', easy: 'lateral_lunge', hard: null });
  E('backpack_swing', 'Backpack Swing', { m: 'glutes', sec: 'Hamstrings, heart rate', pat: 'legs', needs: ['backpack'], lvl: 2, stress: ['back'], cardio: true, start: 'Hold the pack by the handle with both hands.', steps: ['Hinge and swing it between your legs.', 'Snap your hips and swing it up.', 'Repeat smoothly.'], tech: 'Use your hips, not your arms.', easy: 'backpack_rdl', hard: null });
  E('kb_single_arm_press_half_kneeling', 'Half-Kneeling Kettlebell Press', { m: 'shoulders', sec: 'Core', pat: 'push', needs: ['kettlebell'], lvl: 2, stress: ['shoulder'], start: 'Kneel on one knee holding a kettlebell in rack.', steps: ['Press the bell overhead.', 'Squeeze your glute.', 'Lower slowly.'], tech: 'The kneeling position keeps you honest.', easy: 'kb_press', hard: null });
  E('kb_deficit_deadlift', 'Kettlebell Deficit Deadlift', { m: 'hamstrings', sec: 'Glutes, back', pat: 'legs', needs: ['kettlebell', 'bench'], lvl: 2, stress: ['back'], start: 'Stand on a low step with a kettlebell between your feet.', steps: ['Hinge down.', 'Lift to stand.', 'Lower under control.'], tech: 'More range of motion.', easy: 'kb_deadlift', hard: null });
  E('kb_renegade_row', 'Kettlebell Renegade Row', { m: 'back', sec: 'Core, shoulders', pat: 'pull', needs: ['kettlebell'], lvl: 3, stress: ['wrist'], start: 'Plank with your hands on two kettlebells.', steps: ['Row one bell to your ribs.', 'Lower it.', 'Switch sides.'], tech: 'Wide feet help stop you twisting.', easy: 'db_renegade_row', hard: null });
  E('kb_swing_to_squat', 'Kettlebell Swing to Squat', { m: 'glutes', sec: 'Quads, heart rate', pat: 'legs', needs: ['kettlebell'], lvl: 3, stress: ['back', 'knee'], cardio: true, start: 'Set up for a kettlebell swing.', steps: ['Do one swing.', 'Catch the bell and squat.', 'Stand up and repeat.'], tech: 'Keep each part clean.', easy: 'kb_swing', hard: null });

  /* ---------- BATCH 4: more gym staples and variations ---------- */
  E('reverse_grip_lat_pulldown', 'Reverse-Grip Lat Pulldown', { m: 'back', sec: 'Biceps, lower lats', pat: 'pull', needs: ['cables'], lvl: 1, stress: ['elbow'], start: 'Sit at the pulldown and grab the bar with an underhand, shoulder-width grip.', steps: ['Pull the bar to your upper chest.', 'Keep your elbows close to your sides.', 'Return slowly to a full stretch.'], tech: 'More biceps and lower lats than the overhand version.', easy: 'lat_pulldown', hard: 'chinup' });
  E('single_arm_lat_pulldown_kneeling', 'Kneeling Single-Arm Lat Pulldown', { m: 'back', sec: 'Biceps, core', pat: 'pull', needs: ['cables'], lvl: 1, start: 'Kneel facing a high cable and hold one handle.', steps: ['Pull your elbow down to your hip.', 'Squeeze your lat.', 'Return slowly.'], tech: 'Do not lean sideways.', easy: 'cable_single_arm_pulldown', hard: null });
  E('cable_seated_row_wide_overhand', 'Seated Row Wide Overhand', { m: 'back', sec: 'Rear delts', pat: 'pull', needs: ['cables'], lvl: 1, start: 'Sit at a cable row with a wide overhand bar.', steps: ['Pull to your upper abs.', 'Flare your elbows.', 'Return slowly.'], tech: 'Good for the upper back.', easy: 'seated_cable_row', hard: null });
  E('cable_standing_press', 'Standing Cable Chest Press', { m: 'chest', sec: 'Core', pat: 'push', needs: ['cables'], lvl: 1, start: 'Stand in a split stance holding two cable handles at chest height.', steps: ['Press forward.', 'Squeeze your chest.', 'Return slowly.'], tech: 'Brace your core.', easy: 'cable_chest_press', hard: null });
  E('cable_low_fly', 'Low Cable Fly', { m: 'chest', sec: 'Upper chest', pat: 'push', needs: ['cables'], lvl: 1, stress: ['shoulder'], start: 'Set cables low and hold the handles with arms slightly bent.', steps: ['Raise your hands in an arc to chest height.', 'Squeeze.', 'Lower slowly.'], tech: 'Targets the upper chest.', easy: 'cable_fly', hard: null });
  E('cable_crossover_mid', 'Mid Cable Crossover', { m: 'chest', sec: 'Front shoulders', pat: 'push', needs: ['cables'], lvl: 1, stress: ['shoulder'], start: 'Set cables at chest height with a slight lean forward.', steps: ['Bring your hands together in front of your chest.', 'Squeeze.', 'Return slowly.'], tech: 'Keep a slight bend in your elbows.', easy: 'cable_fly', hard: null });
  E('cable_triceps_pushdown_single', 'Single-Arm Cable Pushdown', { m: 'triceps', sec: 'Forearms', pat: 'push', needs: ['cables'], lvl: 1, stress: ['elbow'], start: 'Stand facing a high cable and hold one handle.', steps: ['Press down until your arm is straight.', 'Squeeze.', 'Return slowly.'], tech: 'Keep your elbow tucked.', easy: 'triceps_pushdown', hard: null });
  E('cable_rope_hammer_curl', 'Cable Rope Hammer Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['cables'], lvl: 1, start: 'Hold a rope at a low cable with palms facing each other.', steps: ['Curl the rope up.', 'Squeeze.', 'Lower slowly.'], tech: 'Keep your elbows pinned.', easy: 'hammer_curl', hard: null });
  E('cable_pullthrough_single_leg', 'Single-Leg Cable Pull-Through', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', needs: ['cables'], lvl: 2, stress: ['back'], start: 'Face away from a low cable and hold the rope between your legs on one leg.', steps: ['Hinge back.', 'Stand and squeeze your glute.', 'Control the movement.'], tech: 'Great for balance.', easy: 'cable_pull_through', hard: null });
  E('cable_leg_extension_seated', 'Cable Leg Extension', { m: 'quads', sec: 'Knees', pat: 'legs', needs: ['cables', 'bench'], lvl: 1, stress: ['knee'], start: 'Sit on a bench with an ankle strap attached to a low cable.', steps: ['Extend your leg.', 'Squeeze your quad.', 'Lower slowly.'], tech: 'Do both legs.', easy: 'leg_extension', hard: null });
  E('cable_calf_raise', 'Cable Calf Raise', { m: 'calves', sec: 'Ankles', pat: 'legs', needs: ['cables'], lvl: 1, start: 'Stand holding a low cable bar at your hips.', steps: ['Raise your heels.', 'Pause.', 'Lower slowly.'], tech: 'Hold a support for balance.', easy: 'calf_raise', hard: null });
  E('cable_glute_bridge', 'Cable Glute Bridge', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', needs: ['cables'], lvl: 1, start: 'Lie on your back with a cable bar on your hips.', steps: ['Drive your hips up.', 'Squeeze.', 'Lower slowly.'], tech: 'A good alternative to a barbell bridge.', easy: 'glute_bridge', hard: null });
  E('cable_reverse_fly_low', 'Low-to-High Cable Reverse Fly', { m: 'shoulders', sec: 'Upper back', pat: 'pull', needs: ['cables'], lvl: 1, start: 'Hold crossed cable handles.', steps: ['Pull your arms apart and up.', 'Squeeze your rear delts.', 'Return slowly.'], tech: 'Keep your arms nearly straight.', easy: 'cable_rear_delt_fly', hard: null });
  E('db_incline_press_neutral', 'Neutral-Grip Incline Dumbbell Press', { m: 'chest', sec: 'Triceps, shoulders', pat: 'push', needs: ['dumbbells', 'bench'], lvl: 1, start: 'Set a bench to a low incline and press with palms facing in.', steps: ['Lower until your elbows are at 90 degrees.', 'Press up.', 'Do not flare your elbows.'], tech: 'Friendly on the shoulders.', easy: 'db_incline_press', hard: null });
  E('db_decline_fly_flat', 'Dumbbell Hip-Bridge Fly', { m: 'chest', sec: 'Glutes, core', pat: 'push', needs: ['dumbbells', 'bench'], lvl: 2, stress: ['shoulder'], start: 'Lie on a bench and bridge your hips up.', steps: ['Open your arms.', 'Squeeze your chest.', 'Keep your hips high.'], tech: 'Use light weights.', easy: 'db_floor_fly', hard: null });
  E('db_lying_rear_delt_raise', 'Lying Rear-Delt Raise', { m: 'shoulders', sec: 'Upper back', pat: 'pull', needs: ['dumbbells', 'bench'], lvl: 1, start: 'Lie on your side on a bench holding a light dumbbell.', steps: ['Raise your arm out and up.', 'Squeeze.', 'Lower slowly.'], tech: 'A clean isolation move.', easy: 'db_rear_delt_fly', hard: null });
  E('db_hammer_curl_cross_body', 'Cross-Body Hammer Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['dumbbells'], lvl: 1, start: 'Hold dumbbells with palms facing each other.', steps: ['Curl one dumbbell across your chest.', 'Squeeze.', 'Lower slowly.'], tech: 'Targets the brachialis.', easy: 'hammer_curl', hard: null });
  E('db_overhead_walking_lunge', 'Overhead Walking Lunge', { m: 'quads', sec: 'Shoulders, core', pat: 'legs', needs: ['dumbbells'], lvl: 3, stress: ['knee', 'shoulder'], start: 'Hold dumbbells overhead.', steps: ['Step forward and lower.', 'Keep your arms locked.', 'Alternate legs.'], tech: 'Use light weights.', easy: 'db_walking_lunge', hard: null });
  E('db_squat_jump', 'Dumbbell Squat Jump', { m: 'quads', sec: 'Glutes, calves', pat: 'legs', needs: ['dumbbells'], lvl: 3, stress: ['knee'], cardio: true, start: 'Hold light dumbbells at your sides.', steps: ['Squat and jump.', 'Land softly.', 'Reset.'], tech: 'Use very light dumbbells.', easy: 'jump_squat', hard: null });
  E('db_staggered_squat', 'Dumbbell Staggered Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['dumbbells'], lvl: 2, stress: ['knee'], start: 'Stand with one foot slightly ahead holding dumbbells.', steps: ['Squat down.', 'Keep the back foot light.', 'Stand up.'], tech: 'A bridge to split squats.', easy: 'goblet_squat', hard: null });
  E('db_single_arm_row_incline', 'Incline Bench Single-Arm Row', { m: 'back', sec: 'Biceps, rear delts', pat: 'pull', needs: ['dumbbells', 'bench'], lvl: 1, start: 'Lie chest-down on an incline bench.', steps: ['Row one dumbbell.', 'Squeeze.', 'Lower slowly.'], tech: 'No help from your legs.', easy: 'db_row', hard: null });
  E('db_bench_press_pause', 'Paused Dumbbell Bench Press', { m: 'chest', sec: 'Triceps', pat: 'push', needs: ['dumbbells', 'bench'], lvl: 2, stress: ['shoulder'], start: 'Lie on a bench with dumbbells over your chest.', steps: ['Lower to chest level and pause for 2 seconds.', 'Press up.', 'Keep your elbows tucked.'], tech: 'The pause builds strength at the bottom.', easy: 'db_bench_press', hard: null });
  E('barbell_floor_pullover_straight', 'Barbell Pullover', { m: 'back', sec: 'Chest, triceps', pat: 'pull', needs: ['barbell', 'bench'], lvl: 2, stress: ['shoulder'], start: 'Lie on a bench holding a light barbell over your chest.', steps: ['Lower it behind your head.', 'Keep your arms nearly straight.', 'Pull it back over your chest.'], tech: 'Use light weight.', easy: 'db_pullover', hard: null });
  E('barbell_squat_pause_front', 'Paused Front Squat', { m: 'quads', sec: 'Core, glutes', pat: 'legs', needs: ['barbell'], lvl: 3, stress: ['knee'], start: 'Rest the bar in the front rack.', steps: ['Squat down and hold for 2 seconds.', 'Stay tight.', 'Stand up.'], tech: 'Builds an upright squat.', easy: 'barbell_front_squat', hard: null });
  E('barbell_row_pause', 'Paused Barbell Row', { m: 'back', sec: 'Biceps', pat: 'pull', needs: ['barbell'], lvl: 2, stress: ['back'], start: 'Hinge forward holding the bar.', steps: ['Row the bar to your belly.', 'Hold for 2 seconds.', 'Lower slowly.'], tech: 'Do not use momentum.', easy: 'barbell_row', hard: null });
  E('barbell_overhead_walk', 'Barbell Overhead Carry', { m: 'shoulders', sec: 'Core, traps', pat: 'push', needs: ['barbell'], lvl: 3, stress: ['shoulder'], type: 'iso', timed: true, start: 'Hold a light bar overhead.', steps: ['Walk slowly.', 'Keep your ribs down.', 'Set the bar down carefully.'], tech: 'Use a very light bar.', easy: 'db_waiter_carry', hard: null });
  E('barbell_curl_wide', 'Wide-Grip Barbell Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['barbell'], lvl: 1, start: 'Hold the bar with a wide underhand grip.', steps: ['Curl the bar up.', 'Squeeze.', 'Lower slowly.'], tech: 'Targets the short head of the biceps.', easy: 'barbell_curl', hard: null });
  E('barbell_curl_close', 'Close-Grip Barbell Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['barbell'], lvl: 1, start: 'Hold the bar with a narrow underhand grip.', steps: ['Curl the bar up.', 'Squeeze.', 'Lower slowly.'], tech: 'Targets the long head.', easy: 'barbell_curl', hard: null });
  E('barbell_hip_thrust_single', 'Single-Leg Barbell Hip Thrust', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', needs: ['barbell', 'bench'], lvl: 3, start: 'Sit with your upper back on a bench with a bar on your hips.', steps: ['Lift one leg and drive up.', 'Squeeze.', 'Lower.'], tech: 'Use less weight than two-leg.', easy: 'barbell_hip_thrust', hard: null });
  E('machine_pec_fly_single', 'Single-Arm Pec Deck', { m: 'chest', sec: 'Front shoulders', pat: 'push', needs: ['machines'], lvl: 1, stress: ['shoulder'], start: 'Sit in the pec deck and use one arm at a time.', steps: ['Bring the handle forward.', 'Squeeze.', 'Return slowly.'], tech: 'Do both sides.', easy: 'pec_deck', hard: null });
  E('machine_lat_pullover', 'Machine Lat Pullover', { m: 'back', sec: 'Chest', pat: 'pull', needs: ['machines'], lvl: 1, start: 'Sit in the pullover machine.', steps: ['Pull the bar down.', 'Squeeze your lats.', 'Return slowly.'], tech: 'A smooth path for lats.', easy: 'machine_pullover', hard: null });
  E('machine_seated_leg_press_calf', 'Seated Calf Press', { m: 'calves', sec: 'Soleus', pat: 'legs', needs: ['machines'], lvl: 1, start: 'Sit in a seated calf machine.', steps: ['Press with your toes.', 'Pause.', 'Lower to a deep stretch.'], tech: 'Slow and full range.', easy: 'seated_calf_raise_machine', hard: null });
  E('machine_abductor_lean', 'Machine Abductor Lean-Forward', { m: 'glutes', sec: 'Outer hips', pat: 'legs', needs: ['machines'], lvl: 1, start: 'Sit in the abduction machine and lean forward.', steps: ['Push your knees out.', 'Squeeze.', 'Return slowly.'], tech: 'Leaning forward shifts work to the glutes.', easy: 'hip_abduction_machine', hard: null });
  E('machine_hack_squat_narrow', 'Narrow Hack Squat', { m: 'quads', sec: 'Glutes', pat: 'legs', needs: ['machines'], lvl: 1, stress: ['knee'], start: 'Stand with feet close together.', steps: ['Squat down deep.', 'Keep your heels down.', 'Push up.'], tech: 'More quads.', easy: 'hack_squat_machine', hard: null });
  E('machine_bicep_curl_single', 'Single-Arm Machine Curl', { m: 'biceps', sec: 'Forearms', pat: 'pull', needs: ['machines'], lvl: 1, start: 'Sit and curl with one arm.', steps: ['Curl up.', 'Squeeze.', 'Lower slowly.'], tech: 'Do both sides.', easy: 'machine_biceps_curl', hard: null });
  E('machine_triceps_dip_assisted', 'Assisted Dip Machine', { m: 'triceps', sec: 'Chest, shoulders', pat: 'push', needs: ['machines'], lvl: 1, stress: ['shoulder'], start: 'Kneel on the pad and grip the handles.', steps: ['Lower until your elbows are at 90 degrees.', 'Press up.', 'Reduce the assistance over time.'], tech: 'A way to work toward a full dip.', easy: 'bench_dip', hard: null });
  E('smith_machine_row_underhand', 'Smith Machine Underhand Row', { m: 'back', sec: 'Biceps', pat: 'pull', needs: ['machines'], lvl: 1, stress: ['back'], start: 'Hinge forward holding the bar underhand.', steps: ['Pull the bar to your belly.', 'Squeeze.', 'Lower.'], tech: 'Keep your back flat.', easy: 'smith_bent_row', hard: null });
  E('smith_machine_good_morning', 'Smith Machine Good Morning', { m: 'hamstrings', sec: 'Glutes, back', pat: 'legs', needs: ['machines'], lvl: 2, stress: ['back'], start: 'Rest the bar on your upper back.', steps: ['Hinge at your hips.', 'Keep your back flat.', 'Stand.'], tech: 'Use light weight.', easy: 'band_good_morning', hard: null });
  E('smith_machine_hip_thrust_single', 'Smith Single-Leg Hip Thrust', { m: 'glutes', sec: 'Hamstrings', pat: 'legs', needs: ['machines', 'bench'], lvl: 3, start: 'Sit with your upper back on a bench under the bar.', steps: ['Lift one leg.', 'Drive up.', 'Lower.'], tech: 'Use light weight.', easy: 'smith_hip_thrust', hard: null });
  E('assisted_dip_band', 'Band-Assisted Dip', { m: 'triceps', sec: 'Chest', pat: 'push', needs: ['bands'], lvl: 2, stress: ['shoulder'], start: 'Loop a band under your knees.', steps: ['Lower with control.', 'Press up.', 'Use a lighter band over time.'], tech: 'Build up to full dips.', easy: 'bench_dip', hard: null });
  E('pullup_bar_hanging_knee_circle', 'Hanging Knee Circle', { m: 'core', sec: 'Hip flexors, obliques', pat: 'core', needs: ['pullup_bar'], lvl: 2, start: 'Hang from a bar.', steps: ['Bring your knees up.', 'Circle them to one side.', 'Reverse the direction.'], tech: 'No swinging.', easy: 'hanging_knee_raise', hard: null });
  E('pullup_bar_scap_shrug_hang', 'Active Hang Shrug', { m: 'back', sec: 'Shoulders', pat: 'pull', needs: ['pullup_bar'], lvl: 1, start: 'Hang from a bar with straight arms.', steps: ['Pull your shoulder blades down.', 'Hold for a second.', 'Relax.'], tech: 'A great way to learn pull-ups.', easy: 'dead_hang', hard: null });

  /* ---------- lookups ---------- */
  var byId = {};
  list.forEach(function (e) { byId[e.id] = e; });

  F.EXERCISES = list;
  F.EX = byId;
  F.MUSCLES = ['chest', 'shoulders', 'back', 'traps', 'biceps', 'triceps', 'forearms', 'quads', 'hamstrings', 'glutes', 'calves', 'core'];
  F.MUSCLE_LABEL = { chest: 'Chest', shoulders: 'Shoulders', back: 'Back', traps: 'Traps', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms', quads: 'Quads', hamstrings: 'Hamstrings', glutes: 'Glutes', calves: 'Calves', core: 'Core' };
  F.EQUIP_LABEL = { dumbbells: 'Dumbbells', bands: 'Resistance bands', pullup_bar: 'Pull-up bar', bench: 'Bench or sturdy step', backpack: 'Loaded backpack', barbell: 'Barbell', machines: 'Machines', cables: 'Cable machine', kettlebell: 'Kettlebell', rings: 'Gym rings' };
  F.HOME_EQUIP = ['dumbbells', 'bands', 'pullup_bar', 'bench'];
  F.GYM_EQUIP = ['barbell', 'dumbbells', 'bench', 'machines', 'cables', 'pullup_bar', 'kettlebell'];
  F.LIMIT_KEYS = { knee: 'Knees', shoulder: 'Shoulders', back: 'Lower back', wrist: 'Wrists', elbow: 'Elbows' };
  F.hasEquip = function (ex, owned) {
    return ex.needs.every(function (n) { return owned.indexOf(n) !== -1; });
  };
})();
