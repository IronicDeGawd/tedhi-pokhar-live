// The animals that belong to nobody in particular: Moti the dog, two goats and three hens. They wander by themselves and get out of everyone's way.
import * as T from 'three';
import { loadAnimal } from './animal.js';

const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), rnd = (a, b) => a + Math.random() * (b - a), gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// home: where they stay around, within `far` metres. walk and run: metres a second. shy: how close something may come. idle: seconds between walks
export const STRAYS = [
  { id: 'dog', model: 'dog', home: [8.3, -3.0], far: 0.6, walk: 1.25, run: 3.9, shy: 0.5, idle: [20, 40] },
  { id: 'goat1', model: 'goat', home: [9.6, 2.4], far: 3.2, walk: 0.8, run: 2.6, shy: 0.8, idle: [6, 16] },
  { id: 'goat2', model: 'goat', home: [9.6, 2.4], far: 3.2, walk: 0.85, run: 2.8, shy: 0.8, idle: [5, 12], size: 0.8, tint: '#e6d9c8' },
  { id: 'hen1', model: 'hen', home: [2.7, 9.8], far: 1.9, walk: 0.45, run: 2.3, shy: 1.0, idle: [2, 7] },
  { id: 'hen2', model: 'hen', home: [2.7, 9.8], far: 1.9, walk: 0.5, run: 2.5, shy: 1.1, idle: [2, 6], size: 0.93, tint: '#d8c9b8' },
  { id: 'hen3', model: 'hen', home: [2.7, 9.8], far: 1.9, walk: 0.42, run: 2.2, shy: 0.9, idle: [3, 8], size: 1.06 },
];
const DRY = { goat: [[5.4, 3.3], [6.5, 3.1]], hen: [[4.6, 3.6], [4.2, 3.2], [4.9, 3.0]], dog: [[8.0, -3.0]] }; // where they wait for the rain to stop

