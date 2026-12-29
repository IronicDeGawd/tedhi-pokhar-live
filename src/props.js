// Things added after the village was baked: Mallika's shed, the bath bucket, Raju's milk cycle and Girdhari's broken glasses. Built by world/shed.py.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { surface } from './world.js';
import { H } from './layout.js';

export const SHED = H.at({ x: -11.2, z: 0.05 }), BUCKET = H.at({ x: -7.75, z: -0.62 }), SPILL = { x: 3.35, z: -1.15 }; // the shed stands beside the pradhan's house; the glasses break at the tea stall
export const CYCLE = { rear: -0.50, front: 0.62, hub: 0.345, bb: [0.285, -0.06], saddle: 0.905, seat: -0.27, crank: 0.17, grip: [0.272, 1.005, 0.18], cans: [0.24, 0.30, -0.56] }; // metres in the rider's space, z forward; measured from frame() in world/shed.py
// Solid parts of the shed for feet: its four posts, the back wall and the trough
export const shedBlocks = [[1.6, 1.35, 0.08], [1.6, -1.35, 0.08], [-1.6, 1.35, 0.1], [-1.6, -1.35, 0.1], [-1.6, 0.9, 0.2], [-1.6, 0.45, 0.2], [-1.6, 0, 0.2], [-1.6, -0.45, 0.2], [-1.6, -0.9, 0.2], [-1.12, 0, 0.3]].map(([x, z, r]) => ({ x: SHED.x + x, z: SHED.z + z, r }));

// The village's soft light is baked, so new things borrow it from the ground around them.
function groundLight(world, x, z) {
  const sum = new T.Vector3(), p = new T.Vector3(), l = new T.Vector3(); let n = 0;
  world.traverse(o => { if (o.name !== 'ground' || !o.geometry?.attributes._light) return; const P = o.geometry.attributes.position, L = o.geometry.attributes._light; o.updateWorldMatrix(true, false); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (Math.hypot(p.x - x, p.z - z) < 2.5) { sum.add(l.fromBufferAttribute(L, i)); n++; } } });
  return n ? sum.divideScalar(n) : sum.set(0.12, 0.11, 0.09);
}

