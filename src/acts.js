// What people do with their bodies beyond walking, sitting and talking. Set `actor.act` to one of these; `actor.on` (0 to 1) fades it in and out.
// Person space: x = their left, y = up, z = forward, metres from the feet.
import * as T from 'three';
import { CYCLE } from './props.js';

const V = (x, y, z) => new T.Vector3(x, y, z), out = s => V(0.7 * s, -0.6, -0.5), sides = A => [[A.b.lA, A.b.lF, A.b.lH, 1], [A.b.rA, A.b.rF, A.b.rH, -1]], legs = A => [[A.b.lU, A.b.lL, A.b.lFt, 1], [A.b.rU, A.b.rL, A.b.rFt, -1]];
const drop = (A, y, z = 0) => A.b.hips.position.addScaledVector(A.hipUp, y - A.hipH).addScaledVector(A.hipFwd, z); // hips at this height, moved forward by z
const bend = (A, k) => { A.turn(A.b.hips, 0.35 * k, 0, 0); A.turn(A.b.s1, 0.35 * k, 0, 0); A.turn(A.b.s2, 0.30 * k, 0, 0); };
const plant = (A, k, wide = 0.13) => { for (const [U, L, F, s] of legs(A)) { A.reach(U, L, F, V(wide * s, A.ankle, -0.02 + 0.10 * s), V(0.12 * s, 0, 1), k); A.flat(F, k); } }; // both feet stay on the ground while the hips move
const fold = (A, k, shiver) => { A.reach(A.b.lA, A.b.lF, A.b.lH, V(0.03 + shiver, 1.12, 0.21), V(1, -0.9, -0.3), k); A.reach(A.b.rA, A.b.rF, A.b.rH, V(-0.03 + shiver, 1.17, 0.25), V(-1, -0.9, -0.3), k); };

const squat = (A, k) => { drop(A, A.hipH + (0.33 - A.hipH) * k, -0.10 * k); A.turn(A.b.hips, 0.30 * k, 0, 0); A.turn(A.b.s1, 0.22 * k, 0, 0); for (const [U, L, F, s] of legs(A)) { A.reach(U, L, F, V(0.17 * s, A.ankle + 0.02, 0.02 + 0.05 * s), V(0.45 * s, 0.35, 1), k); A.flat(F, k); } }; // down on the heels
const right = (A, to, k, pole = out(-1)) => A.reach(A.b.rA, A.b.rF, A.b.rH, to, pole, k), left = (A, to, k, pole = out(1)) => A.reach(A.b.lA, A.b.lF, A.b.lH, to, pole, k);
export const broomTip = t => V(0.10 + 0.40 * Math.sin(t * 2.6), 0.03 + 0.05 * Math.max(0, Math.cos(t * 2.6 + 0.4)) ** 2, 0.92 - 0.10 * Math.cos(t * 5.2)); // where the end of the broom is, in the sweeper's own space

const over = (c, a, b) => T.MathUtils.smoothstep(c, a, a + 0.06) * (1 - T.MathUtils.smoothstep(c, b, b + 0.06)); // 1 from a to b of a cycle
export const fillAt = (t, seed = 0) => { const c = (t * 0.125 + seed * 0.37) % 1; return { round: over(c, 0.04, 0.16), tip: over(c, 0.32, 0.46), stamp: over(c, 0.58, 0.92), full: c > 0.13 && c < 0.38 }; }; // eight seconds: fetching earth from the side, tipping it out, treading it down
export const payAt = (t, seed = 0) => ({ give: over((t * 0.16 + seed * 0.29) % 1, 0.55, 0.88) }); // counting, then holding it out
export const tearAt = t => T.MathUtils.smoothstep((t * 0.24) % 1, 0.30, 0.44) * (1 - T.MathUtils.smoothstep((t * 0.24) % 1, 0.86, 1)); // how far the two halves of a letter are apart

const BEAT = Math.PI / 0.7; // the drum strikes every 0.7 seconds: see band() in sounds.js

