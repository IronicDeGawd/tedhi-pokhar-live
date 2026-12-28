// The MLA's visit on the fifth morning. He never gets out: a white car comes up the lane, talks through the loudspeaker on its roof, and reverses away again.
// Which visit it is, is decided in events.js: mla_hide (all is well, says everybody), mla_show (here is the hole in the road), mla_savitri (she knocks on the glass).
export const LANE = { x: 1.2, from: 13.4, to: 3.1 }; // where the car comes from and where it stops
const LONG = 2.1, SPEED = 2.6;
export const visitBlocks = z => [-1.4, -0.7, 0, 0.7, 1.4].map(d => ({ x: LANE.x, z: z + d, r: 0.72 }));

export function createVisit({ scene, props, floor, folk, sounds, settle, you, pal }) {
  const car = props.make('visitor', props.light(LANE.x, LANE.to).multiplyScalar(1.25)); car.rotation.y = Math.PI; car.visible = false; scene.add(car);
  let z = LANE.from, v = 0, on = false, wasOn = false, blocks = visitBlocks(z), held = 0, t = 0;
  const block = yes => { for (const s of blocks) { const i = folk.extra.indexOf(s); if (yes && i < 0) folk.extra.push(s); else if (!yes && i >= 0) folk.extra.splice(i, 1); } };
  const move = to => { block(false); z = to; blocks = visitBlocks(z); block(car.visible); car.position.set(LANE.x, (floor(LANE.x, z) ?? floor(LANE.x, Math.min(z, 12)) ?? 0.05), z); };
  // someone standing in front of the car, or behind it when it reverses. dir: -1 up the lane, 1 back out
  const inWay = (dir, left = 9) => [you.pos, pal.pos, ...[...folk.all.values()].filter(b => b.out).map(b => b.pos)].some(p => { const ahead = (p.z - z) * dir - LONG; return Math.abs(p.x - LANE.x) < 1.15 && ahead > -0.6 && ahead < Math.min(1.5, left + 0.35); }); // left: how far it still has to go; whoever waits beyond that is not in the way
  const visit = {
    car, get here() { return car.visible && z === LANE.to; }, get gone() { return !car.visible; },
    reset() { block(false); car.visible = false; sounds.engine(0); v = 0; z = LANE.from; },
    update(dt, { event, day }) { // event: what is on now, or null
      t += dt; on = !!event?.startsWith('mla_'); if (on && !car.visible) { if (inWay(1) || inWay(-1)) return; car.visible = true; move(LANE.from); } if (!car.visible) return;
      if (!on && day !== undefined && day !== visit.day && visit.day) { visit.reset(); settle(); return; } if (on) visit.day = day; // a night has passed: he is long gone
      const goal = on ? LANE.to : LANE.from, dir = Math.sign(goal - z), left = Math.abs(goal - z), stop = dir && inWay(dir, left); if (on !== wasOn) { wasOn = on; settle(); }
      v += ((dir && !stop ? Math.min(SPEED * (on ? 1 : 0.7), 0.35 + left * 0.9) : 0) - v) * Math.min(1, dt * (stop ? 9 : 2.5)); if (stop) { v = Math.min(v, 0.05); if ((held -= dt) <= 0) { held = 2.6; sounds.horn(near()); } } else held = Math.max(0, held - dt);
      if (dir && !stop) { const to = left <= v * dt + 0.01 ? goal : z + dir * v * dt; move(to); if (to === LANE.to) { settle(); sounds.horn(near()); } if (!on && to === LANE.from) { visit.reset(); settle(); } }
      car.rotation.x = (dir ? 0.004 : 0.0015) * Math.sin(t * 31); // the engine is never switched off
      sounds.engine(car.visible ? near() : 0, 1 + v / 5);
    },
  };
  const near = () => Math.max(0, 1 - Math.hypot(you.pos.x - LANE.x, you.pos.z - z) / 24) ** 1.6;
  return visit;
}