export async function createProps(scene, world, floor) {
  const plain = g => { for (const [k, a] of Object.entries(g.attributes)) { const out = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) out[i * a.itemSize + j] = a.getComponent(i, j); g.setAttribute(k, new T.BufferAttribute(out, a.itemSize)); } return g; }; // the file packs numbers small; they must be unpacked before anything is moved
  const parts = {}, files = await Promise.all(['shed', 'places', 'items'].map(f => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`models/${f}.glb`))); for (const file of files) file.scene.traverse(o => { if (o.isMesh) { const [thing, mat] = o.name.split('__'); o.updateWorldMatrix(true, false); (parts[thing] ||= []).push([plain(o.geometry).applyMatrix4(o.matrixWorld), mat]); } });
  { // a clay water pot, the same shape as the ones baked into the village (matka in world/village.py)
    const g = new T.LatheGeometry([[0, 0], [0.07, 0.005], [0.15, 0.06], [0.185, 0.15], [0.175, 0.23], [0.12, 0.30], [0.075, 0.325], [0.072, 0.345], [0.10, 0.375], [0.098, 0.385], [0.062, 0.36], [0.06, 0.33], [0.10, 0.29]].map(([r, y]) => new T.Vector2(r, y)), 24), P = g.attributes.position, C = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const k = 0.55 + 0.35 * Math.min(1, P.getY(i) / 0.2); C.set([0.52 * k, 0.23 * k, 0.13 * k], i * 3); } g.setAttribute('color', new T.BufferAttribute(C, 3)); parts.pot = [[g, 'clay']];
  }
  const open = groundLight(world, 1, 1), shade = groundLight(world, SHED.x, SHED.z), mats = {};
  function make(thing, light = open, under = () => 1) {
    const g = new T.Group(); g.name = thing;
    for (const [geo, mat] of parts[thing]) {
      const P = geo.attributes.position, N = geo.attributes.normal, L = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const k = (0.62 + 0.38 * N.getY(i)) * under(P.getX(i), P.getY(i), P.getZ(i)); L.set([light.x * k, light.y * k, light.z * k], i * 3); }
      const own = geo.clone(); own.setAttribute('_light', new T.BufferAttribute(L, 3)); const m = new T.Mesh(own, mats[mat] ||= mat === 'water2' ? new T.MeshStandardMaterial({ color: '#4d5a55', roughness: 0.08 }) : mat === 'ember' ? new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.1, 0.25) }) : surface(mat, 'V')); m.castShadow = m.receiveShadow = true; g.add(m);
    }
    return g;
  }
  const at = (o, x, z) => { o.position.set(x, floor(x, z) ?? 0.05, z); scene.add(o); return o; };
  at(make('shed', shade, (x, y, z) => (y < 2 && Math.abs(x) < 1.55 && Math.abs(z) < 1.4 ? 0.62 : 1)), SHED.x, SHED.z); at(make('bucket', shade), BUCKET.x, BUCKET.z);

  // the cycle: `lean` tips it sideways, `turnBy` rolls the wheels by metres and the pedals with them
  const root = new T.Group(), tip = new T.Group(), wheels = [CYCLE.rear, CYCLE.front].map(z => { const w = make('wheel'); w.position.set(0, CYCLE.hub, z); return w; }), crank = make('crank'), pedals = [1, -1].map(() => make('pedal')), cans = [1, -1].map(s => { const c = make('can'); c.userData.home = new T.Vector3(CYCLE.cans[0] * s, CYCLE.cans[1], CYCLE.cans[2]); c.position.copy(c.userData.home); return c; });
  crank.position.set(0, ...CYCLE.bb); tip.add(make('frame'), ...wheels, crank, ...pedals, ...cans); root.add(tip); root.visible = false; scene.add(root);
  const cycle = { root, tip, cans, angle: 0, foot: [new T.Vector3(), new T.Vector3()],
    turnBy(m) { for (const w of wheels) w.rotation.x += m / 0.345; cycle.angle += m / 0.345 / 2.4; crank.rotation.x = cycle.angle; [1, -1].forEach((s, i) => { cycle.foot[i].set(s * 0.125, CYCLE.bb[0] + s * Math.cos(cycle.angle) * CYCLE.crank, CYCLE.bb[1] + s * Math.sin(cycle.angle) * CYCLE.crank); pedals[i].position.copy(cycle.foot[i]); }); },
    whole() { tip.rotation.set(0, 0, 0); tip.position.set(0, 0, 0); for (const c of cans) { tip.add(c); c.position.copy(c.userData.home); c.rotation.set(0, 0, 0); } } };
  cycle.turnBy(0);

  // what the crash leaves behind
  const spill = new T.Group(), blot = (r, x, z, seed) => { const s = new T.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, q = r * (1 + 0.22 * Math.sin(a * 2 + seed) + 0.13 * Math.sin(a * 5 + seed * 2) + 0.06 * Math.sin(a * 9 + seed)); i ? s.lineTo(q * Math.cos(a), q * Math.sin(a) * 0.72) : s.moveTo(q, 0); } const m = new T.Mesh(new T.ShapeGeometry(s).rotateX(-Math.PI / 2), milk); m.position.set(x, 0.012, z); m.receiveShadow = true; spill.add(m); return m; };
  const milk = new T.MeshStandardMaterial({ color: '#d9d2c2', roughness: 0.22, polygonOffset: true, polygonOffsetFactor: -3, transparent: true, opacity: 0.93 }), pools = [blot(0.62, -0.55, 0.62, 1), blot(0.26, 0.2, 0.95, 4), blot(0.16, -1.25, 0.35, 2)]; spill.add(make('broken')); at(spill, SPILL.x, SPILL.z); spill.visible = false;
  return { cycle, make, light: (x, z) => groundLight(world, x, z), pot: () => make('pot'), spill: { get on() { return spill.visible; }, show(k = 1) { spill.visible = k > 0; for (const p of pools) p.scale.setScalar(Math.max(0.01, Math.min(1, k))); } } };
}

