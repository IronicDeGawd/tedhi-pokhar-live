// The morning Mallika bolts: she breaks away from an angry bath, Raju swerves into the tea stall, and he and Girdhari argue over the glasses.
// The village brain will start it with happen('crash'). Until that exists, main.js starts it the morning after Shivnath has been insulted.
import * as T from 'three';
import { BUCKET } from './props.js';
import { H } from './layout.js';

const RIDER = 'raju', turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), { clamp, smoothstep } = T.MathUtils;
// She bolts from her bath down the pradhan's street, up the lane out of the mohalla, and along the cart track into the chowk: some 65 metres
const CHARGE = [H(-6, 0.4), H(-2.6, 0.3), [-34.6, 35.2], [-33.8, 33], [-33.4, 29], [-33.15, 26], [-33.05, 24], [-31, 14], [-27, 6], [-22, 1.5], [-17.5, 0.9], [-14, 0.75], [-9.5, 0.6], [-6, 0.4], [-1, 0.25], [2.2, 0.35], [6.2, 0.7], [8.6, 0.9]];
const SIGHT = 11, WAIT = [0.42, 12.2]; // once she is past this many of those points, Raju sets off from where he waits on the lane, and they meet at the crossing
const SWERVE = [[0.42, 3.2], [0.55, 1.6], [1.15, 0.1], [2.15, -0.75], [2.95, -1.0]]; // the lane, then the bench in front of the stall
const DOWN = { x: 2.95, z: -0.95, yaw: 1.95 }, SAT = [4.15, -0.75], HIM = [4.0, -0.35, 5.1, -0.35], HER = [5.15, -0.35, 4.0, -0.35]; // where the cycle lies, where Raju lands, and where he and Girdhari stand to argue

