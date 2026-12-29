// The village map in the corner: a picture taken from above (tools/mappic.mjs) that slides and turns under you, so the top is always where you are looking.
import { O, H, POND } from './layout.js';
export const AREA = { x: -18, z: -6, size: 160 }; // what the picture covers, in metres: the same square as the walk map
const SPAN = 44; // metres shown across the round map
const PLACES = [['🏛️', ...O(-7.5, -6.5)], ['☕', 5.1, -5.2], ['🎪', 7.6, 6.2], ['🛕', 11, -1], ['🔧', -2.5, 10.9], ['🏠', ...H(-7.3, 6.9)], ['🏫', 13.5, -33], ['🚌', 7.5, -50.6], ['💧', POND[0], POND[1]]]; // the panchayat, the tea stall, the tent house, the temple, Raju's repair corner, the pradhan's house, the school, the bus stop, the pond

export function createMap() {
  const box = document.getElementById('map'); if (!box) return { update() {} };
  const pic = box.querySelector('img'), add = (cls, text = '') => { const e = document.createElement('i'); e.className = cls; e.textContent = text; box.append(e); return e; };
  const places = PLACES.map(([t, x, z]) => [add('place', t), x, z]), goal = add('goal'), pal = add('pal'); add('you'); let size = 0, last = 0;
  const measure = () => { size = box.clientWidth; pic.style.width = pic.style.height = `${AREA.size * size / SPAN}px`; }; addEventListener('resize', () => { size = 0; });
  return {
    update({ pos, yaw, friend, marker, shown, t }) { // yaw: the way the camera looks round you
      if (box.hidden === shown) box.hidden = !shown; if (!shown) return; if (!size) measure(); if (t - last < 0.03 && t >= last) return; last = t;
      const k = size / SPAN, c = Math.cos(yaw), s = Math.sin(yaw), px = (pos.x - AREA.x + AREA.size / 2) * k, pz = (pos.z - AREA.z + AREA.size / 2) * k;
      pic.style.transformOrigin = `${px}px ${pz}px`; pic.style.transform = `translate(${size / 2 - px}px,${size / 2 - pz}px) rotate(${yaw}rad)`;
      const put = (e, x, z, keep) => { // `keep`: hold it at the rim when it is further off
        const dx = (x - pos.x) * k, dz = (z - pos.z) * k; let u = dx * c - dz * s, v = dx * s + dz * c; const r = Math.hypot(u, v), rim = size / 2 - 9; if (r > rim) { if (!keep) { e.hidden = true; return; } u *= rim / r; v *= rim / r; } e.hidden = false; e.style.transform = `translate(${size / 2 + u}px,${size / 2 + v}px) translate(-50%,-50%)`; };
      for (const [e, x, z] of places) put(e, x, z); put(pal, friend.x, friend.z, true); if (marker.on) put(goal, marker.pos.x, marker.pos.z, true); else goal.hidden = true;
    },
  };
}
