/* Open Anatomy 3D (male) mesh groups -> STRIVON muscle ids.
   The model merges muscles into groups (for example "upper_arm_muscles" holds biceps, brachialis and triceps), so highlighting is
   accurate to the GROUP, not to each single muscle. The model has no mesh for the latissimus dorsi (its build pipeline has no group for it). */
export const GROUPS = {
  quadriceps: ['rectus_femoris', 'vastus_lateralis', 'vastus_medialis'],
  hamstrings: ['hamstrings'],
  gluteal: ['gluteus_maximus', 'gluteus_medius'],
  calf: ['gastrocnemius', 'soleus'],
  shin_muscles: ['tibialis_anterior'],
  adductors: ['adductors'],
  chest_muscles: ['pectoralis_major'],
  deltoid: ['anterior_deltoid', 'lateral_deltoid', 'posterior_deltoid'],
  upper_arm_muscles: ['biceps_brachii', 'brachialis', 'triceps_brachii'],
  forearm_muscles: ['brachioradialis', 'forearm_flexors', 'forearm_extensors'],
  abdominal_muscles: ['rectus_abdominis', 'external_oblique'],
  trapezius: ['trapezius'],
  shoulder_muscles: ['teres_major', 'rhomboids', 'serratus_anterior'],
  back_muscles: ['erector_spinae']
};
/* STRIVON muscle ids that have no mesh in the model */
export const NOT_IN_MODEL = ['latissimus_dorsi'];
/* mesh key without its _l / _r side suffix */
export const baseKey = (k) => k.replace(/_(l|r)$/, '');
export const forgeIds = (k) => GROUPS[baseKey(k)] || [];
const REV = {};
Object.keys(GROUPS).forEach((g) => GROUPS[g].forEach((id) => { REV[id] = g; }));
export const groupOf = (forgeId) => REV[forgeId] || null;
export const RANK = { primary: 0, secondary: 1, stabilizer: 2 };
/* exercise muscle map ({primary, secondary, stabilizers}) -> { groupName: role } using the strongest role of any muscle in the group */
export function rolesFor(mm) {
  const out = {};
  const put = (id, role) => { const g = groupOf(id); if (!g) return; if (out[g] === undefined || RANK[role] < RANK[out[g]]) out[g] = role; };
  (mm.primary || []).forEach((i) => put(i, 'primary')); (mm.secondary || []).forEach((i) => put(i, 'secondary')); (mm.stabilizers || []).forEach((i) => put(i, 'stabilizer'));
  return out;
}
export const missing = (mm) => [].concat(mm.primary || [], mm.secondary || [], mm.stabilizers || []).filter((i) => !groupOf(i));
