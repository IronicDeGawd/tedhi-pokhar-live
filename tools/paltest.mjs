// node tools/paltest.mjs  -> walks you around the real village map at random and checks that Pintu keeps up, stays on the floor and never blocks you. No browser.
import { readFileSync } from 'node:fs'; import * as T from 'three'; import { createPal } from '../src/pal.js';
const nav = JSON.parse(readFileSync('public/models/village.json', 'utf8')).nav;
const floor = (x, z) => { const u = (x - nav.x0) / nav.s, v = (-z - nav.y0) / nav.s, i = Math.round(u), j = Math.round(v); if (i < 0 || j < 0 || i >= nav.n - 1 || j >= nav.n - 1) return null; const h = nav.h[j * nav.n + i]; return h <= -900 ? null : h / 100; };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, dt = 1 / 60; let bad = 0; const check = (ok, what) => { console.log(ok ? '  ok  ' : '  FAIL', what); if (!ok) bad++; };
const person = () => ({ actor: { aimLook: new T.Vector2() }, face: {}, root: new T.Group() });
let worst = 0, far = 0, off = 0, jump = 0, jumps = 0, frames = 0, inside = 0, shuffle = 0, lost = 0;
for (let run = 0; run < 24; run++) {
  const pos = new T.Vector3(0.62, 0, 6.53), blocks = run % 3 ? [] : [{ x: 0.6, z: 1.5, r: 0.36 }, { x: 1.2, z: 1.5, r: 0.36 }, { x: 0, z: 1.5, r: 0.36 }], pal = createPal({ person: person(), pos, floor, blocks, home: { x: -0.55, z: 4.7, yaw: 0.35 } }); pos.y = floor(pos.x, pos.z);
  let yaw = 3, vel = 0, goal = 1.45, heading = 3, before = pal.pos.clone(), away = 0;
  for (let f = 0; f < 60 * 90; f++) {
    if (f % 100 === 0) { heading += (rnd() - 0.5) * (rnd() < 0.2 ? 6 : 2); goal = [0, 1.45, 1.45, 2.5][Math.floor(rnd() * 4)]; }
    vel += (goal - vel) * dt * 8; yaw += Math.atan2(Math.sin(heading - yaw), Math.cos(heading - yaw)) * dt * 9; const x = pos.x + Math.sin(yaw) * vel * dt, z = pos.z + Math.cos(yaw) * vel * dt, h = floor(x, z);
    const gap = (a, b) => Math.hypot(a - pal.pos.x, b - pal.pos.z), apart = gap(x, z) > 0.45 || gap(x, z) > gap(pos.x, pos.z), chair = blocks.some(b => { const q = Math.hypot(x - b.x, z - b.z); return q < b.r + 0.22 && q < Math.hypot(pos.x - b.x, pos.z - b.z); }); // the same rules as walk() in main.js
    if (h !== null && Math.abs(h - pos.y) < 0.36 && apart && !chair) { pos.x = x; pos.z = z; pos.y = h; } else { heading += 1.7; vel *= 0.6; }
    pal.update(dt, { yaw, vel, joined: true, game: true }); const d = Math.hypot(pal.pos.x - pos.x, pal.pos.z - pos.z), step = Math.hypot(pal.pos.x - before.x, pal.pos.z - before.z); before.copy(pal.pos); frames++;
    if (floor(pal.pos.x, pal.pos.z) === null) off++; if (step > 0.1) jumps++; else jump = Math.max(jump, step / dt); if (d < 0.35) inside++; worst = Math.max(worst, d); if (d > 3) far++; away = d > 3 ? away + dt : 0; lost = Math.max(lost, away);
  }
  for (let f = 0; f < 60 * 6; f++) pal.update(dt, { yaw, vel: 0, joined: true, game: true }); const a = pal.pos.clone(); for (let f = 0; f < 120; f++) pal.update(dt, { yaw, vel: 0, joined: true, game: true }); if (a.distanceTo(pal.pos) > 0.05) shuffle++; if (Math.hypot(a.x - pos.x, a.z - pos.z) > 2) { console.log('   left behind in run', run, a.toArray().map(v => +v.toFixed(1)), pos.toArray().map(v => +v.toFixed(1))); bad++; }
}
// The moment after the first answer: he stands in front of you, and you walk off in any direction. He must fall in calmly, not dash round behind you.
let dash = 0, dashAt = 0, restless = 0, apartMost = 0;
for (let i = 0; i < 16; i++) for (const wait of [0, 90]) {
  const pos = new T.Vector3(0.62, 0, 6.53), pal = createPal({ person: person(), pos, floor, blocks: [], home: { x: -0.55, z: 4.7, yaw: 0.35 } }); pos.y = floor(pos.x, pos.z); const heading = i / 16 * Math.PI * 2; let yaw = Math.atan2(-0.55 - 0.62, 4.7 - 6.53), vel = 0; const start = pal.pos.clone();
  for (let f = 0; f < wait; f++) pal.update(dt, { yaw, vel: 0, joined: true, game: true }); restless = Math.max(restless, start.distanceTo(pal.pos));
  for (let f = 0; f < 60 * 5; f++) {
    vel += (1.45 - vel) * dt * 8; yaw += Math.atan2(Math.sin(heading - yaw), Math.cos(heading - yaw)) * dt * 9; const x = pos.x + Math.sin(yaw) * vel * dt, z = pos.z + Math.cos(yaw) * vel * dt, g = Math.hypot(x - pal.pos.x, z - pal.pos.z); if (floor(x, z) !== null && (g > 0.45 || g > Math.hypot(pos.x - pal.pos.x, pos.z - pal.pos.z))) { pos.x = x; pos.z = z; } else vel *= 0.6;
    pal.update(dt, { yaw, vel, joined: true, game: true }); if (pal.speed > dash) { dash = pal.speed; dashAt = i; } if (f === 299) apartMost = Math.max(apartMost, Math.hypot(pos.x - pal.pos.x, pos.z - pal.pos.z));
  }
}
check(restless < 0.05, 'after the talk he waits for you to move'); check(dash < 2.5, `then falls in at a walk (fastest ${dash.toFixed(2)} m/s, heading ${dashAt}, you walk at 1.45)`); check(apartMost < 2.6, `and is with you after 5 s (${apartMost.toFixed(1)} m)`);
check(off === 0, 'he never leaves the floor'); check(far / frames < 0.02, `within 3 m for ${(100 - 100 * far / frames).toFixed(1)}% of the walk (furthest ${worst.toFixed(1)} m, longest ${lost.toFixed(1)} s)`);
check(jump <= 3.3, `never faster than a jog (${jump.toFixed(2)} m/s)`); check(jumps <= 3, `skipped ahead ${jumps} times in 36 minutes`); check(inside / frames < 0.01, `walks through you ${(100 * inside / frames).toFixed(2)}% of the time`); check(shuffle === 0, 'stands still when you do');
console.log(bad ? `${bad} problem(s)` : 'all good'); process.exit(bad ? 1 : 0);
