// What the story leaves lying about in the village: the holes in the lane, half a pipe, the "no credit" board, the clock that stopped, the committee's chalk, torn paper.
// What is out, and why, is decided by leftBy() in story.js, where all the positions are too (THINGS). Here it is only drawn.
import * as T from 'three';
import { THINGS, leftBy } from './story.js';

const LIE = 0.038; // metres above the ground that feet know: the bricks of the lane stand out that far
const wobble =(a, seed) => 1 + 0.14 * Math.sin(a * 2 + seed) + 0.10 * Math.sin(a * 3 + seed * 2.3) + 0.05 * Math.sin(a * 7 + seed);
// A round patch that lies on the ground as it is. rings: [part of the radius, colour, how solid, how much higher in metres]
function patch(floor, { x, z, r, seed = 1 }, rings) {
  const n = 72, P = [], C = [], I = [], add = (px, pz, [, c, a, up]) => { P.push(px - x, (floor(px, pz) ?? floor(x, z) ?? 0) + LIE + up, pz - z); C.push(...c, a); }; add(x, z, rings[0]);
  for (const ring of rings.slice(1)) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = r * ring[0] * wobble(a, seed); add(x + q * Math.sin(a), z + q * Math.cos(a), ring); }
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, b = 1 + k * n, a = b - n; if (!k) I.push(0, b + i, b + j); else I.push(a + i, b + i, b + j, a + i, b + j, a + j); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 4)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const flat = more => new T.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3, ...more });
const HOLE = [[0, [0.012, 0.009, 0.007], 1, 0], [0.50, [0.016, 0.012, 0.009], 1, 0], [0.76, [0.035, 0.025, 0.017], 1, 0], [0.88, [0.10, 0.070, 0.045], 1, 0.006], [0.98, [0.20, 0.140, 0.090], 1, 0.010], [1.06, [0.24, 0.170, 0.110], 1, -0.02]];
const FILLED = [[0, [0.095, 0.054, 0.030], 1, 0.050], [0.45, [0.080, 0.045, 0.025], 1, 0.042], [0.85, [0.098, 0.056, 0.031], 1, 0.022], [1.05, [0.120, 0.072, 0.041], 1, 0.004], [1.14, [0.150, 0.095, 0.056], 1, -0.03]]; // damp earth, darker than the dust round it
const HEAP = [[0, [0.125, 0.074, 0.042], 1, 0.30], [0.18, [0.115, 0.068, 0.038], 1, 0.27], [0.45, [0.095, 0.054, 0.030], 1, 0.17], [0.75, [0.088, 0.050, 0.028], 1, 0.06], [1, [0.120, 0.072, 0.041], 1, -0.02], [1.08, [0.120, 0.072, 0.041], 1, -0.05]];