export function createStrays({ scene, folk, floor, blocks, you, pal, sounds }) { // blocks: things that never move out of the way
  const all = []; let friend = 0, near = 0, met = false, noted = false, chase = 0, rested = 0, petted = false, fed = 0; const grain = { x: 0, z: 0 }; // fed: seconds the grain on the ground still lasts
  const open = (b, x, z) => { const y = floor(x, z); return y !== null && Math.abs(y - b.pos.y) < 0.3 && blocks().every(o => { const d = Math.hypot(x - o.x, z - o.z); return d > o.r + 0.12 || d > Math.hypot(b.pos.x - o.x, b.pos.z - o.z); }); };
  const hear = (b, reach = 13) => Math.max(0, 1 - gap(b.pos, you.pos) / reach) ** 1.5;
  const movers = () => [{ x: you.pos.x, z: you.pos.z, id: 'you' }, { x: pal.pos.x, z: pal.pos.z, id: 'pal' }, ...[...folk.all.values()].filter(b => b.out).map(b => ({ x: b.pos.x, z: b.pos.z, id: b.id, v: b.speed }))];
  const goTo = (b, x, z, v) => { const r = folk.route('raju', b.pos.x, b.pos.z, x, z, true); b.path = r.path; b.v = v; b.late = 0; };
  function step(b, dt) { // along its path, or straight away from what frightened it
    let dir = null, want = 0; if (b.fright > 0) { b.fright -= dt; dir = b.away; want = b.run; }
    else if (b.path?.length) { const [x, z] = b.path[0], d = Math.hypot(x - b.pos.x, z - b.pos.z); if (d < 0.25) { b.path.shift(); b.late = 0; } else { dir = Math.atan2(x - b.pos.x, z - b.pos.z); want = b.path.length === 1 ? Math.min(b.v, 0.3 + d * 1.8) : b.v; if ((b.late += dt) > 6) b.path = null; } }
    b.speed += (want - b.speed) * Math.min(1, dt * 7); if (dir === null || b.speed < 0.02) return; const m = b.speed * dt;
    for (const a of [0, 0.7, -0.7, 1.4, -1.4]) { const x = b.pos.x + Math.sin(dir + a) * m, z = b.pos.z + Math.cos(dir + a) * m; if (open(b, x, z)) { b.pos.x = x; b.pos.z = z; b.yaw += turn(b.yaw, dir + a) * Math.min(1, dt * 7); b.pos.y += ((floor(x, z) ?? b.pos.y) - b.pos.y) * Math.min(1, dt * 12); return; } }
    b.speed = 0; if (b.fright > 0) b.away += 1.3; else b.path = null;
  }
  function scare(b, list) { // hens scatter, goats and the dog step aside
    const from = list.find(o => !(((b.id === 'dog' && (friend > 0 || petted)) || (b.model === 'hen' && fed > 0)) && (o.id === 'you' || o.id === 'pal')) && Math.hypot(o.x - b.pos.x, o.z - b.pos.z) < b.shy * (o.v > 1.8 ? 1.9 : 1)); if (!from || b.fright > 0.2) return;
    if (b.fright <= 0 && b.model === 'hen') sounds.cluck(hear(b), true); b.away = Math.atan2(b.pos.x - from.x, b.pos.z - from.z) + rnd(-0.5, 0.5);
    if (gap(b.pos, { x: b.home[0], z: b.home[1] }) > b.far) b.away += Math.max(-1.4, Math.min(1.4, turn(b.away, Math.atan2(b.home[0] - b.pos.x, b.home[1] - b.pos.z)))); // far from home it dodges to the side, homewards, instead of running ahead of a cycle all the way up the lane
    b.fright = b.model === 'hen' ? rnd(0.7, 1.2) : 0.45; b.path = null; b.wait = rnd(1, 2);
  }
  function dog(b, dt) { // sleeps at the tea stall, runs after the cycle, and follows whoever has stood with it for a while
    if (petted) { friend = 75; chase = 0; b.path = null; b.wait = 3; b.yaw += turn(b.yaw, Math.atan2(you.pos.x - b.pos.x, you.pos.z - b.pos.z)) * Math.min(1, dt * 3); return; } // you are stroking it
    const d = gap(b.pos, you.pos), raju = folk.all.get('raju'); near = d < 1.9 && you.still() ? near + dt : 0; if (near > 1.6 && friend <= 0) { friend = 75; sounds.bark(hear(b), 1.25); if (!met) { met = true; strays.tell('dog'); } }
    friend = Math.max(0, friend - dt); rested += dt; if (near > 0.2 && friend <= 0 && chase <= 0) { b.path = null; b.wait = 2; b.yaw += turn(b.yaw, Math.atan2(you.pos.x - b.pos.x, you.pos.z - b.pos.z)) * Math.min(1, dt * 3); return; } // someone stopped beside it: it looks up and waits
    if (chase > 0) { chase -= dt; if (raju?.riding && gap(raju.pos, b.pos) > 1.7) { if ((b.ask -= dt) < 0) { b.ask = 0.5; goTo(b, raju.pos.x, raju.pos.z, b.run); } } else if (raju?.riding) b.path = null; if ((b.voice -= dt) < 0) { b.voice = rnd(0.35, 0.8); sounds.bark(hear(b, 18), rnd(0.9, 1.1)); } if (chase <= 0 || !raju?.riding) { chase = 0; rested = 0; b.path = null; b.wait = 2; } return; }
    if (raju?.riding && raju.speed > 1.2 && rested > 35 && !folk.rain && gap(raju.pos, b.pos) < 7) { chase = 5; b.ask = 0; b.voice = 0; return; }
    if (friend > 0) { if (d > 2.2 && (b.ask -= dt) < 0) { b.ask = 0.4; goTo(b, you.pos.x, you.pos.z, d > 4 ? b.run : 1.7); } else if (d < 1.4) b.path = null; b.wait = 3; return; }
    if (!b.path?.length && gap(b.pos, { x: b.home[0], z: b.home[1] }) > 1.2 && (b.wait -= dt) < 0) { b.wait = 4; goTo(b, ...b.home, b.walk); }
  }
  function wander(b, dt) {
    if (b.model === 'hen' && fed > 0) { const a = b.k * 2.1, x = grain.x + 0.34 * Math.sin(a), z = grain.z + 0.34 * Math.cos(a); if (!b.path?.length && gap(b.pos, { x, z }) > 0.3 && (b.ask -= dt) < 0) { b.ask = 0.8; goTo(b, x, z, b.run); } b.wait = 2; return; } // grain: they come running, and peck
    if (b.path?.length || (b.wait -= dt) > 0) return; b.wait = rnd(...b.idle); const wet = folk.rain && DRY[b.model]; if (wet) { const at = wet[b.k % wet.length]; if (gap(b.pos, { x: at[0], z: at[1] }) > 0.7) goTo(b, ...at, b.run * 0.7); b.wait = 3; return; }
    for (let i = 0; i < 8; i++) { const a = rnd(0, 6.28), r = b.far * Math.sqrt(Math.random()), x = b.home[0] + Math.sin(a) * r, z = b.home[1] + Math.cos(a) * r; if (floor(x, z) !== null && Math.abs(floor(x, z) - b.pos.y) < 0.3 && blocks().every(o => Math.hypot(x - o.x, z - o.z) > o.r + 0.3)) { goTo(b, x, z, b.walk); break; } }
    if (Math.random() < 0.35) (b.model === 'goat' ? sounds.bleat : sounds.cluck)(hear(b), b.size < 0.9);
  }
  const strays = {
    all, tell() {}, get friend() { return friend; }, get chasing() { return chase > 0; }, get met() { return met; }, get fed() { return fed; },
    visit(at) { for (const b of all) if (b.model === 'goat') { const home = at || STRAYS.find(S => S.id === b.id).home; if (home !== b.home) { b.home = home; b.far = at ? 1.6 : STRAYS.find(S => S.id === b.id).far; b.wait = 0; } } }, // the goats stay round another place, [x, z], or go home again
    pet(on) { petted = on; }, feed(x, z, s = 9) { grain.x = x; grain.z = z; fed = s; for (const b of all) if (b.model === 'hen') { b.fright = 0; b.path = null; b.ask = 0.15 * b.k; sounds.cluck(hear(b), false); } }, // used by interact.js
    async load(ready) { for (const S of STRAYS) { const a = await loadAnimal(S.model).catch(e => console.warn('animal', S.id, e)); if (a) { await ready(a); strays.add(S, a); } } },
    add(S, a) { const [hx, hz] = S.home, k = all.filter(o => o.model === S.model).length, x = hx + [0, 0.8, -0.7][k], z = hz + [0, 0.5, 0.6][k], b = { size: 1, ...S, a, k, pos: new T.Vector3(x, floor(x, z) ?? 0.05, z), yaw: rnd(0, 6), speed: 0, path: null, wait: rnd(1, 4), fright: 0, away: 0, late: 0, ask: 0, voice: 0, v: 0 }; if (a) { a.root.scale.setScalar(b.size); if (S.tint) a.root.traverse(o => { if (o.isMesh) o.material.color.set(S.tint); }); } all.push(b); return b; },
    update(t, dt, { free }) { // free: the story is not talking, so Pintu may introduce them
      fed = Math.max(0, fed - dt); const list = movers(); for (const b of all) {
        scare(b, list); if (b.model === 'dog') dog(b, dt); else wander(b, dt); step(b, dt);
        if (b.model === 'goat' && free && !noted && met && gap(b.pos, you.pos) < 3) { noted = true; strays.tell('goats'); }
        const a = b.a; if (!a) continue; const still = b.speed < 0.08, busy = Math.sin(t * 0.7 + b.k * 2.1 + b.home[0]); a.speed = b.speed; a.happy = b.model === 'dog' && (friend > 0 || near > 0.4) ? 1 : 0;
        a.rest += ((b.model === 'dog' && still && friend <= 0 && chase <= 0 && near <= 0 && !b.path?.length ? 1 : 0) - a.rest) * Math.min(1, dt * 2.2); a.head += ((still && b.model !== 'dog' && b.fright <= 0 && busy > -0.25 ? (b.model === 'hen' ? 0.5 + 0.5 * Math.sign(Math.sin(t * 7 + b.k)) : 1) : 0) - a.head) * Math.min(1, dt * (b.model === 'hen' ? 16 : 2));
        const dx = you.pos.x - b.pos.x, dz = you.pos.z - b.pos.z, see = still && Math.hypot(dx, dz) < 3 && a.head < 0.4 ? Math.max(-0.7, Math.min(0.7, turn(b.yaw, Math.atan2(dx, dz)))) : 0; a.look += (see - a.look) * Math.min(1, dt * 4);
        if (b.model === 'dog' && friend > 0 && still) b.yaw += turn(b.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 3); a.root.position.copy(b.pos); a.root.rotation.y = b.yaw; a.update(t + b.k * 1.7, dt);
      }
    },
  };
  return strays;
}