export function createCrash({ folk, floor, you, cycle, spill, spray }) {
  let on = false, t = 0, hit = 0, go = 0, over = false, due = false, messy = false, soon = 0, legs = {}, lie = null; const get = id => folk.all.get(id); // go: when Raju set off
  const along = (b, key, pts, v, dt, grip = 7) => { // move along these points at this speed; true when there
    const i = legs[key] ??= 0; if (i >= pts.length) { b.speed += (0 - b.speed) * Math.min(1, dt * 5); return true; }
    const [x, z] = pts[i], d = Math.hypot(x - b.pos.x, z - b.pos.z); if (d < 0.45) { legs[key]++; return i + 1 >= pts.length; }
    b.speed += (v - b.speed) * Math.min(1, dt * 3.5); b.yaw += turn(b.yaw, Math.atan2(x - b.pos.x, z - b.pos.z)) * Math.min(1, dt * grip); b.pos.x += Math.sin(b.yaw) * b.speed * dt; b.pos.z += Math.cos(b.yaw) * b.speed * dt; b.pos.y += ((floor(b.pos.x, b.pos.z) ?? b.pos.y) - b.pos.y) * Math.min(1, dt * 10); return false;
  };
  const clear = b => { // a buffalo at full run pushes you and Pintu out of her way, never through you
    for (const { pos } of you) { const dx = pos.x - b.pos.x, dz = pos.z - b.pos.z, f = dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw), s = dx * Math.cos(b.yaw) - dz * Math.sin(b.yaw); if (f < -1.3 || f > 1.9 || Math.abs(s) > 0.95) continue; const m = (0.97 - Math.abs(s)) * (s < 0 ? -1 : 1) * 0.35, x = pos.x + Math.cos(b.yaw) * m, z = pos.z - Math.sin(b.yaw) * m; if (floor(x, z) !== null) { pos.x = x; pos.z = z; } }
  };

  const mallika = (b, dt) => { // a kick, then flat out down the lane, then she forgets why
    b.mood = t < hit + 9 || !hit ? 'annoyed' : 'calm'; b.look = 0; if (t < 0.9) { b.speed = 0; return; }
    const there = along(b, 'm', CHARGE, legs.m > CHARGE.length - 2 ? 1.6 : 4.7, dt, 3.2); clear(b); if (!go && legs.m > SIGHT) go = t; if (!there && b.speed > 2) spray.dust(b.pos.x - Math.sin(b.yaw) * 0.9, b.pos.y, b.pos.z - Math.cos(b.yaw) * 0.9, 1); if (there) b.graze = true;
  };
  const raju = (b, dt) => {
    b.riding = !hit;
    if (!go) { if (along(b, 'w', [WAIT], 2.3, dt, 6)) b.yaw += turn(b.yaw, Math.PI) * Math.min(1, dt * 4); b.mood = 'worried'; return; } // he rides to the south end of the lane and turns round, as on any morning
    if (!hit) { // sees her too late
      const s = t - go, v = b.pos.z > 3.2 ? clamp((b.pos.z - 1.6) / Math.max(0.3, 3.5 - s), 1.6, 3.6) : 3.4; b.mood = s > 2.2 ? 'surprised' : 'worried'; if (!along(b, 'r', SWERVE, v, dt, 8)) return;
      hit = t; b.speed = 0; b.from = b.pos.clone(); lie = { x: b.pos.x, z: b.pos.z, yaw: b.yaw }; b.riding = false; folk.parked = null; spray.dust(DOWN.x, 0.1, DOWN.z, 10); return;
    }
    const s = t - hit; if (s < 0.62) { const k = s / 0.62; b.act = 'fly'; b.on = 1; b.pos.lerpVectors(b.from, new T.Vector3(SAT[0], floor(...SAT) ?? 0.05, SAT[1]), k); b.lift = 0.42 * Math.sin(Math.PI * k) + 0.12 * (1 - k); b.yaw += dt * 5.5; return; }
    if (b.lift) { b.lift = 0; spray.dust(b.pos.x, 0.05, b.pos.z, 8); b.act = 'dazed'; b.on = 1; } b.mood = 'worried';
    b.yaw += turn(b.yaw, -0.6) * Math.min(1, dt * 3); if (s > 5.2) { b.on = Math.max(0, b.on - dt * 1.4); if (!b.on) { b.act = null; b.script = null; folk.sendTo(RIDER, HIM, { doing: 'argue', mood: 'annoyed' }); } }
  };
  const shivnath = (b, dt) => { // knocked back, then after her with a hand in the air
    b.mood = t < 1.6 ? 'surprised' : 'annoyed'; if (t < 1.5) { b.act = null; const k = smoothstep(t, 0.7, 1.4) - smoothstep(t - dt, 0.7, 1.4); b.pos.z -= 0.55 * k; b.speed = 0; return; } b.script = null; folk.sendTo('shivnath', [7.0, 0.5, 8.6, 0.9], { doing: 'argue', mood: 'annoyed', pace: 2.3, act: 'shout' });
  };

  function cycleFalls(dt) { // the cycle goes over on its side, slides, and the milk cans roll off
    const s = clamp((t - hit) / 0.5, 0, 1), e = 1 - (1 - s) ** 2, y = floor(DOWN.x, DOWN.z) ?? 0.05; cycle.root.position.set(lie.x + (DOWN.x - lie.x) * e, y, lie.z + (DOWN.z - lie.z) * e); cycle.root.rotation.y = lie.yaw + turn(lie.yaw, DOWN.yaw) * e; cycle.tip.rotation.z = 1.42 * s * s; cycle.tip.position.y = 0.06 * s; cycle.root.visible = true; cycle.turnBy(3 * dt * Math.max(0, 1 - (t - hit) / 6));
    const r = clamp((t - hit) / 1.3, 0, 1), q = 1 - (1 - r) ** 3; cycle.cans.forEach((c, i) => { const h = c.userData.home, w = i ? -1 : 1; if (c.parent !== cycle.root) cycle.root.add(c); c.position.set(h.x + (w * 0.75 - h.x) * q, h.y + (0.135 - h.y) * Math.min(1, r * 3) ** 2, h.z + (-0.95 - 0.35 * i - h.z) * q); c.rotation.set(Math.PI / 2 * Math.min(1, r * 3), 0, w * (0.5 + 2.4 * q)); });
    spill.show(clamp((t - hit) * 1.2, 0.02, 1));
  }

  let told = new Set(); const tell = name => { if (!told.has(name)) { told.add(name); crash.tell(name, true); } };
  const crash = {
    tell() {}, // set by main.js: speaks the lines of this moment
    get on() { return on; }, get over() { return over; }, get hit() { return hit; }, get due() { return due; }, get since() { return on ? t : -1; }, get leg() { return legs.m ?? 0; }, // since: seconds since she bolted. leg: how many points of her run are behind her
    plan(after = 11) { due = true; soon = after; told = new Set(); }, // some seconds to look about first; then it waits for Raju to come up the lane, so nobody is moved about
    ready: () => { const m = get('mallika'), r = get(RIDER), g = get('girdhari'), s = get('shivnath'); return !!(m && r && g && s) && m.place === 'shed' && m.arrived && s.place === 'shed' && s.arrived && r.riding && Math.abs(r.pos.x - 0.45) < 1.8 && r.pos.z > -6 && r.pos.z < 14; }, // Raju is somewhere on his round up and down the lane
    start() { on = true; due = over = messy = false; t = hit = go = 0; legs = {}; lie = null; for (const [id, f] of [['mallika', mallika], [RIDER, raju], ['shivnath', shivnath]]) { const b = get(id); b.script = f; b.path = null; b.goal = null; b.arrived = false; } spray.water(BUCKET.x, 0.35, BUCKET.z, 24); },
    // Everything put right again: by the next morning, or at once for a new game.
    clean() { for (const b of folk.all.values()) { b.script = null; b.act = null; b.on = 0; b.lift = 0; b.graze = false; folk.release(b.id); } on = over = due = false; hit = 0; cycle.whole(); spill.show(0); folk.extra.length = 0; folk.park(); },
    update(dt) {
      if (due && !on && folk.hour > 8.5 && folk.hour < 9) folk.hour = 8.5; // the bath lasts until it has happened
      if (due && !on && (soon -= dt) < 0 && crash.ready()) crash.start(); if (due && !on && get('shivnath')?.arrived) tell('bath'); if (!on) return; t += dt; if (t > 0.8) tell('bolt'); if (go && t > go + 2.4) tell('swerve'); if (!hit) return; cycleFalls(dt);
      if (t > hit + 1) tell('horror'); if (t > hit + 7 && get('girdhari').arrived && get(RIDER).arrived) tell('argue');
      if (!messy) { messy = true; folk.extra.push({ x: DOWN.x, z: DOWN.z, r: 0.38 }, { x: DOWN.x + 0.5, z: DOWN.z - 0.15, r: 0.3 }); const g = get('girdhari'); folk.sendTo('girdhari', HER, { doing: 'argue', mood: 'worried', pace: 1.5, act: 'horror', wait: 0.9 }); g.mood = 'surprised'; }
      if (t > hit + 9 && get('girdhari').arrived) get('girdhari').mood = 'annoyed';
      if (t > hit + 13 && get('mallika').script) { const m = get('mallika'); m.script = null; m.graze = false; folk.release('mallika'); } if (t > hit + 17) folk.release('shivnath');
      if (t > hit + 25) { for (const id of [RIDER, 'girdhari']) folk.release(id); on = false; over = true; tell('why'); } // the mess stays until the next morning
    },
  };
  return crash;
}
