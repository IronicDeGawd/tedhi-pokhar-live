// Pintu, the office assistant. He waits at the crossing until you have met, then walks beside you wherever you go.
// Beside you is the goal; when something is in the way he follows your own footsteps, which are always walkable.
import * as T from 'three';

const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), clamp = T.MathUtils.clamp;
const BESIDE = 0.95, BACK = 0.2, TOP = 3.2; // metres to your side, metres behind, and his fastest walk in metres a second (you run at 2.5)

export function createPal({ person, pos, floor, blocks, home }) {
  const at = new T.Vector3(home.x, floor(home.x, home.z) ?? 0.05, home.z), me = { manner: person.actor.manner, pos: at, yaw: home.yaw, home: home.yaw, since: 0, side: -1, speed: 0 };
  let steps = [], going = false, stuck = 0, held = 0;
  const free = (x, z, fx, fz, y) => { // can he step from (fx, fz) to (x, z)? A chair or a person never traps him: moving away is always allowed
    const h = floor(x, z); return h !== null && Math.abs(h - y) < 0.36 && blocks.every(b => { const d = Math.hypot(x - b.x, z - b.z); return d > b.r + 0.2 || d > Math.hypot(fx - b.x, fz - b.z); }) && (Math.hypot(x - pos.x, z - pos.z) > 0.55 || Math.hypot(x - pos.x, z - pos.z) > Math.hypot(fx - pos.x, fz - pos.z));
  };
  const clear = (x, z) => { let fx = at.x, fz = at.z, y = at.y; const n = Math.ceil(Math.hypot(x - fx, z - fz) / 0.15), dx = (x - fx) / (n || 1), dz = (z - fz) / (n || 1); for (let i = 0; i < n; i++) { if (!free(fx + dx, fz + dz, fx, fz, y)) return false; fx += dx; fz += dz; y = floor(fx, fz); } return true; };
  const beside = (yaw, s) => [pos.x + Math.cos(yaw) * BESIDE * s - Math.sin(yaw) * BACK, pos.z - Math.sin(yaw) * BESIDE * s - Math.cos(yaw) * BACK];

  function along(dt, yaw, vel) {
    const last = steps[steps.length - 1]; if (!last || Math.hypot(pos.x - last[0], pos.z - last[1]) > 0.35) { steps.push([pos.x, pos.z]); if (steps.length > 60) steps.shift(); }
    const sn = Math.sin(yaw), cs = Math.cos(yaw), rx = at.x - pos.x, rz = at.z - pos.z, ahead = rx * sn + rz * cs, aside = rx * cs - rz * sn, away = Math.hypot(rx, rz), open = s => floor(...beside(yaw, s)) !== null;
    if ((aside * me.side < -0.35 && open(-me.side)) || (!open(me.side) && open(-me.side))) me.side *= -1; // he takes the side he is already on
    const [gx, gz] = beside(yaw, me.side), off = Math.hypot(gx - at.x, gz - at.z), near = open(me.side) && ((away < 3 && held < 0.4) || clear(gx, gz)); let vx = 0, vz = 0, hurry = 8;
    if (near && vel > 0.2) { // you are walking: he falls in. If he is in front he strolls until you draw level, and never runs round behind you
      going = off > 0.1; const catchUp = ahead > 0 ? 0 : Math.max(0.35, (away - 1.6) * 0.9), fore = vel + clamp((-BACK - ahead) * 1.2, -0.65 * vel, catchUp), over = clamp((me.side * BESIDE - aside) * 1.4, -0.9, 0.9); hurry = 4;
      if (going) { vx = sn * fore + cs * over; vz = cs * fore - sn * over; }
    } else if (near) { // you are standing: he stays where he is, unless that is far off
      going = away > (going ? 1.4 : 2.6); if (going) { const v = Math.min(1.5, off * 1.7) / (off || 1); vx = (gx - at.x) * v; vz = (gz - at.z) * v; }
    } else {
      const seen = steps.findLast(([x, z]) => clear(x, z)); // the latest of your footsteps he can walk straight to, or else the nearest one
      const [x, z] = seen || steps.reduce((a, b) => (Math.hypot(b[0] - at.x, b[1] - at.z) < Math.hypot(a[0] - at.x, a[1] - at.z) ? b : a)), d = Math.hypot(x - at.x, z - at.z), you = Math.hypot(pos.x - at.x, pos.z - at.z); going = you > (going ? 1.1 : 1.6);
      if (going && d > 0.01) { const v = Math.min(TOP, Math.max(1.3, vel + (you - 1.1) * 0.8)); vx = (x - at.x) / d * v; vz = (z - at.z) / d * v; }
    }
    const want = Math.min(TOP, Math.hypot(vx, vz)); me.speed += (want - me.speed) * Math.min(1, dt * hurry); let moved = false;
    if (want > 0.05) {
      const dir = Math.atan2(vx, vz), s = me.speed * dt;
      for (const a of [0, 0.6, -0.6, 1.2, -1.2]) { const x = at.x + Math.sin(dir + a) * s, z = at.z + Math.cos(dir + a) * s; if (free(x, z, at.x, at.z, at.y)) { at.x = x; at.z = z; me.yaw += turn(me.yaw, dir + a) * Math.min(1, dt * 8); moved = true; break; } }
      stuck = moved ? 0 : stuck + dt; if (!moved) me.speed = 0;
    } else stuck = 0;
    held = near && want > 0.05 && !moved ? held + dt : Math.max(0, held - dt * (near ? 1 : 0.3)); // something is between you: after a moment he takes your footsteps instead
    if (stuck > 2 || Math.hypot(pos.x - at.x, pos.z - at.z) > 14) { const p = steps.findLast(([x, z]) => Math.hypot(x - pos.x, z - pos.z) > 1) || steps[0]; at.set(p[0], floor(p[0], p[1]) ?? at.y, p[1]); steps = [[pos.x, pos.z]]; stuck = 0; } // lost him: he turns up a few steps behind you
    at.y += ((floor(at.x, at.z) ?? at.y) - at.y) * Math.min(1, dt * 12); return moved && me.speed > 0.15;
  }

  function toSeat(dt) { // true while he is still walking there
    const g = me.guide, A = person.actor;
    if (g.path.length) { const [x, z] = g.path[0], dx = x - at.x, dz = z - at.z, d = Math.hypot(dx, dz), s = Math.min(d, 1.35 * dt); if (d < 0.06) { g.path.shift(); return true; } at.x += dx / d * s; at.z += dz / d * s; at.y += ((floor(at.x, at.z) ?? at.y) - at.y) * Math.min(1, dt * 12); me.yaw += turn(me.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 8); me.speed = 1.35; return true; }
    me.seated = true; me.speed = 0; const off = turn(me.yaw, g.yaw), base = floor(...g.up) ?? at.y, h = Math.min(0.45, g.top - base); me.yaw += Math.sign(off) * Math.min(Math.abs(off), dt * 4); if (Math.abs(off) > 0.3 && !g.sat && !g.off) return false;
    g.sat = clamp(g.sat + (g.off ? -dt : dt) * 1.6, 0, 1); const k = g.sat * g.sat * (3 - 2 * g.sat); if (g.off) A.stand(); else A.sit(h); at.set(g.up[0] + (g.at[0] - g.up[0]) * k, base + (g.top - h - base) * k, g.up[1] + (g.at[1] - g.up[1]) * k); if (g.off && g.sat === 0) { me.guide = null; me.seated = false; } return false;
  }

  return Object.assign(me, {
    place(x, z, faceX, faceZ) { me.guide = null; at.set(x, floor(x, z) ?? 0.05, z); me.yaw = Math.atan2(faceX - x, faceZ - z); me.speed = 0; steps = []; going = false; held = 0; me.seated = false; },
    // Sitting down beside you, by himself: he walks along `path` to `up`, turns, and sits. null: he gets up again. See interact.js
    beside(S) { if (S) { me.guide = { ...S, path: [...S.path], sat: 0, up: S.path.at(-1), off: false }; me.speed = 0; steps = []; } else if (me.guide) { if (me.guide.sat > 0) me.guide.off = true; else { me.guide = null; me.seated = false; } } },
    leave() { const g = me.guide; if (!g) return; me.guide = null; me.seated = false; person.actor.stand(true); at.set(g.up[0], floor(...g.up) ?? at.y, g.up[1]); steps = []; me.speed = 0; }, // at once: the story wants him
    sit(x, y, z, yaw) { me.guide = null; at.set(x, y, z); me.yaw = yaw; me.speed = 0; steps = []; going = false; me.seated = true; },
    // `joined`: he walks with you. `game`: the story decides when he speaks; the review film has no story and times it itself.
    update(dt, { yaw, vel, joined, game }) {
      if (me.guide) joined = false;
      const guided = me.guide ? toSeat(dt) : false, A = person.actor, f = person.face, walking = guided || (joined && along(dt, yaw, vel)); if (!joined && !guided) me.speed = 0;
      const dx = pos.x - at.x, dz = pos.z - at.z, d = Math.hypot(dx, dz), near = d < 6, close = d < 2.7, toYou = Math.atan2(dx, dz) + (me.back ? Math.PI * 0.86 : 0); // back: he is on strike, and shows it. Walk round him and he turns away again
      if (walking || me.seated) { me.turning = false; A.speed = walking ? me.speed : 0; } else {
        const diff = turn(me.yaw, near ? toYou : me.home); me.turning = Math.abs(diff) > (me.turning ? 0.06 : 0.45); if (me.turning) me.yaw += Math.sign(diff) * Math.min(Math.abs(diff), dt * 2.4); A.speed = me.turning ? 0.5 : 0;
      }
      me.since = close ? me.since + dt : 0; const asking = me.ask === 'say' || (!game && me.ask === undefined && close && me.since > 0.4 && me.since < 4.2);
      A.holdGoal = A.held && (close || me.ask) ? 1 : 0; A.offerGoal = A.held && (game ? me.offer : close && !asking && me.since > 1) ? 1 : 0; // only for someone holding a thing
      A.gestureGoal = asking ? 0.8 : 0; f.talking = asking; f.mood = me.mood || (joined || !close ? 'calm' : asking ? 'warm' : 'doubtful');
      A.aimLook.set(near && !me.back ? clamp(turn(me.yaw, toYou), -0.9, 0.9) * (walking ? 0.5 : 1) : 0, 0); person.root.position.copy(at); person.root.rotation.y = me.yaw;
      return { close, toHim: Math.atan2(-dx, -dz) };
    },
  });
}
