// The handpump: its handle, the water, the pots, and the mornings when it coughs or runs dry and people quarrel in the line.
// The village brain will say how the pump is. Until that exists, pumpAt() below wears it out, and rain brings the water back.
import * as T from 'three';
import { shower } from './sky.js';
import { O } from './layout.js';

const AT = [O.x(-3.1), 0.10, O.z(-2.7)], TURN = 0.5, PIVOT = [0, 1.22, -0.10], SPOUT = [0, 0.74, 0.335], END = [0, 0.83, -1.08]; // measured from pump() in world/village.py, in the pump's own space
const HERS = O(-2.5, -2.5), LINE = [[-3.0, -1.7], [-2.8, -1.35], [-2.55, -1.0], [-2.35, -0.65], [-2.1, -0.3]].map(p => O(...p)); // where Savitri Devi's pot stands, and the pots in the line

// 'good', 'cough' or 'dry'. It gets worse every day; a shower on a dry day fills the well again.
export function pumpAt(day, hour) {
  let wear = 0; for (let d = 1; d <= day; d++) { wear++; const s = shower(d); if (wear >= 3 && s && (d < day || hour >= s[1])) wear = 0; }
  return wear >= 3 ? 'dry' : wear === 2 ? 'cough' : 'good';
}

// The handle is baked into the village, so its triangles are taken out of that mesh and given a hinge of their own.
const HANDLE = { names: ['metal'], pivot: PIVOT, inside: p => Math.abs(p.x) < 0.06 && p.y > 0.7 && p.y < 1.3 && p.z < -0.05 && p.z > -1.2, far: p => p.z < -0.25 };
const BUCKET = { names: ['plastic', 'metal', 'water2'], pivot: [0.02, 0.10, 0.36], inside: p => Math.hypot(p.x - 0.02, p.z - 0.36) < 0.19 && p.y > 0.06 && p.y < 0.60, far: () => true }, ASIDE = [-0.44, 0.10, 0.22]; // the bucket is baked in right under the spout, where the pot has to stand: it is put to the side
function take(world, pump, { names, pivot, inside: within, far: beyond }, only = names[0]) {
  const into = pump.matrixWorld.clone().invert(), p = new T.Vector3(); let handle = null;
  world.traverse(o => {
    if (handle || !o.isMesh || o.name !== only || !o.geometry.index) return; o.updateWorldMatrix(true, false); const g = o.geometry, I = g.index, P = g.attributes.position, m = into.clone().multiply(o.matrixWorld), mine = [];
    for (let i = 0; i < I.count; i += 3) { let inside = true, far = false; for (let k = 0; k < 3; k++) { p.fromBufferAttribute(P, I.getX(i + k)).applyMatrix4(m); inside &&= within(p); far ||= beyond(p); } if (inside && far) mine.push(i); }
    if (!mine.length) return; const own = new T.BufferGeometry(), at = mine.flatMap(i => [I.getX(i), I.getX(i + 1), I.getX(i + 2)]);
    for (const [name, a] of Object.entries(g.attributes)) { const out = new Float32Array(at.length * a.itemSize); at.forEach((v, i) => { for (let j = 0; j < a.itemSize; j++) out[i * a.itemSize + j] = a.getComponent(v, j); }); own.setAttribute(name, new T.BufferAttribute(out, a.itemSize)); }
    own.applyMatrix4(new T.Matrix4().makeTranslation(-pivot[0], -pivot[1], -pivot[2]).multiply(m)); for (const i of mine) { I.setX(i + 1, I.getX(i)); I.setX(i + 2, I.getX(i)); } I.needsUpdate = true;
    handle = new T.Mesh(own, o.material); handle.castShadow = handle.receiveShadow = true;
  });
  return handle;
}

