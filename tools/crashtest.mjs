// node tools/crashtest.mjs  -> plays the morning Mallika bolts on the real map, with you standing in different places, and checks it runs to the end and is tidied up. No browser.
import { readFileSync } from 'node:fs'; import * as T from 'three'; import { createFolk, DAY, HOUR } from '../src/folk.js'; import { createCrash } from '../src/crash.js'; import { shedBlocks } from '../src/props.js';
const nav = JSON.parse(readFileSync('public/models/village.json', 'utf8')).nav, dt = 1 / 30; let bad = 0; const check = (ok, what) => { console.log(ok ? '  ok  ' : '  FAIL', what); if (!ok) bad++; };
const floor = (x, z) => { const i = Math.round((x - nav.x0) / nav.s), j = Math.round((-z - nav.y0) / nav.s); if (i < 0 || j < 0 || i >= nav.n - 1 || j >= nav.n - 1) return null; const h = nav.h[j * nav.n + i]; return h <= -900 ? null : h / 100; };
for (const [where, x, z] of [['at the tea stall', 5, -2.8], ['in the middle of the crossing', 0.4, 0.3], ['on the lane', 0.45, 5], ['beside the bath', -6.5, 0.4]]) {
  console.log(`you are ${where}`);
  const you = [{ pos: new T.Vector3(x, 0.05, z) }, { pos: new T.Vector3(x - 0.9, 0.05, z) }], folk = createFolk({ nav, floor, blocks: [], solid: shedBlocks, you, quiet: () => [{ x: 3.3, z: -3.4, r: 1.2 }] });
  const cycle = { root: new T.Group(), tip: new T.Group(), foot: [], cans: [0, 1].map(() => { const c = new T.Group(); c.userData.home = new T.Vector3(); return c; }), turnBy() {}, whole() { this.tip.rotation.set(0, 0, 0); } }, spill = { k: 0, show(k) { this.k = k; } }, crash = createCrash({ folk, floor, you, cycle, spill, spray: { water() {}, dust() {} } });
  for (const id of Object.keys(DAY)) folk.add(id, null); folk.upset = true; folk.day = 2; folk.jump(7.55); crash.plan(); const M = folk.all.get('mallika'), R = folk.all.get('raju'), G = folk.all.get('girdhari'), S = folk.all.get('shivnath'); check(S.mood === 'annoyed' && M.place === 'shed', 'an insulted Shivnath gives her a rough bath');
  let t = 0, began = 0, wall = 0, inYou = 0, near = 9, fell = 0, argued = 0, jump = 0, ended = 0; const last = new Map();
  for (; t < 4.4 * HOUR; t += dt) {
    const was = crash.hit; crash.update(dt); folk.update(t, dt); if (crash.on && !began) began = t; if (crash.hit && !was) { fell = t; }
    if (crash.on) { for (const b of [M, R, S, G]) { const p = last.get(b.id); if (p) jump = Math.max(jump, Math.hypot(b.pos.x - p[0], b.pos.z - p[1])); if (floor(b.pos.x, b.pos.z) === null) wall++; } if (!crash.hit) near = Math.min(near, Math.hypot(M.pos.x - R.pos.x, M.pos.z - R.pos.z)); for (const y of you) if (Math.hypot(y.pos.x - M.pos.x, y.pos.z - M.pos.z) < 0.6) inYou++; if (R.arrived && G.arrived && R.doing === 'argue' && G.doing === 'argue') argued += dt; }
    for (const b of folk.all.values()) last.set(b.id, [b.pos.x, b.pos.z]); if (crash.over && !ended) ended = t;
  }
  check(began > 6 && began < 45, `it starts ${began.toFixed(0)} s after the morning begins`); check(fell - began > 2.5 && fell - began < 8, `Raju hits the bench ${(fell - began).toFixed(1)} s after she bolts`); check(near > 0.75 && near < 3.5, `she misses him, but only just (${near.toFixed(1)} m)`);
  check(argued > 12, `he and Girdhari argue for ${argued.toFixed(0)} s`); check(!wall, `nobody goes through a wall (${wall})`); check(jump < 0.2, `nobody jumps (${(jump * 100).toFixed(0)} cm at most)`); check(!inYou, `she never runs through you (${inYou})`);
  check(ended && spill.k === 1 && folk.parked === null, 'the mess stays after the argument'); check(M.place === 'pond' && S.place === 'panchayat' && !M.held && !S.held, 'Mallika and Shivnath go back to their day'); crash.clean(); check(spill.k === 0 && folk.parked && !folk.extra.length, 'by the next morning it is tidied up');
}
console.log(bad ? `${bad} FAILED` : 'all good'); process.exit(bad ? 1 : 0);
