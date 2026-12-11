# STRIVON 3D exercise system: how it is built and how to add exercises

## What exists today
- A jointed anatomical mannequin built in code (`public/app/js/x3d/figure.js`): a ghost-like skin, 28 named muscle shapes, a plain grey head (no face), hands with fingers and thumbs, and feet with toes. Modes: Body (solid figure) and Anatomy (muscles, with working muscles coloured red / orange / blue). The same figure is used by every animated exercise.
- 28 named muscle meshes with stable ids (`MUSCLE_IDS`), shown as simple ellipsoids on the body segments. Muscles are indicative, not a dissection.
- Five animations (`anims.js`): `anim.db_curl.v1`, `anim.pushup.v1`, `anim.bodyweight_squat.v1`, `anim.db_shoulder_press.v1`, `anim.lat_pulldown.v1`.
- Pattern animations (`families.js`, `fam-upper.js`, `fam-lower.js`, `fam-core.js`): movement families (presses, rows, curls, squats, lunges, hinges, bridges, planks, crunches, jumps, carries...) driven by options. An exercise only gets one when a rule says its movement really belongs to the family; everything else shows "No 3D animation yet". These are approximations pending coach review.
- `node tools/anim-sweep.mjs` checks every pattern animation (limb lengths, never over-reaching, never below the floor, never passing through benches, seats or steps) and `--write` regenerates the `MAPPED` list in `x3d-data.js`. It must report zero failures.
- Three.js r160 (MIT) is vendored in `public/app/vendor/three/` (core module and OrbitControls only). It is loaded only when someone opens a 3D guide.

## Id mapping (one id chain per exercise)
`exercise id` (STRIVON library, e.g. `pushup`) -> `animation id` (`anim.pushup.v1`, in `ANIMS[exId].id` and `PROFILES[exId].anim`) -> anatomical model (`createFigure()`, one model for all) -> muscle ids (`PROFILES[exId].primary/secondary/stabilizers`, expanded through `X3D.GROUPS`).
`tests/x3d.test.js` fails if any id is missing, duplicated, or points at a muscle with no mesh.

## Replacing the mannequin with a rigged model later
1. Use a rigged model whose muscles are separate named meshes, and map each mesh to the 28 muscle ids.
2. In Blender: apply scale, name each muscle object exactly like a `MUSCLE_IDS` entry with a side suffix (`biceps_brachii.L`, `biceps_brachii.R`), one material per muscle id, a skeleton with the bones used by the pose solver (pelvis, torso, head, upper/fore arm and hand, thigh, shin and foot, each side).
3. Decimate to a phone budget, bake normals, export glTF binary (.glb) with Draco/Meshopt compression, textures at most 1024 px.
4. Add a GLB loader in `viewer.js` (GLTFLoader is not vendored today because nothing uses it) and map bones to the segment names in `anims.js`. The poses are expressed as segment start/end points, so any skeleton can be driven from them.
5. Test on a real iPhone (frame rate and memory) before shipping. The automated browser tests here use software rendering and say nothing about phone GPU speed.

## Adding an exercise
1. Add a profile to `PROFILES` in `x3d-data.js` (all fields the tests check) and, if needed, new muscle ids in `MUSCLES` plus a mesh in `figure.js`.
2. Add `pose(p)` and a timeline to `anims.js`. Express the pose with contact points (hands, feet) and let `ik()` find elbows and knees. Do not hand-place elbows.
3. `npm test` checks bone lengths, planted contacts, joint ranges, floor contact and phase order. `node tests/e2e/x3d.e2e.mjs` opens every animation in a browser.
4. Have a qualified coach review the technique text and watch the animation. Only then change its status in `X3D.review()`. Nothing is marked "verified" by the code itself.

## Validation statuses
Per exercise: information, anatomical mapping, animation, technique, equipment. Today the five exercises are: written, animation built and machine-tested, **pending human expert review**. Every other exercise shows "no 3D animation" and an estimated muscle map derived from the library's muscle-group field.

## Source record
Content was written from general knowledge of standard anatomy and strength-training conventions. Reference works to review against: Gray's Anatomy for Students; Kendall's Muscles: Testing and Function; NSCA Essentials of Strength Training and Conditioning. These are the references a reviewer should check against. They were not consulted live while writing, and the text must not be presented as sourced from them until that review happens. No muscle activation percentages are used anywhere.