export const ACTS = {
  // Scrubbing Mallika's flank. `force`: 0 gentle, 1 furious
  scrub(A, t, k, force = 0) {
    const w = t * (2.6 + 4.2 * force), r = 0.13 + 0.06 * force; drop(A, A.hipH - 0.07 * k, 0.05 * k); bend(A, 0.42 * k); plant(A, k);
    A.reach(A.b.rA, A.b.rF, A.b.rH, V(-0.16 + r * 1.3 * Math.cos(w), 1.02 + r * Math.sin(w), 0.60), out(-1), k); A.reach(A.b.lA, A.b.lF, A.b.lH, V(0.24, 1.12, 0.56), out(1), k); A.turn(A.b.s1, 0, 0.10 * Math.cos(w) * k, 0);
  },
  // Working the handpump: both hands stay on the end of the handle (`at`, in person space) and the body goes down with it
  pump(A, t, k, at) {
    const low = T.MathUtils.clamp(1.25 - at.y, 0, 0.6); drop(A, A.hipH - (0.03 + 0.10 * low) * k, 0.04 * k); bend(A, (0.18 + 0.75 * low) * k); plant(A, k, 0.15); for (const [a, f, h, s] of sides(A)) A.reach(a, f, h, V(at.x + 0.055 * s, at.y + 0.04, at.z - 0.03), out(s), k); A.turn(A.b.head, -0.10 * low * k, 0, 0);
  },
  // Cooling tea: poured in a long stream from a jug held high into a glass held low, then brought together again
  brew(A, t, k) {
    const h = 0.5 - 0.5 * Math.cos(t * 1.5), high = h * h * (3 - 2 * h); A.reach(A.b.rA, A.b.rF, A.b.rH, V(-0.05, 1.12 + 0.40 * high, 0.34), out(-1), k); A.reach(A.b.lA, A.b.lF, A.b.lH, V(0.04, 1.02 - 0.10 * high, 0.34), out(1), k); A.turn(A.b.head, (0.16 - 0.10 * high) * k, 0, 0);
  },
  // Counting chairs: a finger goes along the row, one chair at a time, with the ledger in the other hand
  count(A, t, k) {
    const n = t * 1.6, i = Math.floor(n) % 7, f = Math.min(1, (n % 1) * 3), x = 0.16 - 0.10 * (i + f * (i < 6 ? 1 : -6)) + 0.12, dip = 0.05 * Math.abs(Math.sin(n * Math.PI)); A.reach(A.b.rA, A.b.rF, A.b.rH, V(x - 0.14, 1.24 - dip, 0.46), out(-1), k); A.reach(A.b.lA, A.b.lF, A.b.lH, V(0.17, 1.05, 0.27), out(1), k); A.turn(A.b.head, 0.06 * k, x * 0.8 * k, 0);
  },
  // Waving to a crowd, the way one does before elections: one hand high and slow, turning to every side
  wave(A, t, k) { const w = Math.sin(t * 3.4), side = Math.sin(t * 0.7); A.turn(A.b.s1, 0, 0.16 * side * k, 0); A.reach(A.b.rA, A.b.rF, A.b.rH, V(-0.42 + 0.07 * w, A.top + 0.06, 0.16), V(-1, -0.7, 0), k); A.turn(A.b.rH, 0, 0, 0.22 * w * k); A.turn(A.b.head, -0.05 * k, 0.30 * side * k, 0); },
  // Praying: palms together in front of the chest, head bowed
  pray(A, t, k) { for (const [a, f, h, s] of sides(A)) A.reach(a, f, h, V(0.022 * s, A.top * 0.77, 0.20), V(0.8 * s, -1, 0), k); A.turn(A.b.s2, 0.08 * k, 0, 0); A.turn(A.b.head, (0.20 + 0.03 * Math.sin(t * 0.8)) * k, 0, 0); },
  // Crouched on the heels, both hands at a wheel on the ground
  mend(A, t, k) {
    squat(A, k);
    const w = t * 1.7; A.reach(A.b.rA, A.b.rF, A.b.rH, V(-0.10, 0.52 + 0.05 * Math.sin(w), 0.42 + 0.03 * Math.cos(w)), out(-1), k); A.reach(A.b.lA, A.b.lF, A.b.lH, V(0.10, 0.44 + 0.05 * Math.cos(w * 0.7), 0.42), out(1), k);
  },
  // A book open in the left hand, and the right hand writing in it or tapping a line
  page(A, t, k) {
    const w = t * 5; A.reach(A.b.lA, A.b.lF, A.b.lH, V(0.13, 1.08, 0.28), out(1), k); A.reach(A.b.rA, A.b.rF, A.b.rH, V(0.02 + 0.05 * Math.sin(t * 0.9), 1.19 + 0.012 * Math.sin(w), 0.34 + 0.012 * Math.cos(w * 1.3)), out(-1), k); A.turn(A.b.head, 0.24 * k, -0.06 * k, 0);
  },
  // Reading a letter aloud: the sheet in both hands, eyes on it, and every few seconds a look round at the listeners
  read(A, t, k) {
    const up = T.MathUtils.smoothstep(Math.sin(t * 0.8), 0.55, 0.9), y = A.top - 0.55 + 0.006 * Math.sin(t * 1.7); A.reach(A.b.lA, A.b.lF, A.b.lH, V(0.10, y, 0.30), out(1), k); A.reach(A.b.rA, A.b.rF, A.b.rH, V(-0.10, y, 0.30), out(-1), k); A.turn(A.b.head, (0.26 - 0.30 * up) * k, 0.4 * up * Math.sin(t * 0.37) * k, 0);
  },
  // Gossip: leaning in with a hand beside the mouth, then drawing back to look who is near
  whisper(A, t, k, seed = 0) {
    const mine = T.MathUtils.smoothstep(Math.sin(t * 0.9 + seed * 2.3), -0.2, 0.3) * k; A.turn(A.b.s1, 0.20 * mine, 0, 0); A.reach(A.b.rA, A.b.rF, A.b.rH, V(-0.13, A.top - 0.17, 0.17), V(-1, -0.6, 0.1), mine); A.turn(A.b.head, 0.06 * mine, 0.5 * Math.sin(t * 0.7 + seed) * (k - mine), 0);
  },
  // Dancing the way uncles do at weddings: knees bouncing and both arms pumping, and every now and then the snake dance with a hood made of two hands
  dance(A, t, k, seed = 0) {
    const w = t * BEAT + seed, snake = T.MathUtils.smoothstep(Math.sin(t * 0.42 + seed * 1.7), 0.35, 0.6), bob = Math.abs(Math.sin(w)), sway = Math.sin(w * 0.5); drop(A, A.hipH - (0.05 + 0.055 * bob + 0.06 * snake) * k, 0); A.turn(A.b.hips, 0.06 * k, 0.16 * sway * k, 0.09 * sway * k); A.turn(A.b.s1, (0.05 + 0.10 * snake) * k, -0.24 * sway * k, -0.10 * sway * k);
    legs(A).forEach(([U, L, F, s]) => { const up = Math.max(0, Math.sin(w * 0.5) * s) ** 2 * 0.09 * (1 - snake); A.reach(U, L, F, V(0.15 * s, A.ankle + up, 0.03 + up * 0.6), V(0.3 * s, 0, 1), k); A.flat(F, k); });
    for (const [a, f, h, s] of sides(A)) { const pump = Math.sin(w * 1 + (s > 0 ? 0 : Math.PI)); A.reach(a, f, h, V((0.33 + 0.03 * pump) * s, A.top + 0.05 + 0.11 * pump, 0.10), V(s, -0.5, -0.1), k * (1 - snake)); A.reach(a, f, h, V(0.035 * s + 0.16 * Math.sin(w * 0.5), A.top + 0.10 + 0.05 * Math.sin(w), 0.24), V(s, -0.6, 0.1), k * snake); }
    A.turn(A.b.head, -0.08 * k + 0.05 * bob * k, 0.12 * sway * k, 0.14 * Math.sin(w * 0.5 + 0.6) * k);
  },
  // Clapping along
  clap(A, t, k, seed = 0) { const open = 0.5 + 0.5 * Math.cos(t * BEAT * 2 + seed * 0.3), side = Math.sin(t * BEAT * 0.5 + seed); A.turn(A.b.hips, 0, 0, 0.04 * side * k); A.turn(A.b.s1, 0, 0.08 * side * k, 0); for (const [a, f, h, s] of sides(A)) A.reach(a, f, h, V((0.03 + 0.10 * open) * s, A.top * 0.76, 0.27), V(0.9 * s, -0.8, -0.1), k); A.turn(A.b.head, 0, 0, 0.06 * side * k); },
  // Pushing a car out of the mud: arms straight, back low, one foot far behind
  push(A, t, k, seed = 0) {
    const heave = Math.max(0, Math.sin(t * 1.9)) ** 3; drop(A, A.hipH - (0.17 + 0.03 * heave) * k, (0.02 + 0.05 * heave) * k); A.turn(A.b.hips, 0.62 * k, 0, 0); A.turn(A.b.s1, 0.14 * k, 0, 0); A.turn(A.b.head, (-0.30 + 0.35 * heave) * k, 0.06 * Math.sin(t * 7) * heave * k, 0);
    for (const [U, L, F, s] of legs(A)) { const back = s * (seed % 2 ? 1 : -1) > 0; A.reach(U, L, F, V(0.13 * s, A.ankle + (back ? 0.05 : 0), back ? -0.46 : -0.02), V(0.1 * s, 0, 1), k); if (back) A.turn(F, 0.5 * k, 0, 0); else A.flat(F, k); } for (const [a, f, h, s] of sides(A)) A.reach(a, f, h, V(0.21 * s, 0.92, 0.50), V(s, -0.5, -0.3), k);
  },
  // Eating at a table: the same as sharing a plate, only higher
  dine(A, t, k, seed = 0) { ACTS.feast(A, t, k, seed, 0.86); },
  // Sharing a plate: a hand goes down to it, then to the mouth, and now and then a laugh shakes the shoulders. low: how high the plate is
  feast(A, t, k, seed = 0, low = 0.62) {
    const c = (t * 0.21 + seed * 0.37) % 1, up = (a, b) => T.MathUtils.smoothstep(c, a, b), down = up(0, 0.10) * (1 - up(0.16, 0.28)), eat = up(0.16, 0.28) * (1 - up(0.40, 0.50)), laugh = up(0.52, 0.60) * (1 - up(0.88, 0.98)) * k, shake = Math.sin(t * 17) * laugh;
    const stoop = low > 0.7 ? 0.35 : 1; A.turn(A.b.hips, 0.42 * stoop * down * k, 0, 0); A.turn(A.b.s1, 0.30 * stoop * down * k - 0.13 * laugh + 0.02 * shake, 0, 0); if (down > 0.01) plant(A, down * k); A.reach(A.b.rA, A.b.rF, A.b.rH, V(-0.03, low, 0.52), out(-1), down * k); A.reach(A.b.rA, A.b.rF, A.b.rH, V(-0.04, A.top - 0.24, 0.17), out(-1), eat * k);
    A.reach(A.b.lA, A.b.lF, A.b.lH, V(0.05, A.hipH + 0.17 + 0.008 * shake, 0.20), out(1), laugh); A.turn(A.b.head, -0.22 * laugh + 0.03 * shake, 0, 0.05 * shake);
  },
  // Arms wrapped round the body: frightened (shivering) or on strike (still, chin up)
  huddle(A, t, k) { fold(A, k, 0.006 * Math.sin(t * 31)); A.turn(A.b.s1, 0.12 * k, 0, 0); A.turn(A.b.head, 0.05 * k, 0.35 * Math.sin(t * 0.6) * k, 0); },
  sulk(A, t, k) { fold(A, k, 0); A.turn(A.b.head, -0.12 * k, 0.25 * k, 0); },
  // Walking with a full pot on the head, one hand holding it
  carry(A, t, k) { A.reach(A.b.rA, A.b.rF, A.b.rH, V(-0.17, A.top + 0.12, 0.03), V(-1, 0.1, 0.25), k); A.turn(A.b.s1, -0.03 * k, 0, 0); },
  // On the cycle: seat, pedals and grips are measured in src/props.js. `lift`: how high the cycle stands above the feet
  ride(A, t, k, { foot, wobble = 0 }) {
    drop(A, A.hipH + (CYCLE.saddle + 0.075 - A.hipH) * k, CYCLE.seat * k); A.turn(A.b.hips, 0.20 * k, 0, 0); A.turn(A.b.s1, 0.12 * k, 0, 0); A.turn(A.b.s2, 0.10 * k, 0, 0); A.turn(A.b.neck, -0.18 * k, 0, 0); A.turn(A.b.head, -0.12 * k, 0, 0);
    legs(A).forEach(([U, L, F, s], i) => { A.reach(U, L, F, V(s * 0.115, foot[i].y + A.ankle, foot[i].z - 0.05), V(0.16 * s, 0.35, 1), k); A.flat(F, k); });
    for (const [a, f, h, s] of sides(A)) A.reach(a, f, h, V(CYCLE.grip[0] * s, CYCLE.grip[1] + 0.045, CYCLE.grip[2] + 0.01 + wobble * s), out(s), k);
  },
  // Thrown through the air: arms and legs anywhere
  fly(A, t, k) { A.turn(A.b.s1, -0.25 * k, 0, 0.2 * k); for (const [a, f, , s] of sides(A)) { A.turn(a, -2.1 * k, 0, (0.75 + 0.2 * Math.sin(t * 13 + s)) * s * k); A.turn(f, -0.4 * k, 0, 0); } for (const [U, L, , s] of legs(A)) { A.turn(U, (-0.75 + 0.3 * s) * k, 0, 0.15 * s * k); A.turn(L, (0.9 - 0.35 * s) * k, 0, 0); } },
  // Sitting in the dust after a fall, one hand on the sore head
  dazed(A, t, k) {
    drop(A, A.hipH + (0.13 - A.hipH) * k); A.turn(A.b.hips, -0.22 * k, 0, 0); A.turn(A.b.s1, 0.24 * k, 0, 0.05 * Math.sin(t * 1.1) * k); A.turn(A.b.s2, 0.16 * k, 0, 0); A.turn(A.b.neck, 0.12 * k, 0, 0.10 * Math.sin(t * 1.4) * k);
    for (const [U, L, F, s] of legs(A)) { A.reach(U, L, F, V(0.20 * s, 0.09, 0.70 - 0.08 * s), V(0.35 * s, 1, 0.2), k); A.turn(F, -0.35 * k, 0, 0); }
    A.reach(A.b.lA, A.b.lF, A.b.lH, V(0.36, 0.07, -0.16), V(0.6, 0.2, -1), k); A.reach(A.b.rA, A.b.rF, A.b.rH, V(-0.13, A.top - A.hipH + 0.16, 0.10 + 0.02 * Math.sin(t * 5)), V(-1, -0.2, 0.3), k);
  },
  // "My glasses!" Both hands to the head
  horror(A, t, k) { const h = A.top - 0.13; A.turn(A.b.s1, -0.06 * k + 0.02 * Math.sin(t * 3) * k, 0, 0); for (const [a, f, hd, s] of sides(A)) A.reach(a, f, hd, V(0.145 * s, h, 0.03), V(s, 0.15, 0.35), k); A.turn(A.b.head, 0.10 * k, 0.12 * Math.sin(t * 2.2) * k, 0); },
  // Arguing: leaning in, a finger in the air and a fist on the hip, then both hands thrown wide
  argue(A, t, k, side = 1) {
    t *= 0.5 + 0.5 * (A.manner?.me.tempo ?? 1); const beat = t * 1.05 + side, open = T.MathUtils.smoothstep(Math.sin(beat), 0.15, 0.55), jab = Math.sin(t * 9) * (1 - open), lean = 0.10 + 0.05 * Math.sin(t * 4.5); A.turn(A.b.hips, lean * 0.6 * k, 0.10 * Math.sin(t * 1.7) * k, 0); A.turn(A.b.s1, lean * k, 0, 0); plant(A, k, 0.15);
    A.reach(A.b.rA, A.b.rF, A.b.rH, V(-0.14 - 0.38 * open, 1.36 + 0.05 * jab - 0.12 * open, 0.34 + 0.10 * jab - 0.12 * open), out(-1), k); A.reach(A.b.lA, A.b.lF, A.b.lH, V(0.21 + 0.31 * open, 1.0 + 0.24 * open, 0.03 + 0.19 * open), V(1, -0.1, -0.6), k); A.turn(A.b.head, 0.08 * jab * k, 0.10 * Math.sin(t * 3.4) * k, 0);
  },
  // Running after her with a hand in the air
  shout(A, t, k) { A.turn(A.b.rA, -2.3 * k, 0, -0.25 * k); A.turn(A.b.rF, (-0.5 + 0.35 * Math.sin(t * 8)) * k, 0, 0); },

  // ---- using things: see interact.js
  // One or both wrists go exactly where they are needed: giving, taking, ringing, stroking, throwing. r, l: [x, y, z] of a wrist, or nothing. bend: how far the back leans, low: how far down on the heels, nod and side: the head
  use(A, t, k, { r, l, bend: b = 0, low = 0, nod = 0, side = 0 } = {}) {
    if (low > 0.01) squat(A, k * low); if (b > 0.01) { drop(A, A.hipH - 0.05 * b, 0.05 * b); bend(A, b * k); plant(A, k); } if (r) right(A, V(...r), k); if (l) left(A, V(...l), k); A.turn(A.b.head, nod * k, side * k, 0);
  },
  // Tidying the baskets on the cart: one vegetable after another is picked up, turned round and put back on top
  sell(A, t, k, seed = 0) {
    const c = (t * 0.33 + seed) % 1, n = Math.floor(t * 0.33 + seed) % 3, x = [0.10, -0.22, 0.28][n], up = T.MathUtils.smoothstep(c, 0.12, 0.35) * (1 - T.MathUtils.smoothstep(c, 0.65, 0.88)), go = T.MathUtils.smoothstep(c, 0, 0.12) * (1 - T.MathUtils.smoothstep(c, 0.9, 1)); drop(A, A.hipH - 0.03 * k, 0.03 * k); bend(A, 0.30 * (1 - 0.6 * up) * k); plant(A, k);
    right(A, V(-0.12 + (x + 0.05) * (1 - up), 1.06 + 0.14 * up, 0.48 - 0.14 * up), k * (0.35 + 0.65 * go)); left(A, V(0.10 + 0.08 * (1 - up), 1.04 + 0.13 * up, 0.40 - 0.08 * up), k); A.turn(A.b.rH, 0, 0.5 * Math.sin(t * 5) * up * k, 0); A.turn(A.b.head, 0.20 * k, (x * 0.7) * (1 - up) * k, 0);
  },
  // Weighing: the balance hangs from the right hand, held up high, and the left hand lays the vegetables in its pan. w.u: 0 to 1 when a purchase leads the hand, otherwise it goes round by itself
  weigh(A, t, k, w) {
    const u = w?.u ?? (t * 0.22) % 1, down = T.MathUtils.smoothstep(u, 0.02, 0.16) * (1 - T.MathUtils.smoothstep(u, 0.24, 0.42)), put = T.MathUtils.smoothstep(u, 0.24, 0.42) * (1 - T.MathUtils.smoothstep(u, 0.56, 0.68)); drop(A, A.hipH - 0.03 * down * k, 0); bend(A, 0.32 * down * k); plant(A, k);
    right(A, V(-0.16, A.top - 0.30 + 0.008 * Math.sin(t * 2.1), 0.36), k, V(-1, -0.8, -0.1)); left(A, V(0.16, 0.98, 0.20), k); left(A, V(0.12, 1.04, 0.52), k * down); left(A, V(0.12, A.top - 0.66, 0.36), k * put); A.turn(A.b.head, (0.20 * down + 0.04) * k, 0.10 * k, 0);
  },
  // Choosing vegetables: one is lifted, looked at from every side, and usually put back
  choose(A, t, k) {
    const c = (t * 0.24) % 1, up = T.MathUtils.smoothstep(c, 0.18, 0.36) * (1 - T.MathUtils.smoothstep(c, 0.72, 0.9)); bend(A, 0.34 * (1 - up) * k); plant(A, k); right(A, V(-0.10, 1.03 + 0.20 * up, 0.46 - 0.17 * up), k); left(A, V(0.12, 0.98 + 0.12 * up, 0.24), k * up); A.turn(A.b.rH, 0, 0.7 * Math.sin(t * 4) * up * k, 0); A.turn(A.b.head, 0.18 * k, 0, 0.10 * up * Math.sin(t * 1.3) * k);
  },
  // On the heels in front of the stove, stirring the pan. still: the ladle rests
  cook(A, t, k, w) {
    const a = t * 2.4, s = w?.still ? 0.2 : 1; squat(A, k); right(A, V(-0.05 + 0.05 * s * Math.cos(a), 0.62 + 0.006 * Math.sin(a * 2), 0.42 + 0.045 * s * Math.sin(a)), k); left(A, V(0.23, 0.50, 0.30), k); A.turn(A.b.head, 0.14 * k, 0.10 * Math.sin(t * 0.5) * k, 0);
  },
  // ---- movements of the story
  // Wading: bent over with both hands under the water, feeling the bottom in circles, small dragging steps, and now and then something comes up to be looked at
  wade(A, t, k, seed = 0) {
    const c = (t * 0.11 + seed * 0.31) % 1, up = T.MathUtils.smoothstep(c, 0.68, 0.76) * (1 - T.MathUtils.smoothstep(c, 0.90, 0.98)), w = t * 1.5 + seed * 2, step = Math.sin(t * 0.8 + seed), shake = up * Math.sin(t * 13) * 0.015; drop(A, A.hipH - (0.25 - 0.17 * up) * k, -0.07 * k); bend(A, (1.26 - 0.88 * up) * k); A.turn(A.b.s1, 0, 0.16 * Math.sin(w * 0.5) * (1 - up) * k, 0);
    for (const [U, L, F, s] of legs(A)) { A.reach(U, L, F, V(0.19 * s, A.ankle + 0.05 * Math.max(0, step * s) * (1 - up), 0.05 * s + 0.07 * step * s), V(0.2 * s, 0, 1), k); A.flat(F, k); }
    left(A, V(0.20 + 0.11 * Math.cos(w), 0.36 + 0.03 * Math.sin(w * 1.7), 0.50 + 0.10 * Math.sin(w)), k); right(A, V(-0.20 - 0.11 * Math.cos(w * 0.9 + 1), 0.36, 0.50 + 0.10 * Math.sin(w * 0.9 + 1)).lerp(V(-0.10, 1.02 + shake, 0.44), up), k); A.turn(A.b.head, (0.05 + 0.22 * up) * k, -0.10 * up * k, 0);
  },
  // Filling a hole: a basin of earth is carried round from the side, tipped out in front, and trodden down with one foot. See fillAt() for where the basin is
  fill(A, t, k, seed = 0) {
    const { round, tip, stamp } = fillAt(t, seed), beat = Math.max(0, Math.sin(t * 6.4)) * stamp; drop(A, A.hipH - (0.05 + 0.10 * tip) * k, 0.03 * k); bend(A, (0.14 + 0.52 * tip + 0.30 * round) * k); A.turn(A.b.s1, 0, -0.75 * round * k, 0);
    for (const [U, L, F, s] of legs(A)) { const on = s < 0 ? stamp : 0; A.reach(U, L, F, V(0.14 * s, A.ankle + 0.17 * beat * (on ? 1 : 0), 0.08 * s + 0.34 * on), V(0.12 * s, 0, 1), k); A.flat(F, k); }
    const y = 0.92 - 0.30 * tip - 0.34 * round, z = 0.36 + 0.14 * tip - 0.06 * round, x = -0.30 * round; right(A, V(x - 0.19, y + 0.10 * tip, z), k); left(A, V(x + 0.19, y + 0.10 * tip, z), k); A.turn(A.b.head, (0.14 + 0.14 * stamp) * k, 0, 0);
  },
  // Voting: one hand held up high and still, while the eyes count the others
  vote(A, t, k, seed = 0) { const w = 0.012 * Math.sin(t * 1.3 + seed), look = Math.sin(t * 0.45 + seed * 1.9); right(A, V(-0.27 + w, A.top + 0.12, 0.10), k, V(-1, -0.4, 0.2)); A.turn(A.b.s1, 0, 0, 0.05 * k); A.turn(A.b.head, -0.06 * k, 0.50 * look * k, 0); },
  // Holding somebody's hand. at: the point between the two of you, in person space; the nearer arm goes there. Neither of them looks at the other for long
  hands(A, t, k, at) { if (!at) return; const near = at.x > 0 ? 1 : -1, peek = T.MathUtils.smoothstep(Math.sin(t * 0.6 + near), 0.80, 0.95); (near > 0 ? left : right)(A, V(at.x + 0.012 * near, at.y + 0.02 * Math.sin(t * 1.1), at.z + 0.018 * near), k, V(near, -1, -0.4)); if (near < 0) A.grasps = true; A.turn(A.b.s1, 0, 0, -0.03 * near * k); A.turn(A.b.head, 0.04 * k, (-0.35 + 0.85 * peek) * near * k, 0); },
  // Handing over money: the notes are counted from one hand into the other, a last look, and then they are held out
  pay(A, t, k, seed = 0) {
    const { give } = payAt(t, seed), n = Math.max(0, Math.sin(t * 9)) * (1 - give), y = A.top * 0.66; bend(A, 0.12 * give * k); left(A, V(0.06, y, 0.30), k); right(A, V(0.0 - 0.06 * n, y + 0.05 + 0.02 * n, 0.33).lerp(V(-0.08, y + 0.02, 0.52), give), k); A.turn(A.b.head, (0.26 * (1 - give) - 0.02) * k, 0, 0);
  },
  // Tearing a letter: held up to be read once more, then one hand goes up and away and the other down
  tear(A, t, k) { const u = tearAt(t), y = A.top * 0.72; right(A, V(-0.05 - 0.15 * u, y + 0.10 * u, 0.36 - 0.02 * u), k); left(A, V(0.05 + 0.15 * u, y - 0.10 * u, 0.36 - 0.02 * u), k); A.turn(A.b.head, (0.22 - 0.10 * u) * k, 0, 0); A.turn(A.b.s1, -0.04 * u * k, 0, 0); },
  // Waiting in a line: a hand on the hip, the weight from foot to foot, and every few seconds a lean to the side to see why it does not move
  queue(A, t, k, seed = 0) {
    const s = Math.sin(t * 0.55 + seed * 1.7), side = seed % 2 < 1 ? 1 : -1, crane = T.MathUtils.smoothstep(Math.sin(t * 0.38 + seed * 2.1), 0.45, 0.75), sigh = T.MathUtils.smoothstep(Math.sin(t * 0.23 + seed), 0.85, 0.97); drop(A, A.hipH - 0.012 * k, 0); A.b.hips.position.addScaledVector(A.hipSide, 0.035 * s * k); plant(A, k, 0.12); A.turn(A.b.s1, 0.05 * crane * k, 0, -0.20 * crane * side * k); A.turn(A.b.s2, 0, 0, -0.10 * crane * side * k);
    (side > 0 ? left : right)(A, V(0.21 * side, A.hipH + 0.05, 0.02), k * 0.9, V(side, 0, -0.5)); A.turn(A.b.head, (-0.28 * sigh + 0.02) * k, 0.20 * crane * side * k, 0.08 * crane * side * k);
  },
  // Eating from a plate held in the left hand. low: 1 while sitting on the heels. roti: only bread, no plate
  eat(A, t, k, { low = 0, roti = false } = {}) {
    if (low) squat(A, k * low); A.middle(); const c = (t * 0.42) % 1, bite = T.MathUtils.smoothstep(c, 0.25, 0.5) * (1 - T.MathUtils.smoothstep(c, 0.68, 0.9)), y = A.chest.y, z = A.chest.z; left(A, V(0.07, y - 0.30, z + 0.26), k); const dish = V(-0.01, y - 0.20, z + 0.27), mouth = V(-0.05, y + 0.07, z + 0.21); right(A, dish.lerp(mouth, bite), k); A.turn(A.b.head, (0.20 - 0.14 * bite + 0.03 * Math.sin(t * 9) * (c < 0.25 || c > 0.9 ? 1 : 0)) * k, 0, 0);
  },
  // Sweeping a yard with a long broom: both hands on the pole, the body turning with it
  sweep(A, t, k) {
    const tip = broomTip(t), hand = V(-0.15, 1.10, 0.27), low = hand.clone().lerp(tip, 0.36), swing = Math.sin(t * 2.6); drop(A, A.hipH - 0.05 * k, 0); bend(A, 0.24 * k); A.turn(A.b.s1, 0, 0.16 * swing * k, 0); plant(A, k, 0.15); right(A, hand, k); left(A, low.add(V(0.04, 0.03, -0.05)), k); A.turn(A.b.head, 0.16 * k, 0.12 * swing * k, 0);
  },
};

