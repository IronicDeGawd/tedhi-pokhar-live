// Using the things in the village: sit, buy vegetables, drink tea, carry water, cook, ring the bell, feed the animals, sweep. The rules are in specs/interaction.md, every position in spots.js.
// Each action is written as a small script that goes on frame by frame (`yield` waits for the next frame and gives back the seconds that passed). Its `finally` puts everything back, however it ends.
import * as T from 'three';
import { ACTS, LOADS } from './acts.js';
import { SPOTS } from './spots.js';
import { VEG, grip } from './items.js';
import { notices } from './notices.js';
import { noTea } from './story.js';

const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), gap = (a, b, x, z) => Math.hypot(a - x, b - z), soft = k => k * k * (3 - 2 * k), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), $ = id => document.getElementById(id);
export const DAILY = 100, TEA = 10, SIPS = 6, BUY = ['tomato', 'potato', 'aubergine', 'okra', 'carrot', 'radish']; // rupees every morning, the price of a glass, sips in a glass, and the names of the lines he says for each basket
export const topUp = purse => Math.max(DAILY, purse); // every morning the purse is full again; what you had left over stays

// you: { pos, yaw, vel } with yaw and vel writable. wants(): the player is pushing to walk. free(): the story is not talking. calm(): nothing is happening that needs everybody. now(): what happened() in converse.js needs
export function createInteract({ floor, folk, chairs, items, sounds, spray, water, places, strays, me, you, pal, game, chatter, free, calm, wants, now }) {
  const A = me.actor, pos = you.pos, told = new Set(), leads = new Map(), doEl = $('do'), purseEl = $('purse'), boardEl = $('board'); let cur = null, offer = null, look = 0, act = null, goal = 0, draw = null, day = folk.day, shown = 0, veg = 0, first = true, gift = false, owed = 0, sips = 0, nextSip = 0, sipT = -1;
  const far = (x, z) => gap(pos.x, pos.z, x, z), person = id => { const b = folk.all.get(id); return b?.out && b.person?.actor ? b : null; }, busyWith = b => !b.act && !b.script && !b.held && !b.riding && b.speed < 0.2;
  const solid = () => [...chairs.blocks, ...folk.extra], clear = ([x, z], who = 0.45) => floor(x, z) !== null && solid().every(b => gap(x, z, b.x, b.z) > b.r + 0.1) && [...folk.all.values()].every(b => !b.out || gap(x, z, b.pos.x, b.pos.z) > who);
  const local = (p, root = me.root) => { const c = Math.cos(root.rotation.y), s = Math.sin(root.rotation.y), x = p.x - root.position.x, z = p.z - root.position.z; return [x * c - z * s, p.y - root.position.y, x * s + z * c]; }, ahead = (d, side = 0) => [pos.x + Math.sin(you.yaw) * d + Math.cos(you.yaw) * side, pos.z + Math.cos(you.yaw) * d - Math.sin(you.yaw) * side];
  const purse = () => game.save.purse ?? DAILY, pay = n => { game.save.purse = purse() - n; shown = 5; game.keep(); };
  function tell(name, again = false) { // whoever is near says something, the first time or every time
    const l = chatter.talk.scenes[name]; if (!l || (!again && told.has(name)) || chatter.telling || !free()) return false; const who = l[0][0], p = who === 'pintu' ? (game.joined ? pal.pos : null) : person(who)?.pos; if (!p || far(p.x, p.z) > 9) return false; told.add(name); chatter.scene(name); return true;
  }

  // ---- pieces of a script
  function* wait(s) { while (s > 0) s -= yield; }
  function* over(s, f) { for (let u = 0; u < s;) { u += yield; f(Math.min(1, u / s), u); } }
  function line([ax, az], [bx, bz]) { const n = Math.ceil(gap(ax, az, bx, bz) / 0.12); let y = floor(ax, az); for (let i = 1; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, h = floor(x, z); if (h === null || (y !== null && Math.abs(h - y) > 0.36) || (i < n && solid().some(b => gap(x, z, b.x, b.z) < b.r + 0.12))) return false; y = h; } return true; }
  function wayTo(from, to) { if (line(from, to)) return [to]; const r = folk.route('raju', ...from, ...to, true), e = r.path.at(-1) || from; return gap(...e, ...to) < 0.9 ? [...r.path, to] : null; } // straight if nothing is in between, otherwise round it
  function* go(points, v = 1.4, leave = false) { for (const [x, z] of points) for (let late = 0; far(x, z) > 0.03 && late < 6 && !(leave && cur.stopping);) { const dt = yield, d = far(x, z), s = Math.min(d, dt * Math.min(v, 0.5 + d * 3)); late += dt; if (d > 0.05) you.yaw += turn(you.yaw, Math.atan2(x - pos.x, z - pos.z)) * Math.min(1, dt * 10); pos.x += (x - pos.x) / d * s; pos.z += (z - pos.z) / d * s; pos.y += ((floor(pos.x, pos.z) ?? pos.y) - pos.y) * Math.min(1, dt * 12); you.vel = s / dt; } you.vel = 0; }
  function* walk(to) { const way = wayTo([pos.x, pos.z], to); if (!way) return false; yield* go(way, 1.4, true); return !cur.stopping; } // on the way there you can always change your mind
  function* face(yaw) { for (let d; Math.abs(d = turn(you.yaw, yaw)) > 0.05;) { const dt = yield; you.yaw += Math.sign(d) * Math.min(Math.abs(d), dt * 5); you.vel = Math.abs(d) > 0.3 ? 0.4 : 0; } you.vel = 0; }
  const faceTo = p => face(Math.atan2(p.x - pos.x, p.z - pos.z));
  function* pose(name, w) { if (A.act && A.act !== ACTS[name]) { goal = 0; while (A.on > 0.05) yield; } act = A.act = ACTS[name]; A.with = w; goal = 1; } // the body fades out of one movement before it begins another
  function* rest() { goal = 0; while (A.on > 0.05) yield; }
  function* lead(b, name, w) { if (b.act && b.act !== name) { leads.set(b, 0); while (b.on > 0.05) yield; } b.on = b.act ? b.on : 0; b.act = name; b.with = w; leads.set(b, 1); while (b.on < 0.95) yield; } // a villager does this with you
  const let_ = b => { if (leads.has(b)) leads.set(b, 0); }, hail = id => { folk.hail = id; }, unhail = id => { if (folk.hail === id) folk.hail = null; };
  const beside = ([x, z], r) => { let best = null, d0 = 9; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, p = [x + Math.sin(a) * r, z + Math.cos(a) * r], d = far(...p); if (d < d0 && clear(p, 0.3) && wayTo([pos.x, pos.z], p)) { best = p; d0 = d; } } return best; }; // the nearest ground beside something
  const between = (o, [a, sa, oa], [b, sb, ob], k, yaw, y = 0) => { const p = grip(a, sa, oa, k < 0.95).lerp(grip(b, sb, ob, k > 0.05), k); p.y += y; return items.put(o, p, yaw); }; // from one hand into another: [actor, side, how far out in the palm]

  // ---- what you carry
  const take = (what, now_ = false) => { items.carried = what; A.carry(what ? LOADS[what] : null, now_); if (what !== 'tea') { A.sip = 0; sipT = -1; } };
  const HUG = [[-0.13, 0.92, 0.24], [0.148, 0.89, 0.17]], LOW = [[-0.14, 0.22, 0.40], [0.16, 0.20, 0.36]]; // both wrists round a pot: in your arms, and on the ground
  function* down() { // whatever is in your hands goes on the ground
    const what = items.carried; if (!what) return; const w = { low: 0 }, pot = what === 'pot'; if (pot) [w.r, w.l] = HUG; yield* pose('use', w); yield* over(pot ? 0.65 : 0.45, k => { w.low = soft(k); if (pot) { w.r = mix(HUG[0], LOW[0], w.low); w.l = mix(HUG[1], LOW[1], w.low); } }); const p = [pot ? ahead(0.43) : ahead(0.42, -0.1), ahead(0.3, 0.3), ahead(0.3, -0.3), [pos.x, pos.z]].find(q => floor(...q) !== null); if (what === 'tea') items.glassAt = p; else items[`${what}At`] = p; sounds.set(1); take(null); yield* over(0.4, k => { w.low = 1 - soft(k); }); yield* rest();
  }
  function* lift(what) { const at = items[`${what}At`] || SPOTS.pump.pot, p = beside(at, what === 'pot' ? 0.43 : 0.48); if (!p || !(yield* walk(p))) return false; yield* face(Math.atan2(at[0] - pos.x, at[1] - pos.z)); const pot = what === 'pot', w = { low: 0, r: pot ? LOW[0] : [-0.14, 0.42, 0.40], l: pot ? LOW[1] : null }; yield* pose('use', w); yield* over(0.5, k => { w.low = soft(k); }); take(what); items[`${what}At`] = null; yield* over(pot ? 0.8 : 0.5, k => { w.low = 1 - soft(k); if (pot) { w.r = mix(LOW[0], HUG[0], soft(k)); w.l = mix(LOW[1], HUG[1], soft(k)); } else if (k > 0.3) goal = 0; }); yield* rest(); return true; }

  // ---- everything that can be done
  function* seat(S, name) {
    let down_ = false; const up = [...S.up], base = floor(...up) ?? pos.y, h = Math.min(0.45, S.top - base), start = S.via || up, two = S.two && game.joined && !(S.shared && folk.all.get(S.shared.split('_')[1])?.sit > 0) && clear(S.two.up) ? S.two : null, set = (f, k) => { pos.set(f[0] + (S.at[0] - f[0]) * k, base + (S.top - h - base) * k, f[1] + (S.at[1] - f[1]) * k); };
    try {
      if (!(yield* walk(up))) return; down_ = true; if (S.via) { yield* go([S.via], 1.4, true); if (cur.stopping) { yield* go([up]); down_ = false; return; } } if (two) { const way = wayTo([pal.pos.x, pal.pos.z], two.up); if (way) { pal.beside({ ...two, path: way }); if (S.shared) folk.taken.add(S.shared); } }
      yield* face(S.yaw); A.sit(h); yield* over(0.62, k => set(start, soft(k))); if (name === 'desk' || name === 'peepal') { for (let u = 0; u < 1.2 && !cur.stopping;) u += yield; if (!cur.stopping) tell(name); }
      while (!cur.stopping) yield; A.stand(); pal.beside(null); yield* over(0.55, k => set(start, 1 - soft(k))); if (S.via) yield* go([up]); down_ = false;
    } finally { if (down_) { A.stand(true); pos.set(up[0], base, up[1]); } if (cur?.hard) pal.leave(); else pal.beside(null); if (S.shared) folk.taken.delete(S.shared); }
  }
  function* buy() {
    const b = person('phool'), i = veg, [, price] = VEG[i], B = b.person.actor, C = SPOTS.cart; let sent = false;
    try {
      if (!(yield* walk(C.at))) return; hail('phool'); yield* faceTo(b.pos); if (purse() < price) { tell('buy_poor', true); yield* pose('use', { nod: 0.25 }); yield* wait(1.6); return; }
      const w = { u: 0 }, show = { r: [-0.16, 1.16, 0.50], bend: 0.12, nod: 0.12 }; items.selling = i; yield* pose('use', show); tell(`buy_${BUY[i]}`, true); goal = 0; yield* lead(b, 'weigh', w); let rang = false; yield* over(4.4, k => { w.u = k; if (k > 0.41 && !rang) { rang = true; sounds.clink(1); } });
      const his = { r: [-0.10, 1.12, 0.40], l: [0.12, 1.06, 0.40], bend: 0.10 }, mine = { r: [-0.12, 1.08, 0.36], l: [0.14, 1.08, 0.36], bend: 0.05 }; yield* lead(b, 'use', his); yield* pose('use', mine); let bag = 0, note = 0; draw = () => { items.mine.fill(i); between(items.mine.o, [B, -1], [A, -1], bag, b.yaw + Math.PI / 2); if (note < 1) between(items.note, [A, 1, 0.12], [B, 1, 0.12], note, you.yaw, 0.02); };
      yield* over(0.6, k => { const s = soft(k); mine.l = mix([0.14, 1.08, 0.36], [0.10, 1.14, 0.62], s); his.l = mix([0.12, 1.06, 0.40], [0.10, 1.14, 0.62], s); mine.bend = his.bend = 0.10 + 0.34 * s; }); yield* over(0.3, k => { note = soft(k); }); pay(price); sounds.coins(1); sent = true;
      yield* over(0.6, k => { const s = soft(k); his.l = mix([0.10, 1.14, 0.62], [0.12, 1.06, 0.30], s); mine.l = mix([0.10, 1.14, 0.62], [0.14, 1.06, 0.30], s); his.r = mix([-0.10, 1.12, 0.40], [-0.08, 1.16, 0.64], s); mine.r = mix([-0.12, 1.08, 0.36], [-0.08, 1.16, 0.62], s); }); yield* over(0.3, k => { bag = soft(k); });
      items.veg = i; items.bagAt = null; veg = (i + 1) % VEG.length; draw = null; take('bag', true); sounds.rustle(1); yield* over(0.4, k => { mine.bend = his.bend = 0.44 * (1 - k); }); yield* rest(); sent = false;
    } finally { let_(b); unhail('phool'); if (sent) { items.veg = i; items.bagAt = null; take('bag'); veg = (i + 1) % VEG.length; } } // paid for is paid for, even if you walk off
  }
  function* tea() {
    const b = person('girdhari'), B = b.person.actor; let k0 = 0; try {
      const d = far(b.pos.x, b.pos.z); if (d > 1.35) { const p = beside([b.pos.x, b.pos.z], 1.25); if (p) yield* walk(p); } hail('girdhari'); yield* faceTo(b.pos); const free_ = first || gift, line_ = gift && !first ? `tea_${gift}` : first ? 'tea_first' : purse() >= TEA ? 'tea_more' : 'tea_credit'; yield* wait(1.1);
      const his = { r: [-0.10, 1.10, 0.36], bend: 0.04 }, mine = { r: [-0.12, 1.06, 0.34], bend: 0.02 }; yield* lead(b, 'use', his); draw = () => between(items.glass, [B, -1], [A, -1], k0, you.yaw); tell(line_, true); yield* pose('use', mine);
      yield* over(0.7, k => { const s = soft(k); his.r = mix([-0.10, 1.10, 0.36], [-0.04, 1.14, 0.58], s); mine.r = mix([-0.12, 1.06, 0.34], [-0.04, 1.10, 0.56], s); his.bend = mine.bend = 0.30 * s; }); yield* over(0.25, k => { k0 = soft(k); }); draw = null; take('tea', true); sips = SIPS; nextSip = 2.5; if (!free_) { if (purse() >= TEA) { pay(TEA); sounds.coins(1); } else owed += TEA; } if (first) first = false; else gift = false; yield* rest();
    } finally { let_(b); unhail('girdhari'); }
  }
  function* pump() {
    const S = SPOTS.pump; let fill = 0, dry = 0; try {
      items.potAt = null; if (!(yield* walk(S.at))) return; yield* face(S.yaw); water.mine = true; const at = { x: 0, y: 1, z: 0.4 }, hand = () => { [at.x, at.y, at.z] = local(folk.lever.at); }; hand(); yield* pose('pump', at);
      while (fill < 1 && dry < 4.5) { const dt = yield; hand(); fill += dt * water.flow / 3.2; dry = water.flow > 0.08 ? 0 : dry + dt; } water.mine = false; yield* rest(); if (fill < 1) { tell('pump_nothing', true); return; }
      items.water.visible = true; tell('pump_full'); if (yield* lift('pot')) return;
    } finally { water.mine = false; if (fill < 1) items.water.visible = false; }
  }
  function* pour() {
    const S = SPOTS.drum; if (!(yield* walk(S.at))) return; yield* face(S.yaw); const w = { r: [-0.17, 1.02, 0.36], l: [0.17, 0.96, 0.36], bend: 0 }; yield* pose('use', w); let tip = 0; const mouth = new T.Vector3(...S.mouth);
    draw = () => { const p = me.root.localToWorld(new T.Vector3(0, 1.0 + 0.10 * tip, 0.42)); p.y -= 0.18 * Math.cos(tip * 1.75); p.addScaledVector(new T.Vector3(Math.sin(you.yaw), 0, Math.cos(you.yaw)), -0.18 * Math.sin(tip * 1.75)); items.put(items.pot, p, you.yaw, 1.75 * tip); if (tip > 0.55) { spray.water(mouth.x, mouth.y + 0.05, mouth.z, 1); sounds.pour(0.8); } };
    yield* over(0.7, k => { tip = soft(k); w.r = mix([-0.17, 1.02, 0.36], [-0.17, 1.16, 0.44], tip); w.l = mix([0.17, 0.96, 0.36], [0.17, 1.10, 0.44], tip); w.bend = 0.15 * tip; }); yield* wait(1.9); items.water.visible = false; gift = 'water'; yield* over(0.6, k => { tip = 1 - soft(k); w.bend = 0.15 * tip; }); draw = null; sounds.pour(0); yield* rest(); if (!tell('drum', true)) tell('drum_pintu'); yield* down();
  }
  function* cook() {
    const S = SPOTS.chulha, F = items.fire; let ladle = false, eats = false; try {
      if (!(yield* walk(S.at))) return; yield* face(S.yaw); items.bagAt = ahead(0.05, -0.52); if (floor(...items.bagAt) === null) items.bagAt = [pos.x, pos.z]; take(null); const w = { still: true }; yield* pose('cook', w); draw = () => { if (ladle) items.put(items.extra.ladle, grip(A, -1, 0.05), you.yaw); if (eats) items.put(items.extra.thali, grip(A, 1, 0.10).add(new T.Vector3(0, 0.03, 0)), you.yaw); };
      yield* wait(0.7); sounds.match(1); F.want = true; yield* wait(1.3); sounds.rustle(1); yield* over(1.6, k => { F.food = Math.max(F.food, k); }); ladle = true; w.still = false; yield* wait(6); ladle = false; items.veg = -1; items.bagAt = null; F.want = false; sounds.clink(1); yield* pose('eat', { low: 1 }); eats = true; F.food = 0; yield* over(6, (k, u) => { if (Math.floor(u / 1.2) !== Math.floor((u - 0.017) / 1.2)) sounds.munch(1); }); if (!tell('cooked')) tell('cooked_pintu'); eats = false; yield* rest();
    } finally { F.want = false; }
  }
  function* roti() {
    const S = SPOTS.chulha, b = person('savitri'), B = b.person.actor; let k0 = 0, eats = false; try {
      if (!(yield* walk(S.guest))) return; yield* faceTo(b.pos); items.fire.want = true; const his = { low: 1, r: [-0.12, 0.62, 0.34], nod: 0.1 }, w = { low: 0, r: [-0.12, 0.66, 0.30] }; yield* pose('use', w); yield* over(0.5, k => { w.low = soft(k); }); hail('savitri'); yield* wait(0.5); yield* lead(b, 'use', his); draw = () => { if (eats) items.put(items.extra.roti, grip(A, 1, 0.10).add(new T.Vector3(0, 0.02, 0)), you.yaw); else between(items.extra.roti, [B, -1], [A, -1], k0, you.yaw, 0.02); }; tell('roti', true);
      yield* over(0.7, k => { const s = soft(k); his.r = mix([-0.12, 0.62, 0.34], [-0.04, 0.66, 0.54], s); w.r = mix([-0.12, 0.66, 0.30], [-0.04, 0.68, 0.50], s); }); yield* over(0.3, k => { k0 = soft(k); }); let_(b); unhail('savitri'); yield* over(0.4, k => { w.r = mix([-0.04, 0.68, 0.50], [-0.10, 0.70, 0.30], soft(k)); }); yield* pose('eat', { low: 1, roti: true }); eats = true; yield* over(5, (k, u) => { if (Math.floor(u / 1.2) !== Math.floor((u - 0.017) / 1.2)) sounds.munch(1); }); draw = null; yield* rest();
    } finally { let_(b); unhail('savitri'); items.fire.want = false; }
  }
  function* bell() {
    const S = SPOTS.bell; let in_ = false; try {
      if (!(yield* walk(S.at))) return; yield* face(S.yaw); in_ = true; yield* go([S.in], 0.9, true); yield* face(S.yaw); if (cur.stopping) { yield* go([S.at]); return; } const rope = local(places.bell.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, -0.46, 0))), top = [Math.max(-0.2, Math.min(0.12, rope[0])), Math.min(rope[1], A.top + 0.18), Math.min(rope[2] - 0.05, 0.42)], w = { r: [-0.2, 1.1, 0.25], nod: 0 }; yield* pose('use', w); yield* over(0.6, k => { w.r = mix([-0.2, 1.1, 0.25], top, soft(k)); w.nod = -0.22 * k; }); places.ring(); yield* over(0.22, k => { w.r = mix(top, [top[0], top[1] - 0.09, top[2]], soft(k)); }); yield* over(0.7, k => { w.r = mix([top[0], top[1] - 0.09, top[2]], [-0.03, A.top * 0.77, 0.20], soft(k)); w.nod = -0.22 + 0.42 * k; w.l = k > 0.35 ? [0.03, A.top * 0.77, 0.20] : null; }); tell('bell'); yield* wait(1.2); yield* rest(); yield* go([S.at], 0.9);
    } finally { if (in_) pos.set(S.at[0], floor(...S.at) ?? pos.y, S.at[1]); }
  }
  const noseOf = b => [b.pos.x + Math.sin(b.yaw) * 1.55, b.pos.z + Math.cos(b.yaw) * 1.55];
  function* mallika() {
    const b = folk.all.get('mallika'); b.held = true; try {
      const n = noseOf(b), p = [0, 0.5, -0.5, 0.9, -0.9].map(a => [n[0] + Math.sin(b.yaw + a) * 0.62, n[1] + Math.cos(b.yaw + a) * 0.62]).find(q => clear(q, 0.3) && wayTo([pos.x, pos.z], q)); if (!p || !(yield* walk(p))) return; yield* face(Math.atan2(n[0] - pos.x, n[1] - pos.z)); b.nod = 0.28; let left = 1; const w = { r: [-0.08, 0.98, 0.34], bend: 0.10 }; yield* pose('use', w); draw = () => { if (left > 0.05) items.put(items.extra.hay, grip(A, -1, 0.07), you.yaw).scale.setScalar(left); };
      yield* over(0.7, k => { w.r = mix([-0.08, 0.98, 0.34], [-0.04, 1.00, 0.52], soft(k)); w.bend = 0.10 + 0.15 * k; }); sounds.rustle(1); yield* over(4.5, (k, u) => { left = 1 - 0.95 * k; if (Math.floor(u / 1.5) !== Math.floor((u - 0.017) / 1.5)) sounds.munch(1); }); if (!tell('mallika_shivnath')) tell('mallika_pintu'); for (let u = 0; !cur.stopping && u < 40;) { u += yield; w.r = [-0.04, 1.06 + 0.07 * Math.sin(u * 2.1), 0.53 - 0.03 * Math.sin(u * 2.1)]; }
    } finally { b.held = false; b.nod = null; items.extra.hay.scale.setScalar(1); }
  }
  function* moti() {
    const d = strays.all.find(b => b.model === 'dog'); try { const p = beside([d.pos.x, d.pos.z], 0.74); if (!p || !(yield* walk(p))) return; strays.pet(true); yield* faceTo(d.pos); const w = { low: 0, r: [-0.05, 0.62, 0.34], l: [0.22, 0.50, 0.28], nod: 0.15 }; yield* pose('use', w); yield* over(0.5, k => { w.low = soft(k); }); let said = false; for (let u = 0; !cur.stopping && u < 60;) { u += yield; w.r = [-0.03 + 0.05 * Math.sin(u * 1.3), 0.55 + 0.035 * Math.sin(u * 3.4), 0.44 + 0.06 * Math.sin(u * 3.4 + 1)]; if (u > 2.5 && !said && strays.met) said = tell('moti'); } yield* over(0.3, k => { w.low = 1 - k; }); yield* rest(); } finally { strays.pet(false); }
  }
  function* hens() {
    const S = SPOTS.hens, L = strays.all.filter(b => b.model === 'hen'); if (!(yield* walk(S.at))) return; const cx = L.reduce((s, b) => s + b.pos.x, 0) / L.length, cz = L.reduce((s, b) => s + b.pos.z, 0) / L.length; if (far(cx, cz) > 0.4) yield* face(Math.atan2(cx - pos.x, cz - pos.z)); const w = { r: [-0.12, 0.98, 0.22] }; yield* pose('use', w);
    yield* over(0.4, k => { w.r = mix([-0.12, 0.98, 0.22], [-0.38, 0.98, 0.05], soft(k)); }); yield* over(0.26, k => { w.r = mix([-0.38, 0.98, 0.05], [0.04, 1.06, 0.52], soft(k)); w.bend = 0.2 * k; }); const h = grip(A, -1), at = [ahead(1.25), ahead(0.9)].find(p => floor(...p) !== null) || [pos.x, pos.z]; spray.grain(h.x, h.y, h.z, Math.sin(you.yaw), Math.cos(you.yaw)); sounds.rustle(1); strays.feed(...at); yield* over(0.4, k => { w.bend = 0.2 * (1 - k); }); yield* rest(); yield* wait(3); tell('hens'); yield* wait(2);
  }
  function* pond() {
    const S = SPOTS.pond; if (!(yield* walk(S.at))) return; yield* face(S.yaw); const w = { r: [-0.18, 0.95, 0.20] }; yield* pose('use', w); draw = () => { const p = grip(A, -1, 0.09); items.stone.position.copy(p); items.stone.visible = true; }; yield* over(0.5, k => { w.r = mix([-0.18, 0.95, 0.20], [-0.52, 0.92, -0.16], soft(k)); w.side = -0.15 * k; }); yield* over(0.2, k => { w.r = mix([-0.52, 0.92, -0.16], [0.06, 0.98, 0.52], soft(k)); w.bend = 0.22 * k; });
    let from = grip(A, -1, 0.1), fly = from.clone(); draw = () => { items.stone.position.copy(fly); items.stone.visible = true; }; goal = 0; for (const [i, [x, z]] of S.skips.entries()) { const to = new T.Vector3(x, S.water, z), high = i ? 0.30 / i : 0.12, a = from; yield* over(i ? 0.34 - 0.05 * i : 0.42, k => { fly.lerpVectors(a, to, k); fly.y += high * Math.sin(Math.PI * k); }); from = to; items.ring(x, S.water, z); sounds.plop(Math.max(0.3, 1 - i * 0.2), 1 + 0.15 * i); if (i < 3) spray.water(x, S.water + 0.03, z, 5); } draw = null; tell('pond'); yield* wait(1.4);
  }
  function* board() { // read for as long as you like
    const S = SPOTS.board; try { if (!(yield* walk(S.at))) return; yield* face(S.yaw); yield* pose('use', { nod: -0.05, l: null }); boardEl.replaceChildren(...['h3', ...notices(now()).map(() => 'p')].map((tag, i) => { const e = document.createElement(tag); e.textContent = i ? notices(now())[i - 1] : 'ग्राम पंचायत, टेढ़ी पोखर'; return e; })); boardEl.hidden = false; yield* wait(1.5); tell('board'); while (!cur.stopping) yield; } finally { boardEl.hidden = true; }
  }
  function* sweep(name) {
    const S = SPOTS.sweeps[name], h = items.heap[name]; if (!(yield* walk(S.at))) return; yield* face(S.yaw); yield* pose('sweep'); let last = 0; for (let u = 0; !cur.stopping && h.done < 1;) { const dt = yield; u += dt; h.done = Math.min(1, h.done + dt / 9); you.yaw = S.yaw + 0.55 * Math.sin(u * 0.7); const s = Math.sign(Math.cos(A.clock * 2.6)); if (s !== last) { last = s; sounds.swish(1); const p = ahead(0.95); spray.dust(p[0], floor(...p) ?? pos.y, p[1], 1); } } yield* rest(); if (h.done >= 1) { if (name === 'stall') { gift = 'sweep'; if (!tell('sweep_stall', true)) tell('sweep_done'); } else tell('sweep_done'); }
  }

  const tea_ = () => { const b = person('girdhari'); return b && b.arrived && busyWith(b) && b.doing === 'make_tea' && folk.water !== 'dry' && !noTea(now().day, now().choices) ? b : null; }, seller = () => { const b = person('phool'); return b && b.arrived && b.doing === 'sell' && busyWith(b) && b.pos.x > 1.6 ? b : null; }, cooks = () => { const b = person('savitri'); return b && b.arrived && b.doing === 'cook' && busyWith(b) ? b : null; }, stays = 'उठिए', ends = 'बस';
  const O = [ // say: the button. at: where it is. reach: from how far, metres. keeps: what may stay in your hands meanwhile. soft: when you stop, the script finishes by itself (standing up, stepping back)
    ...Object.entries(SPOTS.seats).map(([id, S]) => ({ id, say: S.say, stop: stays, at: () => [(S.up[0] + S.at[0]) / 2, (S.up[1] + S.at[1]) / 2], reach: 1.35, ok: () => clear(S.up, 0.4) && solid().every(b => gap(...S.at, b.x, b.z) > b.r + 0.1), keeps: ['tea', 'bag'], soft: true, run: () => seat(S, id) })),
    { id: 'cart', say: () => `${VEG[veg][0]} लीजिए · ₹${VEG[veg][1]}`, at: () => SPOTS.cart.at, reach: 1.7, ok: () => seller() && clear(SPOTS.cart.at, 0.5), run: buy, keeps: [] },
    { id: 'tea', say: () => (first || gift ? 'चाय लीजिए' : `चाय लीजिए · ₹${TEA}`), at: () => { const b = tea_(); return [b.pos.x, b.pos.z]; }, reach: SPOTS.tea.reach, ok: () => tea_() && (items.carried !== 'tea' || !sips), run: tea, keeps: [] },
    { id: 'pump', say: 'पानी भरिए', at: () => SPOTS.pump.at, reach: 1.5, ok: () => !water.busy && items.carried !== 'pot' && ![...folk.all.values()].some(b => b.out && b.doing === 'pump_water') && clear(SPOTS.pump.at, 0.5), run: pump, keeps: [] },
    { id: 'drum', say: 'पानी डालिए', at: () => SPOTS.drum.at, reach: 1.7, ok: () => items.carried === 'pot' && clear(SPOTS.drum.at, 0.4), run: pour, keeps: ['pot'] },
    { id: 'cook', say: 'खाना बनाइए', at: () => SPOTS.chulha.at, reach: 2.0, ok: () => items.carried === 'bag' && !cooks() && clear(SPOTS.chulha.at, 0.5), run: cook, keeps: ['bag'] },
    { id: 'roti', say: 'रोटी खाइए', at: () => SPOTS.chulha.guest, reach: 1.6, ok: () => cooks() && clear(SPOTS.chulha.guest, 0.4), run: roti, keeps: [] },
    { id: 'bell', say: 'घंटी बजाइए', at: () => SPOTS.bell.at, reach: 1.4, ok: () => clear(SPOTS.bell.at, 0.6), soft: true, run: bell, keeps: ['bag'] },
    { id: 'mallika', say: 'मल्लिका को चारा दीजिए', at: () => noseOf(folk.all.get('mallika')), reach: 1.9, ok: () => { const b = folk.all.get('mallika'); return b?.out && b.person && b.arrived && !b.script && !b.dip && /* not while she stands in the pond */ b.speed < 0.1 && b.mood !== 'annoyed' && b.doing !== 'sleep'; }, run: mallika, keeps: [] },
    { id: 'moti', say: 'मोती को सहलाइए', at: () => { const d = strays.all.find(b => b.model === 'dog'); return [d.pos.x, d.pos.z]; }, reach: 1.6, ok: () => { const d = strays.all.find(b => b.model === 'dog'); return d?.a && d.speed < 0.3 && !strays.chasing; }, soft: true, run: moti, keeps: [] },
    { id: 'hens', say: 'दाना डालिए', at: () => SPOTS.hens.at, reach: SPOTS.hens.reach, ok: () => strays.fed <= 0 && strays.all.filter(b => b.model === 'hen' && b.a && gap(b.pos.x, b.pos.z, ...SPOTS.hens.at) < 5).length > 1, run: hens, keeps: ['bag'] },
    { id: 'pond', say: 'पत्थर फेंकिए', at: () => SPOTS.pond.at, reach: 1.8, ok: () => clear(SPOTS.pond.at, 0.4), run: pond, keeps: ['bag'] },
    { id: 'board', say: 'नोटिस पढ़िए', at: () => SPOTS.board.at, reach: 1.4, ok: () => clear(SPOTS.board.at, 0.4), soft: true, run: board, keeps: ['tea', 'bag', 'pot'] },
    ...Object.entries(SPOTS.sweeps).map(([id, S]) => ({ id: `sweep_${id}`, say: 'झाड़ू लगाइए', at: () => S.at, reach: 1.5, ok: () => !items.clean(id) && !folk.rain && folk.all.get('girdhari')?.place !== `sweep_${id}` && clear(S.at, 0.6), soft: true, run: () => sweep(id), keeps: [] })),
    { id: 'lift_bag', say: 'थैला उठाइए', at: () => items.bagAt, reach: 1.3, ok: () => items.bagAt && !items.carried, run: () => lift('bag'), keeps: [] },
    { id: 'lift_pot', say: 'घड़ा उठाइए', at: () => items.potAt, reach: 1.3, ok: () => items.potAt && items.water.visible && !items.carried, run: () => lift('pot'), keeps: [] },
  ], DOWN = { id: 'down', say: () => ({ tea: 'गिलास रखिए', bag: 'थैला रखिए', pot: 'घड़ा रखिए' }[items.carried]), run: down, keeps: ['tea', 'bag', 'pot'], ok: () => items.carried };
  const say = o => (typeof o.say === 'function' ? o.say() : o.say), can = o => !!o.ok() && far(...o.at()) < o.reach;
  function* whole(o) { if (items.carried && !o.keeps.includes(items.carried)) yield* down(); if (o === DOWN || (o.ok() && !cur.stopping)) yield* o.run(); } // first the hands are emptied, if they are needed

  const use = {
    all: O, items, get busy() { return !!cur; }, get wall() { return (cur && !cur.stopping && SPOTS.seats[cur.o.id]?.wall) || 0; }, get doing() { return cur?.o.id || null; }, get offer() { return offer?.id || null; }, get purse() { return purse(); }, set purse(v) { game.save.purse = v; }, get owed() { return owed; }, get sips() { return sips; }, get gift() { return gift; }, told,
    start(id) { const o = id === 'down' ? DOWN : O.find(o => o.id === id); if (!o || cur || !free() || !o.ok()) return false; cur = { o, stopping: false, hard: false, gen: whole(o), age: 0 }; offer = null; return true; },
    stop() { if (!cur || cur.stopping) return; cur.stopping = true; if (!cur.o.soft) end(); }, // some things take a moment to leave: getting up, stepping off the temple's stair
    cancel() { if (cur) { cur.hard = true; end(); A.on = 0; if (A.act === act) A.act = null; act = null; for (const b of leads.keys()) { b.act = null; b.with = undefined; b.on = 0; } leads.clear(); } }, // the story starts: everything ends at once
    press() { if (cur) use.stop(); else if (offer) use.start(offer.id); },
    move(dt) { // instead of walking, while something is being done
      you.vel = 0; cur.age += dt; if (wants() && cur.age > 0.25) use.stop(); if (cur && step(dt)) end(); A.speed = you.vel; me.root.position.copy(pos); me.root.rotation.y = you.yaw; me.root.updateMatrixWorld(true);
    },
    body(dt) { // fades what the body does in and out. True while this file decides about the body
      if (!act) return false; if (A.act !== act) { act = null; goal = 0; return false; } A.on += Math.sign(goal - A.on) * Math.min(Math.abs(goal - A.on), dt * 3.6); if (!goal && A.on === 0) { A.act = act = null; return !!cur; } return true;
    },
    update(t, dt) { // every frame, before the villagers move
      for (const [b, g] of leads) { b.on += Math.sign(g - b.on) * Math.min(Math.abs(g - b.on), dt * 3.6); if (!g && b.on === 0) { b.act = null; b.with = undefined; leads.delete(b); } }
      if (cur && !free()) use.cancel(); if (folk.day !== day) { day = folk.day; game.save.purse = topUp(purse()); game.keep(); items.potAt = items.glassAt = null; if (items.carried === 'pot') take(null); items.water.visible = false; }
      if (items.carried === 'tea') { if (sipT >= 0) { sipT += dt; A.sip = Math.min(1, Math.max(0, sipT < 0.55 ? sipT / 0.55 : sipT < 1.15 ? 1 : 1 - (sipT - 1.15) / 0.55)); if (sipT > 1.7) { sipT = -1; A.sip = 0; } } else if (sips > 0 && !(cur && act) && you.vel < 1.8 && (nextSip -= dt) < 0) { sipT = 0; sips--; nextSip = A.seat !== null ? 4 + 3 * Math.random() : 6 + 4 * Math.random(); setTimeout(() => sounds.sip(1), 650); } }
      if (items.glassAt && far(...items.glassAt) > 14) items.glassAt = null;
      if ((look -= dt) < 0) { look = 0.15; offer = null; if (!cur && free()) { let d0 = 99; for (const o of O) if (can(o)) { const d = far(...o.at()) / o.reach; if (d < d0) { d0 = d; offer = o; } } if (!offer && items.carried && you.vel < 0.3) offer = DOWN; } }
      const label = cur ? (cur.stopping ? '' : cur.o.stop || ends) : offer ? say(offer) : ''; doEl.hidden = !label || !free(); if (label && doEl.firstChild.textContent !== label) doEl.firstChild.textContent = label; doEl.classList.toggle('on', !!cur);
      shown = Math.max(0, shown - dt); purseEl.hidden = !(shown > 0 || (seller() && far(...SPOTS.cart.at) < 2.2)) || !free(); const money = `₹${purse()}`; if (purseEl.textContent !== money) purseEl.textContent = money;
    },
    after(t, dt) { items.update(t, dt, me); draw?.(); }, // once everybody has their pose
  };
  function step(dt) { try { return cur.gen.next(dt).done; } catch (e) { console.error('interact', cur.o.id, e); return true; } }
  function end() { const c = cur; if (!c) return; try { c.gen.return(); } catch (e) { console.error('interact', c.o.id, e); } cur = null; draw = null; goal = 0; look = 0.3; you.vel = 0; for (const b of leads.keys()) leads.set(b, 0); }
  doEl.addEventListener('click', () => { doEl.blur(); use.press(); }); addEventListener('keydown', ev => { if (ev.code === 'KeyE' && !ev.repeat && ev.target.tagName !== 'INPUT') use.press(); });
  return use;
}