export function createWater({ scene, world, folk, floor, pot, spray, sounds, you }) {
  const pump = new T.Group(); pump.position.set(...AT); pump.rotation.y = TURN; scene.add(pump); pump.updateMatrixWorld(true);
  const hinge = new T.Group(), handle = take(world, pump, HANDLE), bucket = BUCKET.names.map(n => take(world, pump, BUCKET, n)).filter(Boolean), end = new T.Object3D(); hinge.position.set(...PIVOT); if (handle) hinge.add(handle); end.position.set(...END).sub(hinge.position); hinge.add(end); pump.add(hinge); for (const m of bucket) { m.position.set(...ASIDE); m.rotation.y = 0.9; pump.add(m); }
  const stream = new T.Mesh(new T.CylinderGeometry(0.017, 0.011, 1, 10, 1, true).translate(0, -0.5, 0), new T.MeshStandardMaterial({ color: '#b9c9c8', roughness: 0.05, transparent: true, opacity: 0.5, depthWrite: false })); stream.position.set(...SPOUT); stream.visible = false; pump.add(stream);
  const stand = ([x, z]) => { const p = pot(); p.position.set(x, floor(x, z) ?? 0.05, z); p.visible = false; scene.add(p); return p; }, hers = stand(HERS), line = LINE.map(stand), solid = LINE.map(([x, z]) => ({ x, z, r: 0.17 }));
  line.forEach((p, i) => p.scale.setScalar([1, 0.82, 1.08, 0.9, 1][i])); folk.pot = pot(); folk.pot.visible = false; scene.add(folk.pot); folk.lever = { at: new T.Vector3() };
  let phase = 0, work = 0, flow = 0, stroke = 0, lucky = false, day = 0, was = 'good'; const told = new Set(), spout = pump.localToWorld(new T.Vector3(...SPOUT));
  const once = (name, key = name) => { if (!told.has(key)) { told.add(key); water.tell(name); } };

  const water = {
    fixed: null, tell() {}, // fixed: 'good', 'cough' or 'dry' for tests. tell: set by main.js, speaks the lines of this moment
    mine: false, /* you are at the handle: see interact.js */ get busy() { return line[0].visible || hers.visible || (folk.all.get('suman')?.out && folk.all.get('suman').place === 'pump_fix'); }, get flow() { return flow; }, get angle() { return hinge.rotation.x; }, get line() { return line[0].visible; }, handle,
    update(dt, { free, busy, mended = null }) { // free: the first story is over. busy: another event is happening. mended: how chapter 2 has left the pump, which then wins over wear and rain
      const now = water.fixed ?? (free ? mended || pumpAt(folk.day, folk.hour) : 'good'), h = folk.hour; folk.water = now;
      const b = [...folk.all.values()].find(b => b.arrived && b.out && b.doing === 'pump_water' && b.slot === 0), queue = now === 'dry' && h >= 6.5 && h < 10.2;
      work += ((b || water.mine ? 1 : 0) - work) * Math.min(1, dt * 4); phase += dt * (now === 'dry' ? 7.2 : 5.2) * work; hinge.rotation.x = work * (0.135 + 0.285 * Math.cos(phase)); hinge.updateWorldMatrix(true, true); end.getWorldPosition(folk.lever.at);
      const n = Math.floor(phase / (Math.PI * 2)), near = Math.max(0, 1 - Math.hypot(you.pos.x - AT[0], you.pos.z - AT[2]) / 10) ** 1.5; if (n !== stroke) { stroke = n; lucky = Math.random() < 0.35; sounds.creak(near * work, now !== 'good'); }
      const push = Math.max(0, Math.sin(phase)) * work, want = now === 'good' ? 0.35 * work + 0.65 * push : now === 'cough' && lucky ? push * (Math.sin(phase * 5) > -0.2 ? 0.8 : 0) : 0; flow += (want - flow) * Math.min(1, dt * 9);
      stream.visible = flow > 0.04; stream.scale.set(0.4 + 0.8 * flow, 0.50, 0.4 + 0.8 * flow); if (flow > 0.15 && Math.random() < dt * 40 * flow) spray.water(spout.x, spout.y - 0.47, spout.z, 1); sounds.pour(near * flow);
      hers.visible = !!b && b.id === 'savitri' && !queue; for (const p of line) p.visible = queue; for (const s of solid) { const i = folk.extra.indexOf(s); if (queue && i < 0) folk.extra.push(s); else if (!queue && i >= 0) folk.extra.splice(i, 1); }
      if (!free || busy) return; if (folk.day !== day) { day = folk.day; if (now !== 'dry') for (const k of ['dry', 'quarrel', 'dryer', 'suman_dry']) told.delete(k); } // every dry spell is told once, not every dry morning
      const at = id => { const o = folk.all.get(id); return o?.arrived && o.place === 'pump_line'; };
      const suman = folk.all.get('suman'); if (suman?.arrived && suman.place === 'pump_fix' && suman.doing === 'mend' && Math.hypot(you.pos.x - AT[0], you.pos.z - AT[2]) < 6) { if (now === 'cough' && !mended && told.has('cough') && h > 12) once('suman_cough'); if (now === 'dry') once('suman_dry'); } // she says what is wrong with it to whoever stands near
      if (now === 'cough' && !mended && h > 11.3 && h < 13 && b) once('cough'); if (queue && h > 7.2) once('dry'); if (queue && h > 8.4 && at('girdhari') && at('gupta')) once('quarrel'); if (now === 'dry' && h > 10.4 && h < 16) once('dryer');
      if (was === 'dry' && now === 'good' && !mended) water.tell('back'); was = now;
    },
  };
  return water;
}