// Drops of water or puffs of dust: thrown from a point, falling or hanging. One draw call for all of them.
export function createSpray(scene, count = 90) {
  const P = new Float32Array(count * 3).fill(-99), C = new Float32Array(count * 4), S = new Float32Array(count), live = Array.from({ length: count }, () => ({ age: 9, life: 1, v: new T.Vector3(), p: new T.Vector3(), size: 0, grow: 0, g: 0, a: 0, c: [1, 1, 1] })), geo = new T.BufferGeometry(); let next = 0;
  geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('tone', new T.BufferAttribute(C, 4)); geo.setAttribute('size', new T.BufferAttribute(S, 1));
  const pts = new T.Points(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute vec4 tone; attribute float size; varying vec4 c; void main(){ c=tone; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=size*projectionMatrix[1][1]*600./max(-mv.z,.2); }', fragmentShader: 'varying vec4 c; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c.rgb,c.a*smoothstep(1.,.1,d)); }' })); pts.frustumCulled = false; pts.visible = false; scene.add(pts);
  const r = k => (Math.random() - 0.5) * 2 * k;
  return {
    water: (x, y, z, n = 3) => { for (let i = 0; i < n; i++) Object.assign(live[next = (next + 1) % count], { age: 0, life: 0.5, size: 0.007 + Math.random() * 0.009, grow: 0, g: 9, a: 0.6, c: [0.72, 0.76, 0.76] }).p.set(x + r(0.06), y + r(0.04), z + r(0.06)), live[next].v.set(r(0.9), 0.6 + Math.random() * 1.1, r(0.9)); },
    mud: (x, y, z, n = 3) => { for (let i = 0; i < n; i++) Object.assign(live[next = (next + 1) % count], { age: 0, life: 0.6, size: 0.02 + Math.random() * 0.03, grow: 0, g: 9, a: 0.9, c: [0.16, 0.11, 0.07] }).p.set(x + r(0.1), y, z + r(0.1)), live[next].v.set(r(0.8), 1.2 + Math.random() * 1.4, 0.6 + Math.random() * 1.2); },
    dust: (x, y, z, n = 1) => { for (let i = 0; i < n; i++) Object.assign(live[next = (next + 1) % count], { age: 0, life: 1.1 + Math.random() * 0.7, size: 0.16, grow: 0.55, g: -0.12, a: 0.34, c: [0.66, 0.53, 0.37] }).p.set(x + r(0.18), y + 0.08, z + r(0.18)), live[next].v.set(r(0.5), 0.25 + Math.random() * 0.4, r(0.5)); },
    smoke: (x, y, z) => { Object.assign(live[next = (next + 1) % count], { age: 0, life: 1.8 + Math.random(), size: 0.07, grow: 0.42, g: -0.16, a: 0.16, c: [0.62, 0.60, 0.57] }).p.set(x + r(0.06), y, z + r(0.06)), live[next].v.set(r(0.07) + 0.05, 0.32, r(0.07)); },
    grain: (x, y, z, dx, dz, n = 22) => { for (let i = 0; i < n; i++) Object.assign(live[next = (next + 1) % count], { age: 0, life: 0.62, size: 0.010, grow: 0, g: 7, a: 0.95, c: [0.72, 0.55, 0.24] }).p.set(x, y, z), live[next].v.set(dx * (1.7 + r(0.8)) + r(0.5), 0.7 + r(0.5), dz * (1.7 + r(0.8)) + r(0.5)); },
    update(dt) { let any = false; live.forEach((d, i) => { d.age += dt; if (d.age >= d.life) { P[i * 3 + 1] = -99; C[i * 4 + 3] = 0; return; } any = true; d.v.y -= d.g * dt; d.p.addScaledVector(d.v, dt); const k = d.age / d.life; P.set([d.p.x, d.p.y, d.p.z], i * 3); C.set([...d.c, d.a * (1 - k) * Math.min(1, k * 8 + 0.2)], i * 4); S[i] = d.size + d.grow * k; }); pts.visible = any; for (const k of ['position', 'tone', 'size']) geo.attributes[k].needsUpdate = true; },
  };
}
