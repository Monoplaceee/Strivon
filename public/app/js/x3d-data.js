/* STRIVON 3D exercise system: knowledge data.
   - MUSCLES: stable anatomical ids with plain-language descriptions.
   - GROUPS: names that stand for several muscle ids (for example "quadriceps").
   - PROFILES: complete, exercise-specific content for exercises that have a built animation.
   - muscleMap(exId): the muscle mapping for ANY library exercise (hand-written for profiled ones,
     derived from the library's muscle-group fields for the rest, and marked as such).
   Content status is tracked per exercise in the "review" object. Nothing here is marked as
   expert-verified: that needs a qualified human reviewer (see docs/3D-ASSET-WORKFLOW.md). */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});

  var M = {
    pectoralis_major: { name: 'Pectoralis major', region: 'Chest', where: 'A broad fan-shaped muscle across the upper front of the chest, running from the collarbone and breastbone to the upper arm bone.', does: 'Pushes the arm forward and brings it across the body. Also turns the upper arm inward.', actions: 'Shoulder flexion, horizontal adduction, internal rotation' },
    anterior_deltoid: { name: 'Anterior deltoid', region: 'Shoulders', where: 'The front part of the shoulder cap, from the outer collarbone to the upper arm bone.', does: 'Lifts the arm forward and helps push overhead.', actions: 'Shoulder flexion, assists internal rotation' },
    lateral_deltoid: { name: 'Lateral deltoid', region: 'Shoulders', where: 'The middle part of the shoulder cap, on the outside of the shoulder.', does: 'Lifts the arm out to the side and assists overhead pressing.', actions: 'Shoulder abduction' },
    posterior_deltoid: { name: 'Posterior deltoid', region: 'Shoulders', where: 'The rear part of the shoulder cap, from the spine of the shoulder blade to the upper arm bone.', does: 'Pulls the arm backward and out to the side.', actions: 'Shoulder extension, horizontal abduction, external rotation' },
    biceps_brachii: { name: 'Biceps brachii', region: 'Arms', where: 'The front of the upper arm. It has two heads that start at the shoulder blade and attach to the forearm.', does: 'Bends the elbow and turns the forearm palm-up. It also helps lift the arm forward.', actions: 'Elbow flexion, forearm supination, assists shoulder flexion' },
    brachialis: { name: 'Brachialis', region: 'Arms', where: 'Lies underneath the biceps on the front of the upper arm bone. It is partly visible on the outer side of the arm.', does: 'Bends the elbow whatever way the forearm is turned. It is the main elbow flexor.', actions: 'Elbow flexion' },
    brachioradialis: { name: 'Brachioradialis', region: 'Arms', where: 'The outer (thumb side) top of the forearm, from the lower upper-arm bone to the wrist.', does: 'Bends the elbow, most strongly when the thumb points up.', actions: 'Elbow flexion (strongest in a neutral grip)' },
    triceps_brachii: { name: 'Triceps brachii', region: 'Arms', where: 'The back of the upper arm. It has three heads.', does: 'Straightens the elbow. The long head also pulls the arm backward.', actions: 'Elbow extension, long head assists shoulder extension' },
    forearm_flexors: { name: 'Forearm flexors', region: 'Arms', where: 'The palm side of the forearm. This is a group of several muscles.', does: 'Bends the wrist and fingers, which is what you use to grip.', actions: 'Wrist flexion, finger flexion (grip)' },
    forearm_extensors: { name: 'Forearm extensors', region: 'Arms', where: 'The back of the forearm. This is a group of several muscles.', does: 'Lifts the wrist and straightens the fingers. Keeps the wrist steady under load.', actions: 'Wrist extension, finger extension' },
    rectus_abdominis: { name: 'Rectus abdominis', region: 'Core', where: 'The vertical muscle down the front of the abdomen, from the ribs to the pubic bone.', does: 'Bends the spine forward and keeps the trunk from arching backward.', actions: 'Spinal flexion, resists spinal extension' },
    external_oblique: { name: 'External obliques', region: 'Core', where: 'On the sides of the abdomen, running diagonally from the lower ribs to the pelvis.', does: 'Turns and side-bends the trunk, and keeps it from twisting under load.', actions: 'Trunk rotation, lateral flexion, assists flexion' },
    serratus_anterior: { name: 'Serratus anterior', region: 'Back', where: 'Along the side of the ribcage, from the upper ribs to the inner edge of the shoulder blade.', does: 'Holds the shoulder blade against the ribcage and moves it forward and upward, as at the top of a push-up or press.', actions: 'Scapular protraction and upward rotation' },
    latissimus_dorsi: { name: 'Latissimus dorsi', region: 'Back', where: 'The large wing-shaped muscle of the mid and lower back, from the spine and pelvis up to the upper arm bone.', does: 'Pulls the arm down and back toward the body.', actions: 'Shoulder extension, adduction, internal rotation' },
    teres_major: { name: 'Teres major', region: 'Back', where: 'A small thick muscle below the shoulder blade, running to the upper arm bone.', does: 'Helps the lats pull the arm down and back.', actions: 'Shoulder extension, adduction, internal rotation' },
    trapezius: { name: 'Trapezius', region: 'Back', where: 'A large diamond-shaped muscle from the base of the skull across the shoulders to the middle of the spine. It has upper, middle and lower parts.', does: 'Lifts, pulls back and lowers the shoulder blades and helps them rotate upward in overhead movements.', actions: 'Scapular elevation, retraction, depression, upward rotation' },
    rhomboids: { name: 'Rhomboids', region: 'Back', where: 'Deep to the trapezius, between the spine and the inner edge of the shoulder blade.', does: 'Pulls the shoulder blades toward the spine.', actions: 'Scapular retraction, downward rotation' },
    erector_spinae: { name: 'Erector spinae', region: 'Back', where: 'Two thick columns of muscle running along both sides of the spine.', does: 'Keeps the spine upright and straightens it. Works hard to hold your posture in lifts.', actions: 'Spinal extension, resists spinal flexion' },
    gluteus_maximus: { name: 'Gluteus maximus', region: 'Lower body', where: 'The largest muscle of the buttocks, from the back of the pelvis to the thigh bone.', does: 'Straightens the hip, which drives you up out of a squat.', actions: 'Hip extension, external rotation' },
    gluteus_medius: { name: 'Gluteus medius', region: 'Lower body', where: 'On the outside of the hip, under the upper part of the gluteus maximus.', does: 'Lifts the leg out to the side and keeps the pelvis level when you stand on one leg or squat.', actions: 'Hip abduction, pelvic stability' },
    rectus_femoris: { name: 'Rectus femoris', region: 'Lower body', where: 'The middle of the front of the thigh. It crosses both the hip and the knee.', does: 'Straightens the knee and lifts the thigh.', actions: 'Knee extension, hip flexion' },
    vastus_lateralis: { name: 'Vastus lateralis', region: 'Lower body', where: 'The outer front of the thigh.', does: 'Straightens the knee.', actions: 'Knee extension' },
    vastus_medialis: { name: 'Vastus medialis', region: 'Lower body', where: 'The inner front of the thigh, just above the knee.', does: 'Straightens the knee and helps keep the kneecap tracking.', actions: 'Knee extension' },
    hamstrings: { name: 'Hamstrings', region: 'Lower body', where: 'The back of the thigh. This is a group of three muscles (biceps femoris, semitendinosus and semimembranosus), shown here as one.', does: 'Bends the knee and helps straighten the hip.', actions: 'Knee flexion, hip extension' },
    adductors: { name: 'Adductors', region: 'Lower body', where: 'The inner thigh. This is a group of several muscles.', does: 'Pulls the thigh toward the middle of the body. The largest one, adductor magnus, also helps straighten the hip.', actions: 'Hip adduction, assists hip extension' },
    gastrocnemius: { name: 'Gastrocnemius', region: 'Lower body', where: 'The larger, outer muscle of the calf. It crosses the knee and the ankle.', does: 'Points the foot down and helps bend the knee.', actions: 'Ankle plantar flexion, assists knee flexion' },
    soleus: { name: 'Soleus', region: 'Lower body', where: 'The deep calf muscle under the gastrocnemius.', does: 'Points the foot down. It does most of the work when the knee is bent.', actions: 'Ankle plantar flexion' },
    tibialis_anterior: { name: 'Tibialis anterior', region: 'Lower body', where: 'The front of the shin.', does: 'Lifts the front of the foot toward the shin.', actions: 'Ankle dorsiflexion' }
  };
  Object.keys(M).forEach(function (k) { M[k].id = k; });

  var GROUPS = {
    quadriceps: { name: 'Quadriceps', ids: ['rectus_femoris', 'vastus_lateralis', 'vastus_medialis'], note: 'Vastus intermedius lies deep under rectus femoris and is not shown.' },
    deltoids: { name: 'Deltoids', ids: ['anterior_deltoid', 'lateral_deltoid', 'posterior_deltoid'] },
    glutes: { name: 'Glutes', ids: ['gluteus_maximus', 'gluteus_medius'] },
    calves: { name: 'Calves', ids: ['gastrocnemius', 'soleus'] },
    forearms: { name: 'Forearms', ids: ['forearm_flexors', 'forearm_extensors', 'brachioradialis'] },
    core: { name: 'Core', ids: ['rectus_abdominis', 'external_oblique'] }
  };

  /* Exercises with a built, tested animation. Keys are STRIVON library ids. */
  var P = {
    db_curl: {
      anim: 'anim.db_curl.v1', alt: ['Dumbbell biceps curl', 'Standing dumbbell curl'], category: 'Arms · Weight training', purpose: 'Build strength and size in the front of the upper arm.',
      description: 'A standing, two-arm dumbbell curl with palms facing forward (supinated grip). The upper arms stay still and the elbows do all the bending.',
      demo: 'Shown standing with both arms curling together.',
      primary: ['biceps_brachii'], secondary: ['brachialis', 'brachioradialis'], stabilizers: ['forearm_flexors', 'anterior_deltoid', 'rectus_abdominis', 'erector_spinae'],
      joints: 'Elbow (main), wrist and shoulder (held steady)', movement: 'Elbow flexion with the forearm turned palm-up',
      setup: ['Stand tall with your feet hip-width apart and a slight bend in your knees.', 'Hold a dumbbell in each hand with your arms straight by your sides and your palms facing forward.', 'Pull your shoulders down and back and brace your abs lightly.'],
      steps: ['Keep your upper arms against your sides and curl both dumbbells up by bending only at the elbows.', 'Keep turning the weights up until your forearms are close to vertical and you feel your biceps squeeze, without letting your elbows drift forward.', 'Pause for a moment at the top.', 'Lower the dumbbells slowly, taking about twice as long as the lift, until your arms are straight again.'],
      path: 'The dumbbells travel in an arc from beside your thighs up to the front of your shoulders. Your upper arms barely move.',
      rom: 'From fully straight arms to about 130 to 150 degrees of elbow bend. Stop before the weight rests on your shoulders.',
      ending: 'At the top your elbows are still beside your ribs and the dumbbells are near shoulder height. Return all the way down with control before the next rep.',
      breathing: 'Breathe out as you curl the weights up. Breathe in as you lower them.',
      tempo: 'About 1 second up, a short pause, and 2 to 3 seconds down.',
      mistakes: [
        { what: 'Swinging the body or leaning back to start the lift.', why: 'Momentum takes work away from the biceps and puts load on your lower back.', fix: 'Use a lighter weight and keep your torso still. Stand with your back near a wall if needed.' },
        { what: 'Letting your elbows drift forward as you curl.', why: 'The front of your shoulder takes over, and the biceps loses tension at the top.', fix: 'Keep your elbows pinned beside your ribs for the whole rep.' },
        { what: 'Dropping the weights quickly on the way down.', why: 'The lowering phase builds strength too. Dropping it wastes half the rep and can stress the elbow.', fix: 'Count to two or three while lowering.' },
        { what: 'Bending your wrists.', why: 'The wrist takes load that should be in the arm.', fix: 'Keep your wrists straight and strong, as if your knuckles continue the line of your forearm.' }
      ],
      cues: ['Elbows glued to your sides.', 'Squeeze at the top, control at the bottom.', 'Do not swing.'],
      safety: ['Choose a weight you can lift with no swinging for every rep.', 'Stop if you feel sharp pain in the elbow or the front of the shoulder.'],
      variations: { easier: ['Lighter dumbbells', 'Seated curl against a bench back'], harder: ['Slower lowering phase (4 seconds)', 'Incline dumbbell curl for a longer stretch'] },
      alternatives: ['hammer_curl', 'cable_curl', 'barbell_curl'], equipment: 'A pair of dumbbells.'
    },
    pushup: {
      anim: 'anim.pushup.v1', alt: ['Press-up', 'Floor push-up'], category: 'Chest · Bodyweight', purpose: 'Build pushing strength through the chest, shoulders and triceps while training the core to hold a straight body.',
      description: 'A standard push-up on the floor with your body in one straight line from head to heels.',
      demo: 'Shown from the side with hands under the shoulders and a straight body line.',
      primary: ['pectoralis_major'], secondary: ['triceps_brachii', 'anterior_deltoid', 'serratus_anterior'], stabilizers: ['rectus_abdominis', 'external_oblique', 'gluteus_maximus', 'quadriceps'],
      joints: 'Elbow and shoulder (moving), spine, hips and knees (held still)', movement: 'Horizontal push: elbow extension with shoulder horizontal adduction',
      setup: ['Place your hands on the floor just wider than your shoulders, fingers pointing forward, directly under your shoulders.', 'Straighten your legs and balance on the balls of your feet, feet about hip-width apart.', 'Squeeze your glutes and brace your abs so your body forms one straight line from head to heels.'],
      steps: ['Bend your elbows to lower your whole body together. Keep your elbows at roughly 45 degrees from your torso, not flared straight out.', 'Lower until your chest is a few centimetres from the floor.', 'Push the floor away to straighten your arms, moving your body as one straight piece.', 'Finish with your arms straight and your shoulder blades spread, without letting your hips sag.'],
      path: 'Your body moves down and up as a plank. Your hands stay planted and your head stays in line with your spine.',
      rom: 'From straight arms to chest a few centimetres above the floor, with elbows bent to about 90 degrees or a little deeper.',
      ending: 'At the top, arms are straight and the body is still one line. Reset your brace before the next rep.',
      breathing: 'Breathe in as you lower. Breathe out as you push up.',
      tempo: 'About 2 seconds down, a brief pause, and 1 second up.',
      mistakes: [
        { what: 'Hips sagging toward the floor.', why: 'The lower back arches and the core stops doing its job.', fix: 'Squeeze your glutes and abs. Do the push-up from your knees or on a raised surface until you can hold the line.' },
        { what: 'Hips piking up in the air.', why: 'It shortens the range and takes load off the chest.', fix: 'Imagine a straight line from your ears to your heels and keep it.' },
        { what: 'Elbows flared straight out to the sides.', why: 'It puts extra stress on the front of the shoulders.', fix: 'Keep your elbows at about 45 degrees from your torso.' },
        { what: 'Only going down a short way.', why: 'The muscles work through a smaller range.', fix: 'Lower until your chest is a few centimetres from the floor. Use an incline if full range is too hard.' },
        { what: 'Head dropping or looking forward.', why: 'It strains the neck and breaks the straight line.', fix: 'Look at a spot on the floor just ahead of your hands and keep your neck long.' }
      ],
      cues: ['One straight line.', 'Screw your hands into the floor.', 'Push the floor away.'],
      safety: ['Keep your wrists comfortable. Place your hands on handles or dumbbells if the wrists hurt.', 'Stop if you feel sharp pain in your shoulder or wrist.'],
      variations: { easier: ['Incline push-up (hands on a bench)', 'Knee push-up'], harder: ['Feet-elevated push-up', 'Slow-tempo push-up', 'Archer push-up'] },
      alternatives: ['incline_pushup', 'db_bench_press', 'machine_chest_press'], equipment: 'None. Bodyweight only.'
    },
    bodyweight_squat: {
      anim: 'anim.bodyweight_squat.v1', alt: ['Air squat', 'Bodyweight squat'], category: 'Legs · Bodyweight', purpose: 'Build strength in the thighs and hips and practise a basic squatting pattern.',
      description: 'A squat with your body weight only, down to about thigh-parallel, with arms reaching forward for balance.',
      demo: 'Shown from the side down to thighs parallel with the floor.',
      primary: ['quadriceps', 'gluteus_maximus'], secondary: ['hamstrings', 'adductors'], stabilizers: ['erector_spinae', 'rectus_abdominis', 'gluteus_medius', 'gastrocnemius', 'soleus'],
      joints: 'Hip, knee and ankle', movement: 'Squat: hip and knee flexion down, hip and knee extension up',
      setup: ['Stand with your feet about shoulder-width apart and toes turned out slightly.', 'Take a breath in and brace your abs.', 'Reach your arms forward at shoulder height to help you balance.'],
      steps: ['Start the movement by pushing your hips back and bending your knees at the same time.', 'Lower under control, keeping your whole foot flat on the floor and your knees pointing the same way as your toes.', 'Keep your chest up and your back flat as your torso leans forward a little.', 'Go down until your thighs are about parallel to the floor, or as deep as you can control.', 'Push through the whole foot to stand up and squeeze your glutes at the top.'],
      path: 'Your hips travel down and slightly back in a smooth curve. Your weight stays over the middle of your feet.',
      rom: 'From standing to about thigh-parallel. Depth that you can control with a flat back and heels down is the right depth for you.',
      ending: 'You finish standing tall with hips and knees fully straight and your glutes squeezed. Reset before the next rep.',
      breathing: 'Breathe in on the way down. Breathe out as you stand up.',
      tempo: 'About 2 seconds down, a brief pause at the bottom, and 1 second up.',
      mistakes: [
        { what: 'Knees collapsing inward.', why: 'It puts extra strain on the knee and takes work away from the hips.', fix: 'Push your knees out over your toes. A light band above the knees can help you learn the feel.' },
        { what: 'Heels lifting off the floor.', why: 'Balance shifts forward and the knees take more stress.', fix: 'Keep your weight on the middle of your foot. Raise your heels on a thin plate if your ankles are tight.' },
        { what: 'Rounding the lower back at the bottom.', why: 'The spine is no longer stable.', fix: 'Reduce your depth to where you can keep a flat back.' },
        { what: 'Dropping fast and bouncing at the bottom.', why: 'You lose control and put stress on the knees.', fix: 'Take two seconds to go down and stay tight.' }
      ],
      cues: ['Hips back, knees out.', 'Whole foot on the floor.', 'Chest up.'],
      safety: ['Stop if you feel sharp knee or hip pain.', 'Use a chair or box behind you as a depth target if you are unsure.'],
      variations: { easier: ['Box squat to a chair', 'Partial-range squat'], harder: ['Pause squat', 'Jump squat', 'Goblet squat'] },
      alternatives: ['goblet_squat', 'step_up', 'leg_press'], equipment: 'None. Bodyweight only.'
    },
    db_shoulder_press: {
      anim: 'anim.db_shoulder_press.v1', alt: ['Overhead dumbbell press', 'Dumbbell military press'], category: 'Shoulders · Weight training', purpose: 'Build pressing strength in the shoulders and triceps.',
      description: 'A standing two-arm dumbbell press from shoulder height to overhead. It can also be done seated with back support.',
      demo: 'Shown standing, both arms pressing together.',
      primary: ['anterior_deltoid', 'lateral_deltoid'], secondary: ['triceps_brachii', 'trapezius', 'serratus_anterior'], stabilizers: ['rectus_abdominis', 'erector_spinae', 'gluteus_maximus'],
      joints: 'Shoulder and elbow (moving), scapula, spine (held still)', movement: 'Vertical push: shoulder flexion and abduction with elbow extension and upward scapular rotation',
      setup: ['Stand with your feet hip-width apart, glutes tight and ribs down.', 'Hold a dumbbell in each hand at shoulder height with your palms facing forward and your elbows slightly in front of the body.', 'Keep your wrists straight with the weights stacked over your forearms.'],
      steps: ['Press the dumbbells straight up and slightly inward until your arms are almost straight over your shoulders.', 'Keep your ribs down and do not lean back.', 'Pause briefly overhead without shrugging your shoulders up toward your ears.', 'Lower the weights slowly back to shoulder height.'],
      path: 'The dumbbells move up in a smooth line over your shoulders and come slightly closer together at the top.',
      rom: 'From dumbbells at shoulder height, elbows bent about 90 degrees, to arms nearly straight overhead.',
      ending: 'At the top your biceps are near your ears and the dumbbells are over your shoulders. Lower under control to the start.',
      breathing: 'Breathe in at the bottom and brace. Breathe out as you press the weights up.',
      tempo: 'About 1 second up, a short pause, and 2 seconds down.',
      mistakes: [
        { what: 'Arching the lower back and leaning back.', why: 'It turns the press into an awkward incline and stresses the lower back.', fix: 'Squeeze your glutes and abs, keep your ribs down, and use a lighter weight.' },
        { what: 'Pressing the weights out in front instead of straight up.', why: 'It overloads the front of the shoulder and is harder to control.', fix: 'Press up and slightly inward over your shoulders.' },
        { what: 'Shrugging toward your ears at the top.', why: 'The neck muscles take over from the shoulders.', fix: 'Reach up tall, but keep your shoulders lowered.' },
        { what: 'Using a weight so heavy the dumbbells wobble.', why: 'You lose control, and the shoulder joint carries the stress.', fix: 'Choose a weight you can press smoothly for every rep.' }
      ],
      cues: ['Ribs down, glutes tight.', 'Press straight up.', 'Control the way down.'],
      safety: ['Stop if you feel a pinch at the top of the shoulder.', 'Press seated against a back support if you cannot keep your back still standing.'],
      variations: { easier: ['Seated with back support', 'Alternating single-arm press', 'Lighter dumbbells'], harder: ['Heavier dumbbells', 'Slow lowering phase', 'Single-arm standing press'] },
      alternatives: ['db_arnold_press', 'machine_shoulder_press', 'barbell_overhead_press'], equipment: 'A pair of dumbbells.'
    },
    lat_pulldown: {
      anim: 'anim.lat_pulldown.v1', alt: ['Lat pull-down', 'Wide-grip pulldown'], category: 'Back · Machine and cable', purpose: 'Build pulling strength in the large muscles of the back.',
      description: 'A seated cable pulldown with a wide overhand grip, pulling the bar from overhead to the upper chest.',
      demo: 'Shown seated with a wide overhand grip, a slight lean back, and the bar pulled to the upper chest.',
      primary: ['latissimus_dorsi'], secondary: ['teres_major', 'biceps_brachii', 'brachialis', 'brachioradialis', 'posterior_deltoid', 'rhomboids', 'trapezius'], stabilizers: ['forearm_flexors', 'rectus_abdominis', 'erector_spinae'],
      joints: 'Shoulder and elbow (moving), scapula', movement: 'Vertical pull: shoulder adduction and extension with elbow flexion and scapular depression',
      setup: ['Sit and secure your thighs under the pads with your feet flat on the floor.', 'Grab the bar with an overhand grip a little wider than your shoulders.', 'Lean back slightly, keep your chest up, and start with your arms nearly straight and your shoulders pulled down.'],
      steps: ['Begin by pulling your shoulder blades down, then pull your elbows down and slightly back toward your sides.', 'Pull the bar to your upper chest, about collarbone height. Keep your chest lifted.', 'Squeeze your back muscles at the bottom.', 'Let the bar rise slowly until your arms are straight again, keeping a gentle stretch in your lats.'],
      path: 'The bar moves in a vertical line in front of your face to your upper chest. Your elbows travel down and slightly back.',
      rom: 'From nearly straight arms overhead to the bar at the upper chest.',
      ending: 'At the bottom the bar is at your upper chest with elbows by your sides. Return with control all the way to the stretch.',
      breathing: 'Breathe in at the top. Breathe out as you pull the bar down.',
      tempo: 'About 1 second down, a brief squeeze, and 2 to 3 seconds up.',
      mistakes: [
        { what: 'Leaning far back and swinging the bar down.', why: 'It becomes a row and momentum does the work, not the lats.', fix: 'Keep only a slight lean and use a weight you can control.' },
        { what: 'Pulling the bar behind your neck.', why: 'It puts the shoulder in a stressful position.', fix: 'Always pull the bar in front, to your upper chest.' },
        { what: 'Shrugging your shoulders up toward your ears.', why: 'The upper traps take over from the lats.', fix: 'Start each rep by pulling your shoulder blades down.' },
        { what: 'Letting the bar yank your arms up at the top.', why: 'You lose control of the stretch.', fix: 'Let the bar rise slowly while keeping your shoulders in their sockets.' }
      ],
      cues: ['Chest up.', 'Drive your elbows down.', 'Shoulders away from ears.'],
      safety: ['Pull the bar in front of your head, not behind it.', 'Stop if you feel a pinch in the front of the shoulder.'],
      variations: { easier: ['Machine-assisted pulldown', 'Lighter weight'], harder: ['Slow lowering phase', 'Pull-up'] },
      alternatives: ['close_grip_lat_pulldown', 'seated_cable_row', 'pullup'], equipment: 'A cable machine with a lat pulldown bar and thigh pads.'
    }
  };

  /* Words in the library's free-text secondary field to muscle ids. */
  var WORDS = [
    [/triceps/i, ['triceps_brachii']], [/biceps/i, ['biceps_brachii']], [/forearm|grip/i, ['forearm_flexors']],
    [/front shoulder|front delt|anterior/i, ['anterior_deltoid']], [/rear delt|rear shoulder|posterior/i, ['posterior_deltoid']], [/shoulder|delt/i, ['anterior_deltoid', 'lateral_deltoid']],
    [/upper chest|chest|pec/i, ['pectoralis_major']], [/lat|back/i, ['latissimus_dorsi']], [/trap/i, ['trapezius']], [/rhomboid/i, ['rhomboids']],
    [/glute/i, ['gluteus_maximus']], [/hamstring/i, ['hamstrings']], [/quad/i, ['rectus_femoris', 'vastus_lateralis', 'vastus_medialis']], [/inner thigh|adductor/i, ['adductors']],
    [/calves|calf/i, ['gastrocnemius', 'soleus']], [/oblique/i, ['external_oblique']], [/core|abs|abdom/i, ['rectus_abdominis']], [/lower back|spine|erector/i, ['erector_spinae']]
  ];
  var MAIN = {
    chest: ['pectoralis_major'], shoulders: ['anterior_deltoid', 'lateral_deltoid', 'posterior_deltoid'], back: ['latissimus_dorsi', 'rhomboids', 'teres_major'], traps: ['trapezius'],
    biceps: ['biceps_brachii', 'brachialis'], triceps: ['triceps_brachii'], forearms: ['forearm_flexors', 'forearm_extensors', 'brachioradialis'],
    quads: ['rectus_femoris', 'vastus_lateralis', 'vastus_medialis'], hamstrings: ['hamstrings'], glutes: ['gluteus_maximus', 'gluteus_medius'], calves: ['gastrocnemius', 'soleus'], core: ['rectus_abdominis', 'external_oblique']
  };

  function expand(list) {
    var out = [];
    (list || []).forEach(function (id) { (GROUPS[id] ? GROUPS[id].ids : [id]).forEach(function (x) { if (M[x] && out.indexOf(x) === -1) out.push(x); }); });
    return out;
  }

  /* Exercises that have a movement animation (pattern-based families in x3d/families.js). Kept here so the app can show 3D buttons without loading Three.js. tests/x3d.test.js checks this list against families.js. */
  var MAPPED = {};
  ('squat_pulse sumo_squat_pulse curtsy_lunge db_curtsy_lunge curtsy_lunge_pulse split_squat_pulse wide_glute_bridge bridge_pulse slow_negative_calf_raise db_single_arm_press band_y_raise cable_y_raise band_shrug cable_shrug band_good_morning band_squat cable_deadlift negative_pullup negative_chinup scapular_pullup toes_to_bar pike_pushup ' +
  'tuck_crunch jackknife_situp pike_crunch seated_torso_twist close_grip_lat_pulldown reverse_grip_lat_pulldown machine_wide_pulldown machine_neutral_pulldown plank_to_down_dog pushup_to_pike reverse_hyper_floor burpee half_burpee squat_thrust inchworm plank_walkout inchworm_pushup walkout_pushup backpack_lunge backpack_reverse_lunge backpack_split_squat backpack_bulgarian_split_squat backpack_overhead_triceps kb_press kb_push_press cable_triceps_pushdown_single toe_raise slider_hamstring_curl pullup_bar_scap_shrug_hang db_thruster barbell_thruster bodyweight_thruster db_push_press barbell_push_press single_leg_calf_raise staggered_pushup one_leg_pushup l_sit_pullup single_leg_bridge single_leg_hip_thrust kb_reverse_lunge kb_lunge_forward staggered_squat db_staggered_squat pushup_shoulder_tap walking_lunge_pulse isometric_lunge_pulse frog_squat overhead_squat_bw barbell_overhead_squat db_goblet_reverse_lunge db_goblet_lunge cable_overhead_triceps cable_reverse_pushdown ' +
    'backpack_bent_row_hold backpack_curl backpack_deadlift backpack_goblet_squat backpack_good_morning ' +
    'backpack_hip_thrust backpack_lateral_lunge backpack_overhead_press backpack_pause_squat ' +
    'backpack_pushup backpack_rdl backpack_row backpack_russian_twist backpack_single_leg_rdl ' +
    'backpack_squat backpack_step_up backpack_swing band_chest_fly band_chest_press band_curl ' +
    'band_deadlift band_face_level_row band_face_pull band_fire_hydrant band_front_raise ' +
    'band_glute_kickback band_hammer_curl band_incline_press band_kneeling_crunch band_lateral_raise ' +
    'band_leg_extension band_overhead_triceps band_pallof_press band_pull_apart band_pull_through ' +
    'band_reverse_fly band_row band_seated_abduction band_shoulder_press band_single_arm_chest_press ' +
    'band_single_arm_press band_single_arm_row band_skullcrusher band_standing_hip_extension ' +
    'band_straight_arm_pulldown band_triceps_pushdown band_upright_row band_woodchop band_wrist_curl ' +
    'bar_shrug barbell_bench_press barbell_box_squat barbell_bulgarian_split_squat barbell_calf_raise ' +
    'barbell_close_grip_press barbell_curl barbell_curl_close barbell_curl_wide barbell_deadlift ' +
    'barbell_decline_press barbell_drag_curl barbell_floor_press barbell_floor_pullover_straight ' +
    'barbell_front_raise barbell_front_squat barbell_glute_bridge barbell_good_morning barbell_hip_thrust ' +
    'barbell_incline_press barbell_jm_press barbell_lunge barbell_overhead_press barbell_pause_deadlift ' +
    'barbell_pause_squat barbell_pendlay_row barbell_pin_press barbell_preacher_curl barbell_rack_pull ' +
    'barbell_rdl barbell_reverse_curl barbell_reverse_lunge barbell_row barbell_row_pause barbell_shrug ' +
    'barbell_single_leg_rdl barbell_skullcrusher barbell_split_squat barbell_squat ' +
    'barbell_squat_pause_front barbell_step_up barbell_stiff_leg_deadlift barbell_sumo_deadlift ' +
    'barbell_underhand_row barbell_upright_row barbell_walking_lunge barbell_wide_grip_press ' +
    'barbell_wrist_curl bench_dip bench_dip_feet_elevated bent_over_reverse_fly_bw bicycle_crunch ' +
    'bird_dog bird_dog_hold boat_hold bodyweight_skullcrusher bodyweight_squat box_jump box_jump_step ' +
    'box_pistol_squat box_squat_chair bulgarian_split_squat butt_kicks cable_bayesian_curl ' +
    'cable_chest_press cable_crossover_mid cable_crunch cable_curl cable_fly cable_front_raise ' +
    'cable_glute_kickback cable_hammer_curl cable_hip_abduction cable_incline_fly ' +
    'cable_kneeling_face_pull cable_lat_pullover cable_lateral_raise cable_leg_curl_standing ' +
    'cable_leg_extension_seated cable_low_fly cable_lying_triceps_extension cable_neutral_row ' +
    'cable_overhead_curl cable_pallof_press cable_preacher_curl cable_pull_through ' +
    'cable_pullthrough_single_leg cable_rear_delt_fly cable_reverse_curl cable_reverse_curl_ez ' +
    'cable_reverse_fly_low cable_rope_hammer_curl cable_seated_row_wide_overhand cable_side_bend ' +
    'cable_single_arm_fly cable_single_arm_pulldown cable_single_arm_row_standing cable_standing_press ' +
    'cable_straight_arm_pulldown cable_triceps_kickback cable_upright_row cable_woodchop cable_wrist_curl ' +
    'calf_raise captains_chair_knee_raise captains_chair_leg_raise chest_to_bar_pullup chinup ' +
    'close_grip_pullup close_grip_pushup cobra_lift cossack_squat cross_body_mountain_climber ' +
    'cross_crunch cross_jack crunch db_21s_curl db_bench_press db_bench_press_pause db_bent_lateral_raise ' +
    'db_bent_row_two db_box_squat db_bulgarian_split_squat db_calf_raise db_close_grip_press ' +
    'db_concentration_curl db_cossack_squat db_cross_body_hammer db_curl db_deadlift db_decline_fly_flat ' +
    'db_deficit_reverse_lunge db_drag_curl db_farmer_carry db_floor_fly db_floor_pullover db_front_raise ' +
    'db_front_squat db_glute_bridge db_gorilla_row db_hammer_curl_cross_body db_hex_press db_hip_thrust ' +
    'db_incline_curl db_incline_fly db_incline_hammer_curl db_incline_press db_incline_press_neutral ' +
    'db_incline_rear_fly db_kickstand_rdl db_lateral_lunge db_lateral_raise db_lunge db_neutral_press ' +
    'db_overhead_triceps db_pistol_assisted db_preacher_curl db_pullover db_rear_delt_fly db_reverse_curl ' +
    'db_reverse_lunge db_reverse_wrist_curl db_row db_russian_twist db_seal_row ' +
    'db_seated_alternating_curl db_seated_rear_fly db_shoulder_press db_shrug db_side_bend ' +
    'db_single_arm_floor_press db_single_arm_row_incline db_single_leg_rdl db_skullcrusher db_split_squat ' +
    'db_squat_jump db_squeeze_press db_step_up_weighted db_stiff_leg_deadlift db_sumo_deadlift ' +
    'db_sumo_squat db_swing db_tate_press db_triceps_kickback db_upright_row db_walking_lunge db_woodchop ' +
    'db_wrist_curl db_zottman_curl dead_bug dead_hang decline_close_pushup decline_diamond_pushup ' +
    'decline_pushup_wide deep_squat_hold diamond_pushup donkey_kick dragon_squat face_pull fast_feet ' +
    'feet_elevated_pushup fire_hydrant floor_back_extension floor_db_press floor_triceps_extension ' +
    'flutter_kick forward_lunge glute_bridge glute_bridge_hold glute_kickback_machine goblet_squat ' +
    'good_morning_bw hammer_curl hanging_knee_raise hanging_leg_raise high_knees high_to_low_cable_fly ' +
    'hip_abduction_machine hip_adduction_machine hip_thrust_bench hip_thrust_hold_core hollow_hold ' +
    'incline_diamond_pushup incline_pushup inverted_row_bar inverted_row_feet_elevated ' +
    'inverted_row_underhand inverted_row_wide jump_squat jumping_jack kb_deadlift kb_floor_press ' +
    'kb_goblet_cossack kb_goblet_curl kb_goblet_lateral_lunge kb_goblet_squat kb_hip_thrust ' +
    'kb_overhead_triceps kb_pullover kb_row kb_russian_twist kb_side_bend kb_single_arm_swing ' +
    'kb_single_leg_rdl kb_sumo_deadlift kb_swing knee_diamond_pushup knee_pushup landmine_row ' +
    'lat_pulldown lateral_lunge leg_curl leg_extension leg_press leg_press_high_feet ' +
    'leg_press_narrow_feet leg_press_wide_feet leg_raise leg_raise_hip_lift low_impact_jack ' +
    'low_to_high_cable_fly lying_hip_raise machine_ab_crunch machine_back_extension ' +
    'machine_bicep_curl_single machine_biceps_curl machine_chest_press machine_chest_supported_row ' +
    'machine_decline_press machine_incline_press machine_pec_fly_single machine_preacher_curl ' +
    'machine_rear_delt_row machine_row machine_seated_leg_press_calf machine_shoulder_press ' +
    'machine_single_arm_row march_in_place meadows_row mountain_climber mountain_climber_slow ' +
    'mountain_climber_sprint narrow_squat negative_pushup neutral_pullup oblique_crunch pallof_press ' +
    'pause_squat pec_deck pistol_squat pistol_squat_assisted plank plank_jack plank_shoulder_tap ' +
    'plate_loaded_chest_press plate_loaded_high_row plate_loaded_incline_press plate_loaded_low_row ' +
    'plate_loaded_shoulder_press pop_squat prisoner_squat prone_i_raise prone_leg_curl prone_t_raise ' +
    'prone_w_raise prone_y_raise pullup pushup quadruped_leg_lift reverse_crunch reverse_crunch_pulse ' +
    'reverse_lunge reverse_pec_deck romanian_deadlift running_man russian_twist scissor_jacks ' +
    'scissor_kick seal_jack seated_cable_row seated_calf_raise_bw seated_calf_raise_machine ' +
    'seated_db_calf_raise seated_leg_curl seated_leg_extension_bw seated_march shrimp_squat ' +
    'side_bend_standing side_lunge_balance side_plank side_plank_hip_dip side_plank_knee ' +
    'side_plank_leg_lift single_arm_cable_press single_arm_cable_row single_arm_chest_press_machine ' +
    'single_leg_box_squat single_leg_chair_squat single_leg_good_morning single_leg_leg_extension ' +
    'single_leg_machine_curl single_leg_press single_leg_rdl sit_to_stand situp skater_squat ' +
    'skater_squat_bw slow_bicycle_crunch slow_dead_bug smith_bent_row smith_calf_raise smith_front_squat ' +
    'smith_hip_thrust smith_incline_press smith_lunge smith_machine_bench_press ' +
    'smith_machine_good_morning smith_machine_row_underhand smith_machine_squat smith_rdl ' +
    'smith_shoulder_press smith_shrug smith_split_squat smith_upright_row split_squat sprint_in_place ' +
    'squat_hold squat_jump_stick squat_punch standing_kickback standing_leg_curl_machine ' +
    'standing_side_crunch star_jump step_down_chair step_up step_up_knee_drive sumo_squat superman ' +
    'superman_pull_back superman_pulse supported_calf_raise t_bar_row tempo_lunge tempo_pushup ' +
    'tempo_squat triceps_pushdown tuck_hold_floor tuck_jump tuck_sit_hold twisting_mountain_climber ' +
    'v_sit_hold v_up walking_lunge wall_sit wide_grip_cable_row wide_incline_pushup wide_knee_pushup ' +
    'wide_pullup wide_pushup yates_row static_lunge_hold split_squat_hold calf_isometric_hold ' +
    'single_leg_calf_hold chinup_hold pike_hold flexed_arm_hang eccentric_calf_drop wall_tibialis_raise halfway_hold_pushup db_single_leg_calf_raise ring_row ring_row_feet_elevated ring_pullup ring_chinup ring_knee_raise ring_pushup windshield_wiper heel_slide_dead_bug single_leg_bridge_hold single_leg_bridge_march spanish_squat_bw toe_touch heel_drop_calf lying_knee_to_chest supine_toe_tap leg_lower_hold hollow_hold_arms_up hollow_flutter reach_situp butterfly_situp long_lever_crunch toe_reach_crunch feet_elevated_bridge frog_pump bridge_march cobra_hold prone_hip_extension bear_hold standing_balance_hold standing_knee_strike standing_leg_swing shadow_boxing wall_hip_hinge wall_angel wall_angel_hold wall_slide_press isometric_chest_press front_raise_isometric lateral_raise_isometric cyclist_squat_bw heel_elevated_squat '
  ).split(' ').forEach(function (i) { if (i) MAPPED[i] = 1; });

  F.X3D = {
    MUSCLES: M, GROUPS: GROUPS, PROFILES: P,
    expand: expand,
    hasAnimation: function (exId) { return !!(P[exId] || MAPPED[exId]); },
    patternBased: function (exId) { return !P[exId] && !!MAPPED[exId]; },
    mappedIds: function () { return Object.keys(MAPPED); },
    profile: function (exId) { return P[exId] || null; },
    /* Muscle mapping for any library exercise. verified:false means it was derived from muscle-group fields. */
    muscleMap: function (exId) {
      var pr = P[exId];
      if (pr) return { primary: expand(pr.primary), secondary: expand(pr.secondary).filter(function (x) { return expand(pr.primary).indexOf(x) === -1; }), stabilizers: expand(pr.stabilizers), derived: false };
      var ex = F.EX && F.EX[exId]; if (!ex) return { primary: [], secondary: [], stabilizers: [], derived: true };
      var prim = (MAIN[ex.m] || []).slice(), sec = [];
      WORDS.forEach(function (w) { if (ex.sec && w[0].test(ex.sec)) w[1].forEach(function (id) { if (prim.indexOf(id) === -1 && sec.indexOf(id) === -1) sec.push(id); }); });
      return { primary: prim, secondary: sec, stabilizers: [], derived: true };
    },
    /* Library exercises that train a muscle (primary first), for the muscle info card. */
    exercisesFor: function (muscleId, limit) {
      var res = [], rest = [];
      (F.EXERCISES || []).forEach(function (e) {
        var mm = F.X3D.muscleMap(e.id);
        if (mm.primary.indexOf(muscleId) !== -1) res.push(e); else if (mm.secondary.indexOf(muscleId) !== -1) rest.push(e);
      });
      res.sort(function (a, b) { return (P[b.id] ? 1 : 0) - (P[a.id] ? 1 : 0); });
      return res.concat(rest).slice(0, limit || 8);
    },
    /* Review status for the quality-control panel. Only automated checks are marked done. */
    review: function (exId) {
      var has = !!P[exId], pat = !has && !!MAPPED[exId];
      if (pat) return {
        'Exercise information': 'From the STRIVON library, pending review',
        'Anatomical mapping': 'Estimated from the library muscle group. Not individually verified',
        'Animation': 'Pattern-based approximation for this movement type. Machine-checked for joint limits only. Coach review pending',
        'Technique instructions': 'From the STRIVON library, pending review',
        'Equipment information': 'Drawn from the movement pattern. Approximate',
        'Overall': 'Not verified'
      };
      return has ? {
        'Exercise information': 'Written, pending expert review',
        'Anatomical mapping': 'Written from standard kinesiology, pending expert review',
        'Animation': 'Built and tested in a browser (automated). Visual check by a coach still pending',
        'Technique instructions': 'Written, pending coach review',
        'Equipment information': 'Checked against the animation (automated)',
        'Overall': 'Not yet fully verified'
      } : {
        'Exercise information': 'From the STRIVON library, pending review',
        'Anatomical mapping': 'Estimated from the library muscle group. Not individually verified',
        'Animation': 'Missing: no animation has been built for this exercise yet',
        'Technique instructions': 'From the STRIVON library, pending review',
        'Equipment information': 'From the STRIVON library',
        'Overall': 'Not verified. No 3D animation'
      };
    },
    SOURCES: [
      'General anatomy reference works, for example Gray’s Anatomy for Students and Kendall’s Muscles: Testing and Function. Each profile still has to be checked against them by a reviewer.',
      'General strength and conditioning texts, for example the NSCA Essentials of Strength Training and Conditioning, for technique and breathing conventions.',
      'These are named as the references to review against. They were not consulted live while writing, and no activation percentages are claimed anywhere.'
    ]
  };
})();