// camera: to see whether you are looking. Nothing appears or vanishes in front of your eyes, except what has just been torn
export function createTraces({ scene, props, items, floor, folk, chairs, strays, camera, settle, you }) {
  const group = new T.Group(), soft = flat(), solid_ = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, polygonOffset: true, polygonOffsetFactor: -1 }); scene.add(group); const y = (x, z) => floor(x, z) ?? 0.05, at = (o, [x, z], yaw = 0, up = 0) => { o.position.set(x, y(x, z) + up, z); o.rotation.y = yaw; o.visible = false; group.add(o); return o; };

  // ---- the lane: each hole has two looks, open with broken bricks round it, or filled with fresh earth
  const brick = new T.MeshStandardMaterial({ color: '#7a4a35', roughness: 0.95 }), lump = new T.BoxGeometry(0.11, 0.05, 0.075);
  const holes = THINGS.holes.map(([x, z, r], k) => {
    const open = new T.Group(), flatOne = new T.Mesh(patch(floor, { x, z, r, seed: k * 1.7 + 1 }, HOLE), solid_); flatOne.receiveShadow = true; open.add(flatOne);
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + k, q = r * (1.02 + 0.10 * Math.sin(i * 5)) * wobble(a, k * 1.7 + 1), s = new T.Mesh(lump, brick); s.position.set(q * Math.sin(a), y(x + q * Math.sin(a), z + q * Math.cos(a)) + 0.012, q * Math.cos(a)); s.rotation.set(0.25 * Math.sin(i * 3), i * 2.1, 0.3 * Math.cos(i * 2)); s.scale.setScalar(0.6 + 0.4 * Math.abs(Math.sin(i * 1.3))); s.castShadow = s.receiveShadow = true; open.add(s); }
    const filled = new T.Mesh(patch(floor, { x, z, r, seed: k * 1.7 + 1 }, FILLED), solid_); filled.receiveShadow = true; for (const o of [open, filled]) { o.position.set(x, 0, z); o.visible = false; group.add(o); } return { open, filled };
  });
  const heap = new T.Group(); heap.add(new T.Mesh(patch(() => 0, { x: 0, z: 0, r: 0.46, seed: 2 }, HEAP), solid_), props.make('tasla', props.light(...THINGS.heap)).translateX(0.72).translateY(0.115)); heap.children[0].castShadow = heap.children[0].receiveShadow = true; at(heap, THINGS.heap, 0.6); // the work stopped here

  // ---- the committee was here: a ring of chalk round what it has inspected
  const chalk = ([x, z, r]) => { const m = new T.Mesh(patch(floor, { x, z, r, seed: 0.4 }, [[0.93, [0.8, 0.8, 0.76], 0, 0.006], [0.94, [0.8, 0.8, 0.76], 0, 0.006], [0.97, [0.8, 0.8, 0.76], 0.85, 0.006], [1.02, [0.8, 0.8, 0.76], 0.85, 0.006], [1.05, [0.8, 0.8, 0.76], 0, 0.006]]), soft); m.position.set(x, 0, z); m.visible = false; group.add(m); return m; }, rings = { road: chalk(THINGS.ring_road), pump: chalk(THINGS.ring_pump) };

  // ---- one chair more, the bag that is packed, the stick for Gupta ji's slate, and the letter in pieces
  const seats = THINGS.chairs.map(([x, z, yaw], i) => at(chairs.one(i), [x, z], yaw)), bag = at(props.make('bag', props.light(...THINGS.bag)), THINGS.bag, 0.5, 0.78); // it stands on the stone of the bus stop
  const stick = at(new T.Mesh(new T.CylinderGeometry(0.022, 0.026, 1.62, 10).translate(0, 0.78, 0), new T.MeshStandardMaterial({ color: '#8a6b3d', roughness: 0.9 })), [THINGS.slate[0], THINGS.slate[2]]); stick.castShadow = stick.receiveShadow = true;
  const scraps = new T.Group(), paper = new T.MeshStandardMaterial({ color: '#cfc7b2', roughness: 0.95, side: T.DoubleSide }); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.16 * Math.sqrt(i + 0.6), px = THINGS.scraps[0] + q * Math.sin(a), pz = THINGS.scraps[1] + q * Math.cos(a), s = new T.Mesh(new T.PlaneGeometry(0.105 - 0.006 * i, 0.075).rotateX(-Math.PI / 2), paper); s.position.set(px, y(px, pz) + 0.022 + 0.004 * (i % 3), pz); s.rotation.set(0.12 * Math.sin(i), a * 1.7, 0.14 * Math.cos(i * 2)); s.receiveShadow = s.castShadow = true; scraps.add(s); } scraps.visible = false; group.add(scraps);

  // ---- everything by name: where it is, and how it comes and goes
  const show = o => on => { o.visible = !!on; }, item = (name, where, { size = 1, ...more } = {}) => ({ at: [where[0], where.at(-1)], set: on => { if (on) items.show(name, { at: where, ...more }).scale.setScalar(size); else items.hide(name); } });
  const worst = holes[0], sink = { k: 1 }; // the worst hole is filled in front of you: fresh earth covers it, and the broken bricks go under
  const hole = (h, k) => ({ at: THINGS.holes[k], quick: !k, set: state => { h.filled.visible = state === 'filled'; h.open.visible = state === 'open' || !k; if (!k) sink.k = first || state === 'open' ? 1 : 0; } }), [px, pz, pyaw] = THINGS.halfpipe, [sx, sy, sz, syaw] = THINGS.slate, [nx, ny, nz, nyaw] = THINGS.notea, hung = what => item('slate', [sx + 0.035 * Math.sin(syaw), sy, sz + 0.035 * Math.cos(syaw)], { yaw: syaw, size: 1.45, write: what === 'vote' ? ['इस बार गुप्ता जी', 'कुर्सी सबको मिलेगी'] : ['उधार बंद है', 'पंचायत का भी'] }), [cx, cy, cz, cyaw] = THINGS.clock, slipsAt = THINGS.chairs[0], S = {
    ...Object.fromEntries(holes.map((h, k) => [`hole${k}`, hole(h, k)])), heap: { at: THINGS.heap, set: show(heap) }, ring: { at: THINGS.ring_road, set: w => { rings.road.visible = w === 'road'; rings.pump.visible = w === 'pump'; } },
    halfpipe: item('halfpipe', [px, pz], { yaw: pyaw }), slate: { at: [sx, sz], set: what => { hung(what).set(what); stick.visible = !!what; } }, notea: item('notea', [nx, ny, nz], { yaw: nyaw, size: 1.35 }), clock: item('clock', [cx, cy, cz], { yaw: cyaw }),
    slips: item('slips', [slipsAt[0], y(slipsAt[0], slipsAt[1]) + THINGS.seat, slipsAt[1]], { yaw: 0.4 }), chairs: { at: THINGS.chairs[0], set: n => seats.forEach((c, i) => { c.visible = i < (n || 0); }) },
    bag: { at: THINGS.bag, set: show(bag) }, scraps: { at: THINGS.scraps, set: show(scraps), quick: true },
    ...(THINGS.busstop ? { busstop: { at: THINGS.busstop, set: when => items.show('busstop', { at: THINGS.busstop.slice(0, 2), yaw: THINGS.busstop[2], write: ['टेढ़ी पोखर', when === 'month' ? 'अगली बस: अगले महीने' : 'बस का समय: कभी भी'] }) } } : {}), // somebody corrects the sign when you stay another month
  }, shown = {}, eye = new T.Vector3(), solid = { slate: [{ x: sx, z: sz, r: 0.1 }], busstop: THINGS.busstop && [{ x: THINGS.busstop[0], z: THINGS.busstop[1], r: 0.12 }, { x: THINGS.bag[0], z: THINGS.bag[1], r: 0.4 }] /* the pole, and the stone to sit on */, chairs: THINGS.chairs.map(([x, z]) => ({ x, z, r: 0.27 })) };
  const unseen = ([x, z]) => { if (Math.hypot(x - you.pos.x, z - you.pos.z) > 14) return true; eye.set(x, y(x, z) + 0.5, z).project(camera); return eye.z > 1 || Math.abs(eye.x) > 1.15 || Math.abs(eye.y) > 1.3; };
  const block = (list, n) => list?.forEach((s, i) => { const k = folk.extra.indexOf(s); if (i < n && k < 0) folk.extra.push(s); else if (i >= n && k >= 0) folk.extra.splice(k, 1); });
  let first = true;
  return {
    shown, group, // shown: { name: how it is out now }, for the tests
    update(dt, { day, hour, choices, story, said }) { // story: the scene a chapter is showing right now, or null. said: somebody has begun to speak in it
      const want = leftBy(choices, { day, hour, story, said }); let changed = false; if (worst.filled.visible && worst.open.visible) { sink.k = Math.min(1, sink.k + dt / 1.6); worst.filled.scale.set(0.1 + 0.9 * sink.k, 1, 0.1 + 0.9 * sink.k); worst.open.position.y = -0.07 * sink.k; if (sink.k === 1) worst.open.visible = false; } else if (worst.open.visible) worst.open.position.y = 0; items.garlanded = !!want.garland; strays?.visit(want.goats ? THINGS.goats : null);
      for (const [name, s] of Object.entries(S)) { const w = want[name] || null; if (w === (shown[name] ?? null) || !(first || s.quick || unseen(s.at))) continue; shown[name] = w; s.set(w); block(solid[name], typeof w === 'number' ? w : w ? 1 : 0); changed = true; }
      first = false; if (changed) settle();
    },
    fresh() { first = true; }, // after a night, or a reload: everything is where it belongs at once
  };
}
