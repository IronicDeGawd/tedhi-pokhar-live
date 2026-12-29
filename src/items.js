// The things people hold and use: glass, bag, pot, balance, broom, stove and pan, plate, leaves. Built by world/items.py.
// Who holds what is read from their bodies after they have been posed, so a thing is always exactly in the hand.
import * as T from 'three';
import { ACTS, LOADS, broomTip, fillAt, tearAt } from './acts.js';
import { SPOTS } from './spots.js';

const V = (x, y, z) => new T.Vector3(x, y, z), DOWN = V(0, -1, 0), UP = V(0, 1, 0), clamp = T.MathUtils.clamp, smooth = T.MathUtils.smoothstep;
export const VEG = [['टमाटर', 20], ['आलू', 10], ['बैंगन', 15], ['भिंडी', 20], ['गाजर', 15], ['मूली', 10]]; // in the order of the baskets, with the price of half a kilo in rupees
export const grip = (A, side, out = 0.085, closes = true) => { if (side < 0 && A.palm) { if (closes) A.grasps = true; return A.b.rH.localToWorld(A.palm.at.clone()); } /* the right hand closes round what it holds */ const F = side > 0 ? A.b.lF : A.b.rF, H = side > 0 ? A.b.lH : A.b.rH, h = H.getWorldPosition(V(0, 0, 0)), f = F.getWorldPosition(V(0, 0, 0)); return h.addScaledVector(h.clone().sub(f).normalize(), out); }; // the middle of the palm, in the world

// Leaves fall at night in the panchayat yard, and by noon in front of the stall, which Girdhari has swept at six
export const leafTime = (spot, day, hour) => (spot === 'stall' ? day * 2 + (hour >= 13 ? 1 : 0) : day);

