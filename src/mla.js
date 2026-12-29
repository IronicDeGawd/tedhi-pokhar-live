// The MLA's visit on the fifth morning: a white car comes up the lane, and later reverses away again. He gets out to be praised or to look at the road.
// When Savitri Devi speaks for herself he stays inside, and only the loudspeaker on the roof answers.
// Which visit it is, is decided in events.js: mla_hide (all is well, says everybody), mla_show (here is the hole in the road), mla_savitri (she knocks on the glass).
import { O } from './layout.js';
export const LANE = { x: O.x(1.2), from: O.z(13.4), to: O.z(3.1) }; // where the car comes from, off the road, and where it stops in front of the office
export const OUT = { at: [...O(-0.05, 4.0), ...O(-0.9, 3.0)], seat: [1.0, -0.35, -0.62] }; // where he stands, and from there back to his seat: x, z and down
const LONG = 2.1, SPEED = 2.6, HINGE = [0.80, 0, -0.14], WIDE_OPEN = 1.15, STEPS_OUT = new Set(['mla_hide', 'mla_show']);
export const visitBlocks = z => [-1.4, -0.7, 0, 0.7, 1.4].map(d => ({ x: LANE.x, z: z + d, r: 0.72 }));

export function createVisit({ scene, props, floor, folk, sounds, settle, you, pal }) {
  const light = () => props.light(LANE.x, LANE.to).multiplyScalar(1.25), car = props.make('visitor', light()), door = props.make('cardoor', light()); car.rotation.y = Math.PI; car.visible = false; door.position.set(...HINGE); car.add(door); scene.add(car);
  let z = LANE.from, v = 0, on = false, wasOn = false, blocks = visitBlocks(z), held = 0, t = 0, open = 0, out = 0; // open: the door, out: how far he has climbed out, both 0 to 1
  const block = yes => { for (const s of blocks) { const i = folk.extra.indexOf(s); if (yes && i < 0) folk.extra.push(s); else if (!yes && i >= 0) folk.extra.splice(i, 1); } };
  const move = to => { block(false); z = to; blocks = visitBlocks(z); block(car.visible); car.position.set(LANE.x, (floor(LANE.x, z) ?? floor(LANE.x, Math.min(z, LANE.from - 1.4)) ?? 0.05), z); };
  // someone standing in front of the car, or behind it when it reverses. dir: -1 up the lane, 1 back out
  const inWay = (dir, left = 9) => [you.pos, pal.pos, ...[...folk.all.values()].filter(b => b.out).map(b => b.pos)].some(p => { const ahead = (p.z - z) * dir - LONG; return Math.abs(p.x - LANE.x) < 1.15 && ahead > -0.6 && ahead < Math.min(1.5, left + 0.35); }); // left: how far it still has to go; whoever waits beyond that is not in the way
  const him = () => folk.all.get('mla'); // undefined until his model has arrived: then he simply stays in the car
  const seat = b => { const k = out * out * (3 - 2 * out); b.shift.set(OUT.seat[0] * (1 - k), OUT.seat[2] * (1 - k) ** 2, OUT.seat[1] * (1 - k)); };
  const sits = b => { Object.assign(b, { held: false, out: false, arrived: true, place: 'home_mla', doing: 'sleep', mood: 'calm', goal: null, path: null }); b.shift.set(0, 0, 0); };
  function inside() { open = out = 0; door.rotation.y = 0; const b = him(); if (b?.held) sits(b); }
  function step(dt, wants) { // the door first, then he; the same backwards when he leaves
    const b = him(); if (!b) return; if (wants && !open) sounds.thud(near()); const was = open;
    if (wants && open >= 1 && !b.held) { const [x, zz] = OUT.at; b.pos.set(x, floor(x, zz) ?? 0.05, zz); b.yaw = -Math.PI / 2; out = 0; seat(b); folk.sendTo('mla', OUT.at, { doing: 'wave', mood: 'warm' }); }
    if (b.held) { out = Math.max(0, Math.min(1, out + (wants ? dt : -dt) / 1.5)); seat(b); if (!wants && out === 0) sits(b); }
    open = Math.max(0, Math.min(1, open + (wants || b.held ? dt : -dt) / 0.7)); door.rotation.y = -WIDE_OPEN * open * (2 - open); if (was && !open) sounds.thud(near()); if (open !== was && (open === 0 || open === 1)) settle();
  }
  const visit = {
    car, door, get here() { return car.visible && z === LANE.to; }, get gone() { return !car.visible; }, get outside() { return out > 0.6; },
    ready(event) { return visit.here && (!STEPS_OUT.has(event) || !him() || out === 1); }, // people wait with their speeches until he is out
    reset() { block(false); car.visible = false; sounds.engine(0); v = 0; z = LANE.from; inside(); },
    update(dt, { event, day }) { // event: what is on now, or null
      t += dt; on = !!event?.startsWith('mla_'); if (on && !car.visible) { if (inWay(1) || inWay(-1)) return; car.visible = true; move(LANE.from); } if (!car.visible) return;
      if (!on && day !== undefined && day !== visit.day && visit.day) { visit.reset(); settle(); return; } if (on) visit.day = day; // a night has passed: he is long gone
      if (visit.here) step(dt, on && STEPS_OUT.has(event));
      const goal = on || open > 0 ? LANE.to : LANE.from, dir = Math.sign(goal - z), left = Math.abs(goal - z), stop = dir && inWay(dir, left); if (on !== wasOn) { wasOn = on; settle(); }
      v += ((dir && !stop ? Math.min(SPEED * (on ? 1 : 0.7), 0.35 + left * 0.9) : 0) - v) * Math.min(1, dt * (stop ? 9 : 2.5)); if (stop) { v = Math.min(v, 0.05); if ((held -= dt) <= 0) { held = 2.6; sounds.horn(near()); } } else held = Math.max(0, held - dt);
      if (dir && !stop) { const to = left <= v * dt + 0.01 ? goal : z + dir * v * dt; move(to); if (to === LANE.to) { settle(); sounds.horn(near()); } if (!on && to === LANE.from) { visit.reset(); settle(); } }
      car.rotation.x = (dir ? 0.004 : 0.0015) * Math.sin(t * 31); // the engine is never switched off
      sounds.engine(car.visible ? near() : 0, 1 + v / 5);
    },
  };
  const near = () => Math.max(0, 1 - Math.hypot(you.pos.x - LANE.x, you.pos.z - z) / 24) ** 1.6;
  return visit;
}