// Not the wrist but the thing in the right hand goes to `at`, with its top pointing along `up`: tried once in full to see where it ends up, then done
function hold(A, at, up, k, pole) {
  const B = [A.b.rA, A.b.rF, A.b.rH]; if (!A.palm) return right(A, at.clone().add(V(0, 0, -0.09)), k, pole); const was = B.map(b => b.quaternion.clone()), to = at.clone().add(V(-0.03, 0, -0.09)), go = n => { right(A, to, n, pole); A.orient(A.b.rF, A.b.rH, A.palm.axis, up, n); };
  for (let i = 0; i < 2; i++) { go(1); to.add(at).sub(A.root.worldToLocal(A.b.rH.localToWorld(A.palm.at.clone()))); B.forEach((b, j) => b.quaternion.copy(was[j])); A.b.rA.updateWorldMatrix(false, true); } go(k);
}
// Things carried about. They stay in the hands while walking, sitting and listening: `actor.carry(LOADS.tea)`
export const LOADS = {
  tea(A, t, k) { const { x, y, z } = A.chest, s = A.sip * A.sip * (3 - 2 * A.sip); hold(A, V(x - 0.13 + 0.13 * s, y - 0.25 + 0.43 * s, z + 0.33 - 0.10 * s), V(0, 1 - 0.35 * s, -0.75 * s), k, V(-0.7, -1, -0.3)); A.turn(A.b.head, -0.13 * s * k, 0, 0); }, // a glass in the right hand, now and then lifted to the lips
  bag(A, t, k) { const { y } = A.chest, w = 0.012 * Math.sin(A.phase); right(A, V(-0.29, y - 0.50, 0.03 + w), k, V(-1, -0.1, -0.6)); A.turn(A.b.s1, 0, 0, 0.03 * k); }, // the arm straight down with a full bag
  pot(A, t, k) { const { y, z } = A.chest, b = A.girth; A.turn(A.b.s1, -0.07 * k, 0, 0); right(A, V(-0.13, y - 0.41, z + 0.29 + b), k, V(-1, -0.3, -0.5)); left(A, V(0.15, y - 0.52, z + 0.26 + b), k, V(1, -0.3, -0.5)); }, // both arms round a full pot
};
