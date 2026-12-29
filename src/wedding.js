// Kiran's wedding, on the evening of the third day: the canopy in front of Shivnath's house, the dancing, and the groom's car when it is stuck in the mud.
// Which wedding it is, is decided in events.js: wed_good, wed_dry (no water), wed_split (two sides that will not eat together), wed_mud, and wed_late once the car is out.
import * as T from 'three';
import { H } from './layout.js';

export const TENT = H.at({ x: -5.4, z: 0.95 }), CAR = { x: H.x(1.2), from: H.z(6.2), to: H.z(3.1) }, HELP = H.at({ x: 1.85, z: 8.65 }); // where the car sticks and where it stops afterwards; HELP: the empty place behind it, yours
const TABLE = H.at({ x: -5.3, z: 2.0 }), OTHER = H.at({ x: -5.3, z: -0.1 }), POTS = [[-3.5, -0.75], [-3.85, -0.8], [-4.2, -0.75], [-3.7, -1.08], [-4.05, -1.1]].map(p => H(...p)), EFFORT = 4; // seconds of your pushing that it takes
const round = (x, z, r) => ({ x, z, r }), along = ({ x, z }) => [-0.36, 0, 0.36].map(d => round(x + d, z, 0.3));
export const tentBlocks = [...[-2.1, 0, 2.1].flatMap(x => [-1.4, 1.4].map(z => round(TENT.x + x, TENT.z + z, 0.07))), ...[-0.95, 0.95].map(z => round(TENT.x + 2.72, TENT.z + z, 0.09)), ...[-0.6, 0, 0.6].map(z => round(TENT.x - 1.6, TENT.z + z, 0.48)), ...along(TABLE), ...POTS.map(([x, z]) => round(x, z, 0.17))];
export const carBlocks = z => [-1.4, -0.7, 0, 0.65, 1.25].map(d => round(CAR.x, z + d, 0.72));

export function createWedding({ scene, props, floor, folk, sky, sounds, spray, settle, you, pal }) { // settle(): draws the village's kept shadows again
  const put = (thing, { x, z }, yaw = 0) => { const g = props.make(thing, props.light(x, z).multiplyScalar(1.25)); g.position.set(x, floor(x, z) ?? 0.05, z); g.rotation.y = yaw; g.visible = false; scene.add(g); return g; };
  const tent = put('shamiana', TENT), table = put('buffet', TABLE, Math.PI), other = put('buffet', OTHER), car = put('car', { x: CAR.x, z: CAR.from }, Math.PI), bog = put('bog', { x: CAR.x, z: CAR.from + 1.22 }, Math.PI), pots = POTS.map(([x, z]) => { const p = props.pot(); p.position.set(x, floor(x, z) ?? 0.05, z); p.visible = false; scene.add(p); return p; });
  const base = car.position.y, second = along(OTHER); let blocks = carBlocks(CAR.from), t = 0, now = null, stuck = true, helped = 0, z = CAR.from, near = 0, shown = '';
  { // the board over the gate
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#7d0f14'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#d9a23a'; g.lineWidth = 8; g.strokeRect(8, 8, 496, 112); g.fillStyle = '#f0c25a'; g.font = '700 74px "Noto Sans Devanagari", "Mukta", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('शुभ विवाह', 256, 70);
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; const m = new T.Mesh(new T.BoxGeometry(1.2, 0.30, 0.03), new T.MeshStandardMaterial({ map, roughness: 0.8, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.12 })); m.position.set(2.74, 2.62, 0); m.rotation.y = Math.PI / 2; m.castShadow = true; tent.add(m);
  }
  const block = (list, on) => { for (const s of list) { const i = folk.extra.indexOf(s); if (on && i < 0) folk.extra.push(s); else if (!on && i >= 0) folk.extra.splice(i, 1); } };
  const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const wedding = {
    tent, car, get stuck() { return stuck; }, get dancing() { return now === 'wed_good' || now === 'wed_late'; },
    reset() { stuck = true; helped = 0; z = CAR.from; car.position.z = z; block(blocks, false); blocks = carBlocks(z); }, // the car goes back into the mud for a new game
    // What Nikhil does when he stops here: { act, yaw }, or null. Shivnath pulls you into the dance; behind the car there is an empty place
    join(dt, still) {
      const s = folk.all.get('shivnath'), dance = wedding.dancing && s?.arrived && gap(you.pos, s.pos) < 2.4, push = now === 'wed_mud' && stuck && gap(you.pos, HELP) < 0.7; near = still && (dance || push) ? near + dt : 0; if (near < 0.7) return null;
      if (push) { helped += dt; if (helped > EFFORT) stuck = false; return { act: 'push', yaw: Math.PI }; } return { act: 'dance', yaw: Math.atan2(s.pos.x - you.pos.x, s.pos.z - you.pos.z) };
    },
    update(dt, { event, ready, speaking }) { // event: what is on now. ready: the canopy stands all through the third day
      t += dt; now = event?.startsWith('wed_') ? event : null; const up = ready || !!now, mud = now === 'wed_mud' || now === 'wed_late' && !stuck, key = `${up}${mud}${now === 'wed_split'}`;
      tent.visible = table.visible = up; other.visible = now === 'wed_split'; car.visible = bog.visible = mud; pots.forEach((p, i) => { p.visible = up; const empty = now === 'wed_dry' && i % 2 === 0; p.rotation.z = empty ? 1.45 : 0; p.rotation.y = i * 1.3; p.position.y = (floor(p.position.x, p.position.z) ?? 0.05) + (empty ? 0.17 : 0); }); // in the dry year the pots lie empty
      block(tentBlocks, up); block(second, other.visible); block(blocks, mud); sky.party(up ? { x: TENT.x + 0.4, y: tent.position.y + 2.1, z: TENT.z } : null); if (key !== shown) { shown = key; settle(); }
      if (mud) {
        if (stuck) { const pushers = ['raju', 'gupta'].filter(id => folk.all.get(id)?.arrived).length + (near > 0.7 ? 1 : 0), w = Math.max(0, Math.sin(t * 1.9)) ** 3 * pushers / 3; car.position.z = z - 0.10 * w; car.rotation.x = 0.035 - 0.03 * w; car.position.y = base - 0.05 + 0.03 * w; if (w > 0.35 && Math.random() < dt * 14) spray.mud(CAR.x + (Math.random() < 0.5 ? -0.7 : 0.7), base + 0.1, CAR.from + 1.55); } // every heave rocks it, and it falls back
        else if (z > CAR.to) { z = Math.max(CAR.to, z - dt * Math.min(2.2, 0.5 + (CAR.from - z) * 1.6)); car.position.set(CAR.x, base, z); car.rotation.x = 0; block(blocks, false); blocks = carBlocks(z); block(blocks, true); if (z > CAR.from - 1.4) spray.mud(CAR.x + (Math.random() < 0.5 ? -0.7 : 0.7), base + 0.1, z + 1.5); if (z === CAR.to) settle(); }
      }
      const d = gap(you.pos, TENT); sounds.band(now && now !== 'wed_dry' && now !== 'wed_split' ? Math.max(0, 1 - d / 26) ** 1.6 * (now === 'wed_mud' ? 0.45 : 1) * (speaking ? 0.3 : 1) : 0); // nobody plays while people quarrel
    },
    free() { stuck = false; }, // it comes out by itself in the end
    // whether Pintu dances too
    pal: () => wedding.dancing && gap(pal.pos, TENT) < 3.4,
  };
  return wedding;
}
