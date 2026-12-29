// What people do with their bodies beyond walking, sitting and talking. Set `actor.act` to one of these; `actor.on` (0 to 1) fades it in and out.
// Person space: x = their left, y = up, z = forward, metres from the feet.
import * as T from 'three';
import { CYCLE } from './props.js';

const V = (x, y, z) => new T.Vector3(x, y, z), out = s => V(0.7 * s, -0.6, -0.5), sides = A => [[A.b.lA, A.b.lF, A.b.lH, 1], [A.b.rA, A.b.rF, A.b.rH, -1]], legs = A => [[A.b.lU, A.b.lL, A.b.lFt, 1], [A.b.rU, A.b.rL, A.b.rFt, -1]];
const drop = (A, y, z = 0) => A.b.hips.position.addScaledVector(A.hipUp, y - A.hipH).addScaledVector(A.hipFwd, z); // hips at this height, moved forward by z
const bend = (A, k) => { A.turn(A.b.hips, 0.35 * k, 0, 0); A.turn(A.b.s1, 0.35 * k, 0, 0); A.turn(A.b.s2, 0.30 * k, 0, 0); };
const plant = (A, k, wide = 0.13) => { for (const [U, L, F, s] of legs(A)) { A.reach(U, L, F, V(wide * s, A.ankle, -0.02 + 0.10 * s), V(0.12 * s, 0, 1), k); A.flat(F, k); } }; // both feet stay on the ground while the hips move
const fold = (A, k, shiver) => { A.reach(A.b.lA, A.b.lF, A.b.lH, V(0.03 + shiver, 1.12, 0.21), V(1, -0.9, -0.3), k); A.reach(A.b.rA, A.b.rF, A.b.rH, V(-0.03 + shiver, 1.17, 0.25), V(-1, -0.9, -0.3), k); };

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
    drop(A, A.hipH + (0.33 - A.hipH) * k, -0.10 * k); A.turn(A.b.hips, 0.30 * k, 0, 0); A.turn(A.b.s1, 0.22 * k, 0, 0); for (const [U, L, F, s] of legs(A)) { A.reach(U, L, F, V(0.17 * s, A.ankle + 0.02, 0.02 + 0.05 * s), V(0.45 * s, 0.35, 1), k); A.flat(F, k); }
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
};
