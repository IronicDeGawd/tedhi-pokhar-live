// How each person carries themselves: the way they walk, how they stand when nothing happens, what their hands do while they talk, and what they do while somebody else talks.
// Everyone has their own clock and their own dice, and nobody picks what a neighbour is already doing, so two people are never in step.
// Numbers are in the person's own space, scaled to their height: out = away from their middle on that hand's side, up = above the shoulders, on = forward.
import * as T from 'three';

const V = (x, y, z) => new T.Vector3(x, y, z), { clamp, smoothstep } = T.MathUtils, soft = k => k * k * (3 - 2 * k);
const pulse = (u, every, long) => { const c = (u % every) / long; return c < 1 ? Math.sin(Math.PI * c) : 0; }; // a bump that comes back
export const seeded = text => { let h = 0x811c9dc5; for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0; return () => { h = (h + 0x6d2b79f5) >>> 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };

const arm = (A, s) => (s > 0 ? [A.b.lA, A.b.lF, A.b.lH] : [A.b.rA, A.b.rF, A.b.rH]);
function hand(A, s, out, up, on, k, pole = [1, -0.8, -0.45]) { // s: 1 left, -1 right
  if (k < 0.002) return; const z = A.size, belly = up < -0.12 && on > 0 ? A.girth * Math.min(1, (-0.12 - up) / 0.2) : 0; A.reach(...arm(A, s), V(out * s * z, A.chest.y + up * z, A.chest.z + on * z + belly), V(pole[0] * s, pole[1], pole[2]), k);
}
function palm(A, s, turn, k) { // roll the hand round the forearm: 0 the palm faces inwards, 1 it faces up
  if (k < 0.002) return; const [, F, H] = arm(A, s), ax = H.getWorldPosition(new T.Vector3()).sub(F.getWorldPosition(new T.Vector3())).normalize(), a = -s * turn * 1.35 * k; for (const [bone, part] of [[F, 0.6], [H, 0.4]]) { const p = bone.parent.getWorldQuaternion(new T.Quaternion()), w = new T.Quaternion().setFromAxisAngle(ax, a * part); bone.quaternion.premultiply(p.clone().invert().multiply(w).multiply(p)); bone.updateWorldMatrix(false, true); }
}
export function fingers(A, s, out, up, on, k) { // bend the wrist until the fingers point this way. Unbent, they go straight on from the forearm
  if (k < 0.002) return; const [, F, H] = arm(A, s), now = H.getWorldPosition(new T.Vector3()).sub(F.getWorldPosition(new T.Vector3())).normalize(), want = V(out * s, up, on).normalize().applyQuaternion(A.rq), w = new T.Quaternion().setFromUnitVectors(now, want), full = 2 * Math.acos(Math.min(1, Math.abs(w.w))), p = H.parent.getWorldQuaternion(new T.Quaternion()); w.slerp(new T.Quaternion(), 1 - k * Math.min(1, 1.25 / Math.max(full, 1e-3)));
  H.quaternion.premultiply(p.clone().invert().multiply(w).multiply(p)); H.updateWorldMatrix(false, true);
}
const head = (A, nod, yaw, tilt, k) => A.turn(A.b.head, nod * k, yaw * k, tilt * k);

// Each: (A, u, k, m). u: seconds since it began, k: how far it is faded in, m: { s: which hand, r: a number from 0 to 1 that makes this time different }
const one = f => Object.assign(f, { arms: 1 }), both = f => Object.assign(f, { arms: 2 }), none = f => Object.assign(f, { arms: 0 });
export const MOVES = {
  // ---- while talking
  palm: one((A, u, k, { s, r }) => { const w = Math.sin(u * (2.1 + r)); hand(A, s, 0.17 + 0.03 * w, -0.23 + 0.035 * Math.sin(u * (2.9 + r)), 0.30 + 0.03 * w, k); palm(A, s, 0.9, k); }),
  offer: one((A, u, k, { s, r }) => { const go = 0.5 - 0.5 * Math.cos(u * (1.7 + 0.5 * r)); hand(A, s, 0.10 + 0.24 * go, -0.20 + 0.05 * go, 0.27 + 0.11 * go, k); palm(A, s, 0.8, k); A.turn(A.b.s1, 0, 0.10 * s * go * k, 0); }), // the hand travels from the chest towards the listener
  count: both((A, u, k, { s }) => { const n = u * 1.45, i = Math.floor(n) % 4, tap = Math.abs(Math.sin(n * Math.PI)); hand(A, -s, 0.06, -0.24, 0.29, k); palm(A, -s, 0.9, k); hand(A, s, -0.03 - 0.022 * i, -0.17 + 0.055 * tap, 0.33, k, [1, -0.35, -0.3]); head(A, 0.10 - 0.05 * tap, 0, 0, k); }), // one finger after another
  point: one((A, u, k, { s, r }) => { const jab = pulse(u, 0.75, 0.3); hand(A, s, 0.16 + 0.30 * r, -0.03 + 0.05 * r, 0.42 + 0.05 * jab, k, [1, -0.9, -0.1]); A.turn(A.b.s1, 0, (0.06 + 0.16 * r) * s * k, 0); head(A, 0, 0.22 * r * s, 0, k); }),
  chest: one((A, u, k, { s }) => { const tap = pulse(u, 1.1, 0.35); hand(A, s, 0.05, -0.16, 0.205 + 0.04 * tap + A.girth * 0.5, k, [1, -0.45, 0.1]); fingers(A, s, -1, 0.25, 0, k); A.turn(A.b.s2, 0.05 * k, 0, 0); head(A, 0.06, 0, 0.05 * s, k); }), // "me?"
  spread: both((A, u, k, { r }) => { const w = 0.5 - 0.5 * Math.cos(u * (1.9 + 0.8 * r)); for (const s of [1, -1]) { hand(A, s, 0.13 + 0.17 * w, -0.22 + 0.04 * w, 0.30 - 0.04 * w, k); palm(A, s, 0.75, k); } }),
  shrug: both((A, u, k) => { const w = smoothstep(u, 0.1, 0.5); for (const s of [1, -1]) { hand(A, s, 0.27, -0.20 + 0.05 * w, 0.20, k, [0.6, -1, -0.5]); palm(A, s, 1.1, k); } head(A, -0.04, 0, 0.14 * w, k); }),
  dismiss: one((A, u, k, { s }) => { const c = (u % 1.25) / 1.25, go = smoothstep(c, 0.05, 0.38) * (1 - smoothstep(c, 0.6, 1)); hand(A, s, -0.02 + 0.40 * go, -0.13 + 0.12 * go, 0.30 - 0.03 * go, k, [1, -0.7, -0.2]); head(A, -0.04, -0.28 * s * go, 0, k); }), // waving it away
  chop: both((A, u, k, { s }) => { const c = Math.abs(Math.sin(u * 3.3)) ** 0.6; hand(A, -s, 0.05, -0.27, 0.28, k); palm(A, -s, 0.95, k); hand(A, s, -0.01, -0.19 + 0.13 * c, 0.29, k, [1, -0.4, -0.3]); head(A, 0.07 * (1 - c), 0, 0, k); }), // the edge of one hand falls into the other
  finger: one((A, u, k, { s, r }) => { const w = Math.sin(u * (5.4 + r)); hand(A, s, 0.25, -0.09, 0.27, k, [0.8, -1, 0]); fingers(A, s, 0.45 * w, 1, 0.15, k); head(A, -0.03, 0, 0.03 * w, k); }), // a raised finger, wagging
  plead: both((A, u, k) => { for (const s of [1, -1]) { hand(A, s, 0.042, -0.20 + 0.02 * Math.sin(u * 4.2), 0.21 + A.girth * 0.4, k, [1, -0.8, -0.1]); fingers(A, s, -0.12, 1, 0.35, k); } A.turn(A.b.s2, 0.07 * k, 0, 0); head(A, 0.08, 0, 0, k); }), // folded hands: greeting, or asking a favour
  rub: both((A, u, k) => { for (const s of [1, -1]) { hand(A, s, 0.065, -0.29, 0.22 + 0.03 * s * Math.sin(u * 7.5), k, [1, -0.7, -0.3]); fingers(A, s, -0.35, 0.15, 1, k); } A.turn(A.b.s1, 0.05 * k, 0, 0); }), // a man who smells a sale
  open: both((A, u, k) => { const w = Math.sin(u * 2.4); for (const s of [1, -1]) { hand(A, s, 0.36 + 0.05 * w, -0.08 + 0.04 * w, 0.22, k, [0.7, -1, -0.4]); palm(A, s, 1, k); } A.turn(A.b.s1, -0.05 * k, 0, 0); }), // arms thrown wide
  hipTalk: both((A, u, k, { s, r }) => { hand(A, -s, 0.17, -0.42, 0.02, k, [1, 0.1, -0.7]); hand(A, s, 0.18, -0.20 + 0.05 * Math.sin(u * (2.6 + r)), 0.31, k); palm(A, s, 0.6, k); }), // one hand on the hip, the other explains
  // ---- while listening
  nod: none((A, u, k) => head(A, 0.13 * pulse(u, 0.55, 0.5), 0, 0, k)), doubt: none((A, u, k) => head(A, 0, 0.17 * Math.sin(u * 5.2), 0.02, k)), tilt: none((A, u, k, { s }) => head(A, 0.03, 0.05 * s, 0.13 * s, k)), away: none((A, u, k, { s, r }) => head(A, -0.03, (0.45 + 0.3 * r) * s, 0, k)),
  chin: both((A, u, k, { s }) => { hand(A, -s, -0.07, -0.26, 0.17, k, [1, -0.8, -0.1]); hand(A, s, -0.02, 0.035, 0.145, k, [0.5, -1, 0.1]); head(A, 0.05, 0, 0.05 * s, k); }), // thinking it over
  tap: none((A, u, k, { s }) => { A.turn(s > 0 ? A.b.lFt : A.b.rFt, -0.26 * Math.abs(Math.sin(u * 6.5)) * k, 0, 0); }), // a foot that cannot wait
  // ---- small living things
  scratch: one((A, u, k, { s }) => { hand(A, s, 0.10, 0.24, 0.02 + 0.014 * Math.sin(u * 19), k, [1, 0.25, 0.1]); head(A, 0.06, 0, -0.10 * s, k); }),
  nape: one((A, u, k, { s }) => { hand(A, s, 0.05, 0.08, -0.07 + 0.012 * Math.sin(u * 7), k, [1, 0.6, 0.3]); head(A, 0.10, 0.06 * s, 0, k); }),
  brow: one((A, u, k, { s }) => { hand(A, s, -0.05 + 0.15 * smoothstep(u, 0.35, 1.2), 0.21, 0.14, k, [1, -0.2, 0.2]); head(A, 0.04, 0, 0, k); }),
  hair: one((A, u, k, { s }) => { const go = smoothstep(u, 0.3, 1.1); hand(A, s, 0.055, 0.27 + 0.03 * Math.sin(go * 3), 0.12 - 0.17 * go, k, [1, 0.25, 0.25]); }),
  forearm: both((A, u, k, { s }) => { hand(A, -s, 0.06, -0.29, 0.24, k); hand(A, s, -0.10 + 0.03 * Math.sin(u * 11), -0.27, 0.19, k, [1, -0.6, -0.1]); head(A, 0.20, -0.12 * s, 0, k); }),
  watch: both((A, u, k, { s }) => { hand(A, 1, -0.01, -0.17, 0.27, k, [1, -0.6, -0.1]); hand(A, -1, 0.02, -0.18, 0.25, k * smoothstep(u, 0.4, 0.8)); head(A, 0.26, 0.10, 0, k); }), // he checks the time. It is the only clock in the village that is right
  tug: both((A, u, k) => { const t = pulse(u, 0.8, 0.5); for (const s of [1, -1]) { hand(A, s, 0.16, -0.40 - 0.03 * t, 0.13, k, [1, -0.3, -0.6]); fingers(A, s, -0.5, -1, 0, k); } }), // pulls the shirt straight
  collar: one((A, u, k, { s }) => { hand(A, s, 0.08 + 0.015 * Math.sin(u * 5), -0.10, 0.15 + A.girth * 0.3, k, [1, -0.6, 0.1]); fingers(A, s, -0.7, 0.8, -0.1, k); head(A, -0.06, 0.08 * Math.sin(u * 4), 0, k); }),
  dust: both((A, u, k) => { const w = Math.sin(u * 9); for (const s of [1, -1]) { hand(A, s, 0.065, -0.26 + 0.05 * w * s, 0.25, k); fingers(A, s, -0.3, 0, 1, k); } head(A, 0.12, 0, 0, k); }), // knocks the dust off the hands
  stretch: both((A, u, k) => { const w = smoothstep(u, 0.2, 1); for (const s of [1, -1]) hand(A, s, 0.10, -0.40, -0.105, k, [1, 0.1, -0.6]); A.turn(A.b.s1, -0.16 * w * k, 0, 0); head(A, -0.14 * w, 0, 0, k); }), // hands in the small of the back, leaning back
  round: none((A, u, k, { s }) => { const w = Math.sin(u * 1.25) * s; A.turn(A.b.s1, 0, 0.12 * w * k, 0); head(A, -0.04, 0.55 * w, 0, k); }), // has a look round
  sky: none((A, u, k, { s }) => head(A, -0.30, 0.18 * s, 0, k)), feet: none((A, u, k, { s }) => head(A, 0.30, 0.10 * s, 0, k)),
  towel: both((A, u, k) => { const w = Math.sin(u * 3.2); for (const s of [1, -1]) { hand(A, s, 0.13, -0.22 + 0.025 * w * s, 0.17 + A.girth * 0.8, k, [1, -0.8, -0.2]); fingers(A, s, -0.35, 1, -0.1, k); } }), // both ends of the gamchha round the neck
  shoulder: one((A, u, k) => { const go = smoothstep(u, 0.5, 0.95); hand(A, -1, -0.13, -0.10 + 0.13 * go, 0.13 - 0.05 * go + A.girth * 0.5, k, [1, -0.2, 0.5]); head(A, 0, 0.12, 0, k); }), // the gamchha goes back over the left shoulder
  pallu: one((A, u, k, { s }) => { const go = smoothstep(u, 0.4, 1.0); hand(A, s, 0.105, 0.17 + 0.03 * go, 0.02 + 0.06 * go, k, [1, -0.5, 0.2]); head(A, 0.07, 0, 0, k); }), // draws the pallu forward
};
// How the hands rest between moves. `walk`: also used while walking, `sit`: also while seated (otherwise the hands lie on the thighs)
export const RESTS = {
  hang: Object.assign(() => {}, { arms: 0, walk: true, sit: true }),
  behind: both((A, u, k) => { hand(A, 1, 0.01, -0.46, -0.125, k, [1, -0.1, -0.5]); hand(A, -1, 0.02, -0.43, -0.145, k, [1, -0.1, -0.5]); }), // hands behind the back
  clasp: both((A, u, k) => { const on = 0.16 + A.girth * 1.1; hand(A, 1, 0.10, -0.40, on, k, [1, -0.3, -0.6]); fingers(A, 1, -1, -0.5, 0.25, k); hand(A, -1, 0.08, -0.38, on + 0.025, k, [1, -0.3, -0.6]); fingers(A, -1, -1, -0.5, 0.2, k); }), // one hand in the other, in front
  hips: both((A, u, k) => { for (const s of [1, -1]) hand(A, s, 0.185 + A.girth * 0.35, -0.42, 0.025, k, [1, 0.1, -0.7]); }), hip: one((A, u, k, { s }) => hand(A, s, 0.19, -0.42, 0.015, k, [1, 0.1, -0.7])),
  fold: both((A, u, k, { s }) => { const on = A.girth * 0.35; hand(A, s, -0.05, -0.25, 0.165 + on, k, [1, -0.9, 0]); hand(A, -s, -0.05, -0.20, 0.205 + on, k, [1, -0.9, 0]); fingers(A, -s, -1, 0.1, -0.35, k); }),
  pleats: one((A, u, k) => { hand(A, 1, 0.11, -0.37, 0.185, k); fingers(A, 1, -1, -0.6, 0.2, k); }), // a hand at the folds of the sari
  strap: one((A, u, k) => { hand(A, -1, 0.10, -0.15, 0.15, k, [1, -0.9, 0]); fingers(A, -1, -0.3, 1, 0, k); }), // a city habit: holding the strap of a bag that is not there
};
RESTS.behind.walk = RESTS.pleats.walk = RESTS.fold.sit = true;

// walk: step = how long the steps are, arms = how far they swing, out = held away from the body, bend = at the elbow, roll = the hips, twist = the shoulders, bob = up and down, lean = forwards (minus: backwards), toe = feet turned out, uneven = the odd careful step
// stand: chest = leaning (minus: chest out), chin = head down, out = arms away from the body, shift = how far the weight goes over, every = seconds between shifts
// tempo: how fast the hands are. talk, listen, idle, rest: what this person does, and how often compared with the rest of the list
export const BODY = {
  nikhil: { girth: 0, tempo: 1, left: 0.25, walk: { step: 0.96, arms: 0.75, out: 0.02, bend: 0.10, roll: 0.8, twist: 0.8, bob: 1, lean: 0.01, toe: 0, uneven: 1 }, stand: { chest: 0.015, chin: 0.02, out: 0, shift: 0.030, every: [4, 9] }, // a city man who does not trust the ground
    talk: { palm: 3, spread: 2, chest: 2, offer: 2, shrug: 2, count: 1, plead: 1 }, listen: { nod: 5, tilt: 2, chin: 1, away: 1 }, idle: { round: 3, watch: 2, hair: 2, nape: 1, tug: 1, feet: 2, sky: 1 }, rest: { hang: 4, strap: 2, clasp: 1, hip: 1 }, pause: [6, 13] },
  pintu: { girth: 0, tempo: 1.25, left: 0.4, walk: { step: 0.94, arms: 1.15, out: 0.03, bend: 0.28, roll: 1, twist: 1.2, bob: 1.6, lean: 0.07, toe: 0, uneven: 0 }, stand: { chest: 0.05, chin: -0.03, out: 0.01, shift: 0.034, every: [2.5, 6] }, // eager: always half a step into the next thing
    talk: { offer: 3, point: 3, count: 3, spread: 3, chest: 2, finger: 1, plead: 2, palm: 1 }, listen: { nod: 7, tilt: 1, forearm: 1 }, idle: { round: 3, collar: 2, scratch: 2, dust: 1, tap: 2, hair: 1 }, rest: { clasp: 3, hang: 2, behind: 1, hip: 1 }, pause: [3.5, 8] },
  shivnath: { girth: 0.03, tempo: 0.72, left: 0.15, walk: { step: 0.92, arms: 0.55, out: 0.10, bend: 0.06, roll: 1.5, twist: 0.8, bob: 0.7, lean: -0.08, toe: 0.16, uneven: 0, hands: 'behind', often: 0.6 }, stand: { chest: -0.09, chin: -0.03, out: 0.06, shift: 0.022, every: [9, 18] }, // heavy and slow, chest out
    talk: { dismiss: 3, finger: 3, chest: 3, hipTalk: 2, chop: 2, palm: 1, open: 1 }, listen: { away: 4, doubt: 2, nod: 1 }, idle: { shoulder: 4, round: 2, sky: 1, stretch: 1, nape: 1 }, rest: { behind: 6, hips: 2, fold: 1 }, pause: [7, 15] },
  savitri: { girth: 0.01, tempo: 0.85, left: 0.3, walk: { step: 0.80, arms: 0.45, out: 0, bend: 0.08, roll: 0.9, twist: 0.5, bob: 0.6, lean: -0.02, toe: 0, uneven: 0, hands: 'pleats', often: 0.5 }, stand: { chest: -0.05, chin: 0.01, out: 0, shift: 0.018, every: [9, 17] }, // upright and quiet: when she lifts a hand, people stop talking
    talk: { palm: 3, chop: 2, finger: 2, chest: 1, hipTalk: 1, offer: 2 }, listen: { nod: 3, tilt: 2, away: 1 }, idle: { pallu: 5, round: 2, forearm: 1, dust: 1 }, rest: { clasp: 5, pleats: 2, hips: 1, fold: 1 }, pause: [6, 13] },
  girdhari: { girth: 0.07, tempo: 0.95, left: 0.5, walk: { step: 0.95, arms: 1.05, out: 0.17, bend: 0.05, roll: 2.0, twist: 1.2, bob: 0.9, lean: -0.03, toe: 0.20, uneven: 0 }, stand: { chest: -0.02, chin: 0, out: 0.10, shift: 0.044, every: [4, 9] }, // loose: everything about him swings
    talk: { open: 3, spread: 3, shrug: 3, offer: 2, chest: 2, plead: 1, dismiss: 1 }, listen: { nod: 4, tilt: 3, towel: 2, chin: 1 }, idle: { towel: 4, brow: 3, stretch: 2, scratch: 1, round: 2, dust: 2 }, rest: { hang: 3, hips: 3, clasp: 1 }, pause: [4, 10] },
  gupta: { girth: 0.035, tempo: 1.45, left: 0.35, walk: { step: 0.76, arms: 0.55, out: 0, bend: 0.75, roll: 0.7, twist: 0.7, bob: 0.8, lean: 0.09, toe: 0.05, uneven: 0 }, stand: { chest: 0.05, chin: 0.05, out: 0, shift: 0.020, every: [3, 7] }, // quick and fussy, small steps, hands never empty
    talk: { count: 5, rub: 3, finger: 2, chop: 2, plead: 2, palm: 1, shrug: 1 }, listen: { doubt: 3, chin: 3, nod: 2, watch: 1 }, idle: { rub: 3, collar: 3, tug: 2, watch: 1, forearm: 1, round: 2 }, rest: { clasp: 5, fold: 2, behind: 1 }, pause: [3, 7] },
  raju: { girth: 0, tempo: 1.3, left: 0.45, walk: { step: 1.08, arms: 1.35, out: 0.07, bend: 0.22, roll: 1.1, twist: 1.5, bob: 1.3, lean: 0.05, toe: 0.08, uneven: 0 }, stand: { chest: 0.03, chin: -0.02, out: 0.03, shift: 0.046, every: [1.8, 4.5] }, // restless, late, and ready to argue about it
    talk: { point: 4, open: 3, dismiss: 3, chop: 2, chest: 2, hipTalk: 2, spread: 1 }, listen: { tap: 5, away: 3, doubt: 2, nod: 2 }, idle: { tap: 4, nape: 2, brow: 2, scratch: 2, round: 3, stretch: 1, dust: 1 }, rest: { hip: 3, hips: 2, hang: 2, fold: 2 }, pause: [2, 5.5] },
  suman: { girth: 0, tempo: 1.05, left: 0.3, walk: { step: 1.0, arms: 1.0, out: 0.03, bend: 0.12, roll: 0.9, twist: 1, bob: 0.9, lean: 0.03, toe: 0, uneven: 0 }, stand: { chest: 0, chin: 0, out: 0.01, shift: 0.036, every: [4, 9] }, // works with her hands and talks the same way
    talk: { hipTalk: 4, count: 2, point: 2, shrug: 3, palm: 2, chop: 1 }, listen: { nod: 3, doubt: 2, tilt: 1 }, idle: { dust: 4, brow: 3, stretch: 2, round: 1 }, rest: { hips: 4, hang: 2, fold: 2 }, pause: [4, 9] },
  kiran: { girth: 0, tempo: 1.1, left: 0.4, walk: { step: 0.78, arms: 0.5, out: 0, bend: 0.1, roll: 0.9, twist: 0.6, bob: 0.7, lean: 0, toe: 0, uneven: 0, hands: 'pleats', often: 0.8 }, stand: { chest: -0.02, chin: 0.03, out: 0, shift: 0.026, every: [4, 9] },
    talk: { palm: 3, offer: 2, shrug: 2, chest: 1, finger: 1 }, listen: { tilt: 3, nod: 3, away: 2 }, idle: { pallu: 5, round: 3, forearm: 2 }, rest: { clasp: 4, pleats: 3 }, pause: [4, 9] },
  mla: { girth: 0.075, tempo: 0.8, left: 0.2, walk: { step: 0.86, arms: 0.7, out: 0.12, bend: 0.1, roll: 1.4, twist: 0.8, bob: 0.7, lean: -0.05, toe: 0.18, uneven: 0 }, stand: { chest: -0.07, chin: -0.03, out: 0.08, shift: 0.020, every: [8, 15] }, // belongs to the front row wherever he stands
    talk: { plead: 4, open: 3, chest: 3, offer: 2, finger: 1 }, listen: { nod: 6, away: 2, watch: 2 }, idle: { shoulder: 2, watch: 2, tug: 2, round: 2 }, rest: { clasp: 4, behind: 2 }, pause: [6, 12] },
  phool: { girth: 0, tempo: 1.0, left: 0.35, walk: { step: 0.98, arms: 0.9, out: 0.02, bend: 0.12, roll: 1.1, twist: 1, bob: 1, lean: 0.03, toe: 0.05, uneven: 0 }, stand: { chest: 0.02, chin: 0, out: 0.01, shift: 0.034, every: [4, 9] }, // Phoolchand, who sells vegetables and has a rhyme for each
    talk: { offer: 4, count: 3, chest: 2, open: 2, shrug: 1, palm: 2 }, listen: { nod: 4, tilt: 2, chin: 1 }, idle: { brow: 2, dust: 3, round: 3, stretch: 1, scratch: 1 }, rest: { hips: 2, hip: 2, hang: 3 }, pause: [4, 9] },
};
const PLAIN = { ...BODY.nikhil, walk: { step: 1, arms: 1, out: 0, bend: 0, roll: 1, twist: 1, bob: 1, lean: 0, toe: 0, uneven: 0 }, stand: { chest: 0, chin: 0, out: 0, shift: 0.02, every: [6, 12] } };
// A mood makes some hands more likely
const MOOD = { annoyed: { point: 3, dismiss: 3, chop: 3, finger: 3, open: 2, plead: 0.2, rub: 0.2, offer: 0.5, doubt: 3, nod: 0.3, away: 2, hips: 3, fold: 4, clasp: 0.4 }, warm: { chest: 2, offer: 2, plead: 1.6, spread: 1.5, nod: 2, point: 0.5, dismiss: 0.3, doubt: 0.2, fold: 0.4 }, worried: { shrug: 2, chest: 1.5, plead: 2, nape: 3, brow: 2, scratch: 2, forearm: 2, dismiss: 0.4 }, doubtful: { chin: 4, shrug: 2, doubt: 3, tilt: 2, nod: 0.5, fold: 2 }, surprised: { open: 3, spread: 2, chest: 2 } };
// What the words ask the hands to do
const WORDS = [['count', /दो सौ|निन्यानवे|हज़ार|गिनती|हिसाब|बारह|तीन |पाँच|बीस|रुपय|रुपए|पैस/], ['plead', /नमस्ते|राम राम|प्रणाम|माफ़|कृपा|भाइयो/], ['dismiss', /छोड़|हटो|जाइए|नहीं चाहिए|मत |बाद में/], ['chest', /मेरा|मेरी|मेरे|मुझे|मुझसे|मैंने|मैं /], ['shrug', /पता नहीं|कौन जाने|क्या करें|क्या करूँ|शायद|उम्मीद/], ['open', /!|पूरा|सारा|सब /], ['point', /वहाँ|उधर|सामने|वही|वो |उस /], ['finger', /नहीं|ना /], ['offer', /आइए|लीजिए|चलिए|बैठिए/]];
export const handsFor = text => WORDS.filter(([, w]) => w.test(text)).map(([n]) => n);

const everyone = new Set(), NEAR = 4.5; // metres: this close to each other, people do not do the same thing
export function createManner(id, root) {
  const me = BODY[id] || PLAIN, dice = seeded(id); let roll = dice, state = 'idle', wait = 1 + 3 * dice(), last = [], weight = dice() < 0.5 ? -1 : 1, lean = weight, shiftIn = 2 + 4 * dice(), restFor = 4 + 6 * dice(), hint = [], away = 0, awayIn = 3, glance = 0, careful = 0, look = 0; const between = ([a, b], d = roll) => a + (b - a) * d(); // roll: the dice for gestures, which a spoken line replaces with its own. dice: for everything else
  const moves = []; let rest = { name: 'hang', k: 1, u: 0, m: { s: -1, r: 0 } }, next = null;
  const taken = () => { const out = new Set(); for (const o of everyone) if (o !== manner && o.root.visible !== false && o.root.position.distanceToSquared(root.position) < NEAR * NEAR) { for (const n of o.doing) out.add(n); if (o.next) out.add(o.next); } return out; };
  function pick(list, A, avoid, ok = () => true, roll_ = roll) { // by weight, leaving out what a neighbour is doing and what this person has just done
    const t = taken(), mul = MOOD[manner.mood] || {}, all = Object.entries(list).filter(([n]) => ok(n)), free = all.filter(([n]) => !t.has(n) && !avoid.includes(n)), from = free.length ? free : all.filter(([n]) => !t.has(n)); if (!from.length) return null; let sum = 0; const w = from.map(([n, v]) => (sum += v * (mul[n] ?? 1))); const x = roll_() * sum; return from[w.findIndex(v => x <= v)]?.[0] ?? from[0][0];
  }
  const start = (name, long) => { moves.push({ name, u: 0, k: 0, long, m: { s: roll() < me.left ? 1 : -1, r: roll() } }); last = [name, ...last].slice(0, 2); };
  const manner = {
    root, me, mood: 'calm', get state() { return state; }, get doing() { return [...moves.filter(m => m.k > 0.05 || m.u < 0.3).map(m => m.name), ...(rest.name === 'hang' || rest.k < 0.05 ? [] : [rest.name])]; }, get next() { return next || (rest.name === 'hang' ? null : rest.name); }, /* what the hands will go back to */ get rest() { return rest.name; }, get lean() { return lean; }, get glance() { return glance; }, get careful() { return careful; },
    // A line begins: the first gesture suits the words, and the same line is always spoken with the same hands
    says(text) { roll = seeded(id + text); hint = handsFor(text); last = []; for (const m of moves) m.long = Math.min(m.long, m.u); wait = 0.05 + 0.2 * roll(); },
    // Exactly this move at this moment, for pictures and tests
    freeze(name, u = 0.8, s = -1, r = 0.5) { moves.length = 0; if (RESTS[name]) rest = { name, k: 1, u, m: { s, r } }; else { rest = { name: 'hang', k: 1, u: 0, m: { s, r } }; if (name) moves.push({ name, u, k: 1, long: 1e9, m: { s, r } }); } },
    think(A, dt) {
      const seated = A.seat !== null, was = state; state = A.act && A.on > 0.3 ? 'act' : A.gestureGoal > 0.05 ? 'talk' : A.speed > 0.3 ? 'walk' : A.hears ? 'listen' : 'idle';
      if (state !== was) { for (const m of moves) if (!(was === 'walk' && state === 'talk')) m.long = Math.min(m.long, m.u); wait = state === 'talk' ? 0.05 + 0.3 * roll() : state === 'listen' ? 0.4 + 1.4 * roll() : between(me.pause) * 0.7; if (state === 'walk') { next = me.walk.hands && dice() < me.walk.often ? me.walk.hands : 'hang'; restFor = 1e9; } else if (was === 'walk') restFor = 0.4 + dice(); if (was === 'talk') roll = dice; }
      const full = !!A.load; if (full) { for (const m of moves) if (MOVES[m.name].arms) m.long = Math.min(m.long, m.u); next = rest.name === 'hang' ? null : 'hang'; restFor = Math.max(restFor, 0.5); } // hands that hold something do nothing else
      const busy = moves.some(m => m.u < m.long); if (!busy && state !== 'act' && state !== 'walk' && (wait -= dt) <= 0) {
        const list = me[state], name = state === 'talk' && hint.length && !full ? hint.find(n => !taken().has(n) && !last.includes(n)) : null; hint = []; const move = name || pick(list, A, last, n => (!seated || !['tug', 'stretch', 'hipTalk'].includes(n)) && !(full && MOVES[n].arms)); // hands stay above the lap while seated
        if (move) start(move, (state === 'talk' ? 1.3 + 1.7 * roll() : ['nod', 'doubt'].includes(move) ? 1.1 + 0.8 * roll() : 1.7 + 1.6 * roll()) / me.tempo); wait = state === 'talk' ? (0.15 + 0.75 * roll()) / me.tempo : state === 'listen' ? 0.8 + 2.4 * roll() : between(me.pause);
      }
      if (state !== 'walk' && !next && rest.name !== 'hang' && (look -= dt) <= 0) { look = 0.4; if (taken().has(rest.name)) restFor = 0; } // somebody who stands the same way has come near
      if ((restFor -= dt) <= 0) { restFor = 7 + 11 * dice(); next = pick(me.rest, A, [rest.name], n => !seated || RESTS[n].sit, dice) || 'hang'; }
      if (seated && !RESTS[next || rest.name].sit) next = 'hang'; if (state === 'walk' && !RESTS[next || rest.name].walk) next = 'hang';
      let hands = 0; for (const m of moves) if (m.u < m.long) hands = Math.max(hands, MOVES[m.name].arms); const calls = state === 'act' || (hands && RESTS[rest.name].arms); // the hands let go of what they were doing first, so they never pass through the body
      const goal = calls || (next && next !== rest.name) ? 0 : 1; rest.k += Math.sign(goal - rest.k) * Math.min(Math.abs(goal - rest.k), dt * 3.2); if (next && (rest.k <= 0 || rest.name === 'hang')) { rest = { name: next, k: 0, u: 0, m: { s: dice() < 0.5 ? 1 : -1, r: dice() } }; next = null; } else if (next === rest.name) next = null; rest.u += dt;
      for (const m of moves) { m.u += (MOVES[m.name].arms && RESTS[rest.name].arms && rest.k > 0.35 && m.k === 0 ? 0 : dt); const on = m.u < m.long && state !== 'act' && m.u > 0; m.k = clamp(m.k + (on ? dt * 2.9 * Math.sqrt(me.tempo) : -dt * 2.6), 0, 1); }
      for (let i = moves.length - 1; i >= 0; i--) if (moves[i].k === 0 && moves[i].u >= moves[i].long) moves.splice(i, 1);
      if ((shiftIn -= dt) <= 0) { shiftIn = between(me.stand.every, dice); weight *= -1; } lean += (weight - lean) * Math.min(1, dt * 1.9);
      if (state !== 'idle' && state !== 'listen') away = 0; else if ((awayIn -= dt) <= 0) { away = away ? 0 : (dice() - 0.5) * 0.7; awayIn = away ? 0.8 + 1.4 * dice() : 3 + 5 * dice(); } glance += (away - glance) * Math.min(1, dt * 5);
      if (me.walk.uneven) { const want = state === 'walk' && Math.sin(A.phase * 0.23) > 0.72 ? 1 : 0; careful += (want - careful) * Math.min(1, dt * 3); } // now and then he looks where he puts his feet
    },
    arms(A) { // after the body has its pose. Seated hands and held things have been placed already
      if (A.held && A.hold > 0.05) return; if (rest.k > 0.002) RESTS[rest.name](A, rest.u, soft(rest.k) * (A.act ? 1 - A.on : 1), rest.m); for (const m of moves) MOVES[m.name](A, m.u * me.tempo, soft(m.k) * (A.act ? 1 - A.on : 1), m.m);
    },
  };
  everyone.add(manner); return manner;
}