export function createItems({ scene, props, floor, folk, sounds, spray, you }) {
  const make = (name, near) => { const o = props.make(name, near && props.light(near[0], near[1]).multiplyScalar(1.3)); o.visible = false; o.rotation.order = 'YXZ'; scene.add(o); return o; }, put = (o, p, yaw = 0, tip = 0, roll = 0) => { o.position.copy(p); o.rotation.set(tip, yaw, roll); o.visible = true; return o; };
  const near = (p, reach) => Math.max(0, 1 - Math.hypot(p.x - you.pos.x, p.z - you.pos.z) / reach) ** 1.5;

  // ---- what you carry, and what Savitri Devi carries
  const bagOf = () => { const bag = make('bag'), veg = VEG.map((_, i) => { const o = props.make(`veg${i}`); o.position.y = -0.262; o.scale.set(1.25, 1.2, 0.72); o.visible = false; bag.add(o); return o; }); return { o: bag, fill(i) { veg.forEach((v, k) => { v.visible = k === i; }); } }; };
  const mine = bagOf(), hers = bagOf(), theirs = make('beam'), pans = [make('scalepan'), make('scalepan')], weight = make('weight'), heaps = VEG.map((_, i) => make(`veg${i}`)), glass = make('glass'), pot = props.pot(), brooms = [make('broom'), make('broom')]; pot.rotation.order = 'YXZ'; pot.visible = true; scene.add(pot); hers.fill(2);
  const water = new T.Mesh(new T.CircleGeometry(0.066, 20).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#6f8583', roughness: 0.05 })); water.position.y = 0.335; water.visible = false; pot.add(water);
  const note = new T.Mesh(new T.PlaneGeometry(0.15, 0.066), new T.MeshStandardMaterial({ color: '#b9a06c', roughness: 0.9, side: T.DoubleSide })); note.visible = false; note.rotation.order = 'YXZ'; note.castShadow = true; scene.add(note);
  const extra = Object.fromEntries(['hay', 'roti', 'thali', 'ladle'].map(n => [n, make(n)])), stone = new T.Mesh(new T.SphereGeometry(0.032, 12, 8).scale(1, 0.42, 0.85), new T.MeshStandardMaterial({ color: '#6f675c', roughness: 0.95 })); stone.visible = false; scene.add(stone);
  const rings = Array.from({ length: 6 }, () => { const m = new T.Mesh(new T.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#dfe6dc', transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.userData.age = 9; scene.add(m); return m; }); let ring = 0;
  const coin = new T.Mesh(new T.CylinderGeometry(0.017, 0.017, 0.004, 20).rotateX(Math.PI / 2 - 0.5), new T.MeshStandardMaterial({ color: '#c9c6bd', roughness: 0.3, metalness: 0.8 })); coin.visible = false; coin.castShadow = true; scene.add(coin); // the one the election was tossed with
  const halves = [-1, 1].map(s => { const m = new T.Mesh(new T.PlaneGeometry(0.11, 0.17), new T.MeshStandardMaterial({ color: '#d8d0ba', roughness: 0.95, side: T.DoubleSide })); m.geometry.translate(-0.055 * s, 0.03, 0); m.visible = false; m.castShadow = true; m.rotation.order = 'YXZ'; scene.add(m); return m; }); // a letter in two hands: right, left

  // ---- the stove in the courtyard. fire and food go from 0 to 1
  const C = SPOTS.chulha, stove = make('chulha', C.fire), flame = make('flame', C.fire), pan = make('pan', C.fire), sabzi = make('sabzi', C.fire), jar = make('pot', C.pot), base = floor(...C.fire) ?? floor(...C.at) ?? 0.05, TOP = 0.268, fire = { on: 0, food: 0, want: false, cooks: false };
  put(stove, V(C.fire[0], base, C.fire[1]), C.turn); put(jar, V(C.pot[0], floor(...C.pot) ?? base, C.pot[1]), 0.6); put(pan, V(C.fire[0], base + TOP, C.fire[1]), C.turn + 0.5); put(sabzi, V(C.fire[0], base + TOP, C.fire[1])); put(flame, V(C.fire[0], base, C.fire[1]), C.turn); flame.visible = sabzi.visible = false; flame.traverse(o => { o.castShadow = false; });

  // ---- dry leaves, and the heap they are swept into
  const heap = Object.fromEntries(Object.entries(SPOTS.sweeps).map(([name, S], n) => {
    const one = props.make('leaf', props.light(...S.at).multiplyScalar(1.3)).children[0], m = new T.InstancedMesh(one.geometry, one.material, S.leaves), list = Array.from({ length: S.leaves }, (_, i) => { const a = i * 2.4 + n, r = S.r * Math.sqrt((i + 0.5) / S.leaves), b = i * 1.9; return { x: S.at[0] + r * Math.sin(a), z: S.at[1] + r * Math.cos(a), yaw: a * 3.1, size: 0.8 + 0.5 * ((i * 0.37) % 1), hx: S.at[0] + Math.sin(S.yaw) * S.r * 1.15 + 0.16 * Math.sin(b), hz: S.at[1] + Math.cos(S.yaw) * S.r * 1.15 + 0.12 * Math.cos(b), up: 0.035 * ((i * 0.61) % 1) }; }).filter(l => floor(l.x, l.z) !== null);
    m.count = list.length; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return [name, { S, m, list, done: 0, time: null, drawn: -1 }];
  })), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = V(0, 0, 0), Z = V(1, 1, 1);
  function drawLeaves(h) { if (h.drawn === h.done) return; h.drawn = h.done; h.list.forEach((l, i) => { const k = smooth(h.done * 1.3 - 0.3 * (i / h.list.length), 0, 1), x = l.x + (l.hx - l.x) * k, z = l.z + (l.hz - l.z) * k; h.m.setMatrixAt(i, M.compose(P.set(x, (floor(x, z) ?? floor(...h.S.at)) + 0.006 + l.up * k, z), Q.setFromEuler(E.set(0.15 * Math.sin(i), l.yaw + 5 * k, 0.15 * Math.cos(i * 1.7))), Z.setScalar(l.size))); }); h.m.instanceMatrix.needsUpdate = true; }

  // ---- things of the story. Nothing of this is out until an event asks: items.show('clock', { at: [x, y, z], yaw }), items.hide('clock'). `write`: what is painted on a sign
  const SIGNS = { slate: { size: [0.385, 0.245], at: [0, -0.23, 0.0085], ink: '#e9e4d4', text: ['उधार बंद है', 'पिंटू का भी'] }, busstop: { size: [0.60, 0.38], at: [0.03, 2.28, 0.0405], ink: '#1d1405', text: ['टेढ़ी पोखर', 'बस का समय: कभी भी'] } }, STORY = ['halfpipe', 'clock', 'slips', 'slate', 'notea', 'busstop'], stock = {}; SIGNS.notea = { ...SIGNS.slate, text: ['चाय ख़त्म है', 'सिर्फ़ सचिव जी के लिए'] }; // a second slate, at the tea stall
  function sign(name, text = SIGNS[name].text) { const S = SIGNS[name], c = document.createElement('canvas'), W = c.width = 512, H = c.height = Math.round(512 * S.size[1] / S.size[0]), x = c.getContext('2d'); x.fillStyle = S.ink; x.textAlign = 'center'; x.textBaseline = 'middle'; text.forEach((s, i) => { let px = (i ? 0.17 : 0.34) * H; do x.font = `700 ${px}px Khand, Mukta, sans-serif`; while (x.measureText(s).width > W * 0.88 && (px *= 0.94)); x.fillText(s, W / 2, H * (text.length > 1 ? [0.38, 0.74][i] : 0.52)); }); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Mesh(new T.PlaneGeometry(...S.size), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(...S.at); m.receiveShadow = true; m.name = 'text'; return m; }
  const get = (name, at) => stock[name] ||= make(name === 'notea' ? 'slate' : name, at), basins = new Map(), purses = new Map(), own = (map, id, build) => { if (!map.has(id)) map.set(id, build()); return map.get(id); };
  function garland(m) { // on Mallika's horn, wherever she turns her head
    const { horn, bones } = m.person; if (horn) put(get('garland', [m.pos.x, m.pos.z]), bones.Head.o.localToWorld(horn.clone()), m.yaw + 0.5);
  }

  const sweeping = (A, broom) => { const h = grip(A, -1, 0.06), tip = A.root.localToWorld(broomTip(A.clock)), d = tip.sub(h).normalize(); broom.position.copy(h); broom.quaternion.setFromUnitVectors(DOWN, d); broom.visible = true; };
  function balance(A, w, kind) { // the beam hangs from the raised hand; the pan with the vegetables goes down until both sides are even
    const u = w?.u ?? (A.clock * 0.22) % 1, h = grip(A, -1, 0.05), yaw = A.root.rotation.y, full = u > 0.40, tilt = full ? 0.30 * Math.exp(-(u - 0.40) * 9) * Math.cos((u - 0.40) * 34) : -0.24 * smooth(u, 0, 0.1); put(theirs, h, yaw, 0, tilt); const c = Math.cos(yaw), s = Math.sin(yaw), off = Math.cos(tilt) * 0.235, dy = Math.sin(tilt) * 0.235;
    [1, -1].forEach((k, i) => put(pans[i], V(h.x + k * off * c, h.y - 0.095 + k * dy, h.z - k * off * s), yaw)); put(weight, pans[1].position.clone().add(V(0, -0.294, 0)), yaw); if (full && u < 0.985) put(heaps[kind], pans[0].position.clone().add(V(0, -0.296, 0)), yaw); else if (u > 0.13 && u <= 0.40) put(heaps[kind], grip(A, 1, 0.07), yaw).scale.setScalar(0.72);
  }

  const items = {
    mine, pot, water, glass, note, stone, extra, heaps, pan, fire, heap, put, sabzi, flame, base, top: TOP,
    carried: null, // 'tea', 'bag' or 'pot': what Nikhil has in his hands
    veg: -1, // which vegetable is in the bag, or -1
    bagAt: null, potAt: null, glassAt: null, // where a thing was put down: [x, z]
    selling: 0, // which basket the seller is showing right now
    ring(x, y, z) { const m = rings[ring = (ring + 1) % rings.length]; m.position.set(x, y + 0.01, z); m.userData.age = 0; },
    clean: name => heap[name].done >= 1,
    story: STORY, basins, garland: () => stock.garland, garlanded: false, // garlanded: Mallika has a wedding garland on one horn
    show(name, { at, yaw = 0, write } = {}) { if (!STORY.includes(name)) return null; const o = get(name, [at[0], at.at(-1)]), p = at.length > 2 ? V(...at) : V(at[0], floor(...at) ?? 0.05, at[1]); if (SIGNS[name] && (write || !o.getObjectByName('text'))) { const old = o.getObjectByName('text'); if (old) { o.remove(old); old.material.map.dispose(); old.material.dispose(); } o.add(sign(name, write)); } return put(o, p, yaw); }, // at: [x, z] on the ground, or [x, y, z]
    hide(name) { if (stock[name]) stock[name].visible = false; },
    update(t, dt, me) { // after everybody has their pose
      for (const o of [mine.o, hers.o, theirs, ...pans, weight, ...heaps, glass, note, coin, ...halves, stone, ...brooms, ...Object.values(extra), ...basins.values(), ...purses.values()]) o.visible = false; if (stock.garland) stock.garland.visible = false; { const m = items.garlanded && folk.all.get('mallika'); if (m?.out && m.person) garland(m); } for (const o of heaps) o.scale.setScalar(1);
      const A = me.actor, yaw = me.root.rotation.y, all = [...folk.all.values()], out = b => b.out && b.person?.actor; for (const B of [A, ...all.filter(out).map(b => b.person.actor)]) { const on = B.grasps || (B.on > 0.5 && (B.act === ACTS.pump || B.act === ACTS.ride)); B.fist += ((on ? 1 : 0) - B.fist) * Math.min(1, dt * 14); B.grasps = false; }
      // in your hands, or where you put them down
      if (A.load === LOADS.tea && A.loadOn > 0.5) { put(glass, grip(A, -1), yaw); if (A.palm) glass.quaternion.setFromUnitVectors(UP, A.palm.axis.clone().applyQuaternion(A.b.rH.getWorldQuaternion(new T.Quaternion())).normalize()); } else if (items.glassAt) put(glass, V(items.glassAt[0], (items.glassAt[2] ?? floor(items.glassAt[0], items.glassAt[1]) ?? 0.05) + 0.05, items.glassAt[1]));
      if (items.carried === 'bag') { mine.fill(items.veg); put(mine.o, grip(A, -1, 0.07), yaw + Math.PI / 2, 0.05 * Math.sin(A.phase) * A.gait); } else if (items.bagAt) { mine.fill(items.veg); put(mine.o, V(items.bagAt[0], (floor(...items.bagAt) ?? 0.05) + 0.50, items.bagAt[1]), 0.6); }
      if (items.carried === 'pot') { const p = A.b.lH.getWorldPosition(V(0, 0, 0)).add(A.b.rH.getWorldPosition(V(0, 0, 0))).multiplyScalar(0.5); p.y -= 0.198; p.x += 0.048 * Math.sin(yaw); p.z += 0.048 * Math.cos(yaw); put(pot, p, yaw, -0.05); } /* between both hands */ else { const p = items.potAt || SPOTS.pump.pot; put(pot, V(p[0], floor(p[0], p[1]) ?? 0.05, p[1])); if (!items.potAt && folk.all.get('suman')?.place === 'pump_fix' && folk.all.get('suman').out) pot.visible = false; }
      // in theirs
      for (const b of all) { if (!out(b)) continue; const B = b.person.actor;
        if (b.bag && B.loadOn > 0.5) put(hers.o, grip(B, -1, 0.07), b.yaw + Math.PI / 2, 0.05 * Math.sin(B.phase) * B.gait); if (B.on > 0.6 && B.act === ACTS.weigh) balance(B, B.with, b.act ? items.selling : Math.floor(B.clock * 0.22) % 6);
        if (B.on > 0.6 && B.act === ACTS.sell && Math.sin(((B.clock * 0.33 + (B.with || 0)) % 1) * Math.PI) > 0.55) { const n = Math.floor(B.clock * 0.33 + (B.with || 0)) % 3; put(heaps[[3, 0, 3][n]], grip(B, -1, 0.07), b.yaw).scale.setScalar(0.45); }
        if (B.on > 0.6 && B.act === ACTS.choose && (B.clock * 0.24) % 1 > 0.15 && (B.clock * 0.24) % 1 < 0.85) put(heaps[2], grip(B, -1, 0.07), b.yaw).scale.setScalar(0.45);
        if (B.on > 0.6 && B.act === ACTS.fill) { const o = own(basins, b.id, () => { const g = make('tasla', [b.pos.x, b.pos.z]), e = props.make('earth'); g.add(e); g.userData.earth = e; return g; }), f = fillAt(B.clock, B.with), p = grip(B, -1).add(B.b.lH.getWorldPosition(V(0, 0, 0))).multiplyScalar(0.5); put(o, p, b.yaw, 1.25 * f.tip); o.userData.earth.visible = f.full; if (f.tip > 0.5 && f.full) spray.dust(b.pos.x + 0.62 * Math.sin(b.yaw), b.pos.y, b.pos.z + 0.62 * Math.cos(b.yaw), 1); }
        if (B.on > 0.6 && B.act === ACTS.pay && b.doing === 'pay_coin') put(coin, grip(B, -1), b.yaw); else if (B.on > 0.6 && B.act === ACTS.pay) { const o = own(purses, b.id, () => { const m = note.clone(); scene.add(m); return m; }); put(o, grip(B, -1), b.yaw + 0.3, 0.15); }
        if (b.arrived && b.doing === 'wade' && (!b.dip || b.wet === 1) && Math.random() < dt * 1.2 && spray.water) { const s = Math.random() < 0.5 ? 1 : -1, a = b.yaw, x = b.pos.x + b.shift.x + 0.5 * Math.sin(a) + 0.25 * s * Math.cos(a), z = b.pos.z + b.shift.z + 0.5 * Math.cos(a) - 0.25 * s * Math.sin(a); spray.water(x, SPOTS.pond.water + 0.03, z, 3); items.ring(x, SPOTS.pond.water, z); } if (b.dip && b.wet > 0.35 && b.wet < 1 && Math.random() < dt * 5) { spray.water(b.pos.x + b.shift.x, SPOTS.pond.water + 0.03, b.pos.z + b.shift.z, 4); items.ring(b.pos.x + b.shift.x, SPOTS.pond.water, b.pos.z + b.shift.z); }
        if (B.on > 0.5 && B.act === ACTS.sweep) { sweeping(B, brooms[0]); const h = heap[Object.keys(heap).find(k => b.place === `sweep_${k}`)]; if (h) { h.done = Math.min(1, h.done + dt / 9); if (Math.abs(Math.sin(B.clock * 2.6)) < 0.05) sounds.swish(near(b.pos, 9)); } } }
      if (A.act === ACTS.sweep && A.on > 0.4) sweeping(A, brooms[1]); if (A.act === ACTS.pay && A.on > 0.6) put(note, grip(A, -1), yaw + 0.3, 0.15); if (A.act === ACTS.tear && A.on > 0.6) { const u = tearAt(A.clock); put(halves[0], grip(A, -1), yaw, -0.25, 0.35 * u); put(halves[1], grip(A, 1), yaw, -0.25, -0.35 * u); }
      // the fire: whoever sits in front of it lights it, and it burns down by itself
      const cook = all.find(b => out(b) && b.arrived && b.doing === 'cook' && b.person.actor.act === ACTS.cook); fire.cooks = !!cook; const burns = !!cook || fire.want; fire.on += ((burns ? 1 : 0) - fire.on) * Math.min(1, dt * (burns ? 0.9 : 0.35)); if (cook) { fire.food = Math.min(1, fire.food + dt / 6); if (cook.person.actor.on > 0.6) put(extra.ladle, grip(cook.person.actor, -1, 0.05), cook.yaw); } else if (!fire.want && fire.on < 0.3) fire.food = Math.max(0, fire.food - dt);
      flame.visible = fire.on > 0.04; flame.scale.set(0.8 + 0.25 * Math.sin(t * 11), fire.on * (0.85 + 0.22 * Math.sin(t * 17) + 0.14 * Math.sin(t * 29 + 1)), 0.8 + 0.25 * Math.cos(t * 13)); flame.rotation.y = C.turn + 0.2 * Math.sin(t * 7); sabzi.visible = fire.food > 0.02; sabzi.scale.set(0.35 + 0.65 * fire.food, 0.6 + 0.4 * fire.food, 0.35 + 0.65 * fire.food); if (fire.on > 0.25 && Math.random() < dt * 5 * fire.on) spray.smoke(C.fire[0], base + 0.42, C.fire[1]); sounds.fry(fire.on * near({ x: C.fire[0], z: C.fire[1] }, 7));
      // leaves
      for (const [name, h] of Object.entries(heap)) { const now = leafTime(name, folk.day, folk.hour), g = folk.all.get('girdhari'); if (h.time !== now) { h.time = now; h.done = 0; } if (name === 'stall' && folk.hour >= 6.7 && folk.hour < 13 && h.done < 1 && g?.place !== 'sweep_stall') h.done = 1; h.m.visible = Math.hypot(h.S.at[0] - you.pos.x, h.S.at[1] - you.pos.z) < 26; if (h.m.visible) drawLeaves(h); }
      for (const m of rings) { const a = (m.userData.age += dt) / 1.6; m.visible = a < 1; if (a < 1) { m.scale.setScalar(0.06 + 0.75 * a); m.material.opacity = 0.42 * (1 - a) ** 1.5; } }
    },
  };
  return items;
}
