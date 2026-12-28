// node tools/folktest.mjs  -> runs the villagers through two days on the real map, with you walking about, and checks they get where they should. No browser.
import { readFileSync } from 'node:fs'; import * as T from 'three'; import { createFolk, DAY, HOUR, PLACES, ordersAt } from '../src/folk.js';
const nav = JSON.parse(readFileSync('public/models/village.json', 'utf8')).nav, dt = 1 / 30; let bad = 0; const check = (ok, what) => { console.log(ok ? '  ok  ' : '  FAIL', what); if (!ok) bad++; };
const floor = (x, z) => { const i = Math.round((x - nav.x0) / nav.s), j = Math.round((-z - nav.y0) / nav.s); if (i < 0 || j < 0 || i >= nav.n - 1 || j >= nav.n - 1) return null; const h = nav.h[j * nav.n + i]; return h <= -900 ? null : h / 100; };
const you = { pos: new T.Vector3(0.75, 0.05, 9.2) }, quiet = [{ x: 3.3, z: -3.4, r: 1.2 }], folk = createFolk({ nav, floor, blocks: [], you: [you], quiet: () => quiet });
for (const [place, list] of Object.entries(PLACES)) for (const [k, [x, z]] of list.entries()) { const id = place === 'home_mallika' || place === 'pond' ? 'mallika' : 'raju', r = folk.route(id, 0.75, 9.2, x, z), e = r.path.at(-1); if (!r.reached || Math.hypot(e[0] - x, e[1] - z) > 0.6) check(false, `${place} spot ${k + 1} cannot be reached, nearest is ${e.map(v => v.toFixed(1))}`); }
for (const id of Object.keys(DAY)) folk.add(id, null);
for (let t = 0; t < 1; t += dt) folk.update(t, dt); check(folk.all.get('mallika').out && !folk.all.get('raju').out, 'at six Mallika stands outside and Raju is still asleep'); folk.hour = 6;
let jump = 0, wall = 0, quietHits = 0, touch = 0, overlap = 0, frames = 0, worstWait = 0, slowest = 0; const late = [], sent = new Map(), last = new Map(), path = folk.route('raju', 0.75, 9.2, 0.6, -5).path; let leg = 0, dir = 1;
for (let t = 0; t < 32.5 * HOUR; t += dt) {
  const [gx, gz] = path[leg], d = Math.hypot(gx - you.pos.x, gz - you.pos.z); if (d < 0.2) { leg += dir; if (leg < 0 || leg >= path.length) { dir *= -1; leg += dir * 2; leg = Math.max(0, Math.min(path.length - 1, leg)); } } else { const nx = you.pos.x + (gx - you.pos.x) / d * 1.45 * dt, nz = you.pos.z + (gz - you.pos.z) / d * 1.45 * dt; if (folk.blocks.every(b => Math.hypot(nx - b.x, nz - b.z) > b.r + 0.25 || Math.hypot(nx - b.x, nz - b.z) > Math.hypot(you.pos.x - b.x, you.pos.z - b.z))) you.pos.set(nx, 0.05, nz); }
  const a = performance.now(); folk.update(t, dt); slowest = Math.max(slowest, performance.now() - a); const list = [...folk.all.values()];
  for (const b of list) {
    const p = last.get(b.id); if (p) jump = Math.max(jump, Math.hypot(b.pos.x - p[0], b.pos.z - p[1])); last.set(b.id, [b.pos.x, b.pos.z]); if (!b.out) continue; frames++;
    if (floor(b.pos.x, b.pos.z) === null) wall++; if (b.arrived && Math.hypot(b.pos.x - 3.3, b.pos.z + 3.4) < 1.2) quietHits++; if (Math.hypot(b.pos.x - you.pos.x, b.pos.z - you.pos.z) < 0.4) touch++;
    for (const o of list) if (o.id > b.id && o.out && Math.hypot(b.pos.x - o.pos.x, b.pos.z - o.pos.z) < 0.35) overlap++;
    if (!b.arrived) { const s = sent.get(b.id); if (!s || s.place !== b.place) sent.set(b.id, { place: b.place, t }); else worstWait = Math.max(worstWait, t - s.t); if (s && s.place === b.place && t - s.t > 45 && !s.told) { s.told = true; late.push(`${b.id} to ${b.place}, now at ${b.pos.x.toFixed(1)},${b.pos.z.toFixed(1)}`); } } else sent.delete(b.id);
  }
}
check(!late.length, `everyone arrives within 45 seconds (longest walk ${worstWait.toFixed(0)} s)${late.length ? ': ' + late.slice(0, 6).join('; ') : ''}`);
check(jump < 0.08, `nobody jumps (biggest step ${(jump * 100).toFixed(1)} cm)`); check(!wall, `nobody walks into a wall (${wall} of ${frames})`); check(!quietHits, 'nobody stops on the story bench'); check(touch / frames < 0.002, `nobody walks through you (${touch} of ${frames})`); check(overlap / frames < 0.02, `villagers rarely squeeze past each other (${overlap} of ${frames})`);
check(slowest < 40, `finding a way takes ${slowest.toFixed(1)} ms at worst`); check(folk.day === 3, `two days passed (day ${folk.day})`);
folk.orders = { ...ordersAt(12), shivnath: { place: 'pump', doing: 'argue', mood: 'annoyed' } }; for (let t = 0; t < 60; t += dt) folk.update(t, dt); const S = folk.all.get('shivnath'); check(S.place === 'pump' && S.arrived && S.mood === 'annoyed', 'orders from the village brain replace the built-in day');
console.log(bad ? `${bad} FAILED` : 'all good'); process.exit(bad ? 1 : 0);
