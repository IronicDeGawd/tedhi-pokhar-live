// The villagers' day: where everyone goes at each hour, and how they walk there without bumping into walls, chairs, you or each other.
// It takes the same orders as village.step().who in the plan ({ shivnath: { place, doing, mood } }). Until that exists, DAY below gives them.
import * as T from 'three';
import { ACTS, LOADS } from './acts.js';
import { SPOTS, PLACES_MORE } from './spots.js';
import { settle, O, H, POND } from './layout.js';

const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), clamp = T.MathUtils.clamp;
export const HOUR = 30; // seconds in one village hour. It was 20 when everything stood round one crossing; a walk to the pump is now over 100 m
export const START = O(0.75, 9.2); // where Nikhil steps off the road: a spot that is certainly open ground

// Standing spots: [x, z, look at x, look at z]. Several people at one place take one spot each.
// They are written as measured round the old crossing; settle() below moves each to where its part of the village stands now (src/layout.js).
export const PLACES = {
  panchayat: [[-5.4, -2.3, -6.5, -5], [-6.6, -2.2, -5.4, -2.3], [-4.6, -1.5, -5.4, -2.3]],
  stall: [[7.3, -2.3, 5.6, -1.2], [4.0, -1.9, 5.5, -1.2], [5.5, -0.8, 5.5, -2.6], [6.9, -0.9, 5.5, -1.6]],
  shed_mallika: [[-8.4, 0.42, -4, 0.42]], // her bath is in front of the shed, home is under its roof
  tent_house: [[3.8, 3.2, 6, 5], [3.2, 4.7, 6, 5]], pump: [[-3.15, -3.8, -3.63, -3.67], [-2.1, -2.3, -3.1, -2.7]], pump_line: [[-1.75, -1.5, -1.6, -0.4], [-1.6, -0.4, -1.75, -1.5], [-2.5, 0.35, -3.1, -2.7]], /* the first spot at the pump is at its handle */ peepal: [[2.0, -7.0, 0.9, -9.9], [0.3, -6.8, 0.9, -9.9]],
  mandir: [[9.05, -1.0, 11, -1.0]], repair: [[-2.18, 10.9, -1.5, 10.9]], stall_girdhari: [[6.9, -3.35, 6.0, -1.0]], // he makes tea beside the stove, facing whoever comes
  stall_dry: [[5.4, -2.6, 6.9, -3.0], [7.3, -2.65, 6.2, -2.8], [6.1, -3.1, 5.8, -1]], stall_dry_girdhari: [[6.9, -3.35, 6.0, -1.0]], // under the stall's roof, the far end first so nobody blocks the way in. Girdhari stays by his stove
  wed_dance: [[-4.9, 0.85, -3, 0.85], [-5.8, 0.6, -4.4, 0.7]], wed_clap: [[-4.0, 0.05, -4.9, 0.85], [-3.4, 1.7, -4.9, 0.85], [-4.9, -0.2, -4.9, 0.85]], wed_row: [[-4.7, 0.45, -3.6, 0.45], [-3.6, 0.45, -4.7, 0.45]], wed_side: [[-4.2, 1.45, -4.2, 0.45], [-5.5, 0.0, -4.2, 0.45], [-5.9, 1.1, -4.2, 0.45]], // under the wedding canopy: see wedding.js
  wed_left: [[-5.75, 0.55, -5.65, -0.1], [-4.85, 0.55, -4.95, -0.1]], wed_right: [[-5.75, 1.35, -5.65, 2.0], [-4.85, 1.35, -4.95, 2.0]], wed_between: [[-3.8, 1.4, -5.3, 1.1]], push: [[0.3, 8.72, 0.3, 6], [1.1, 8.72, 1.1, 6]], push_call: [[2.7, 6.6, 1.2, 7.2], [-0.3, 7.6, 1.2, 7.2]], // two sides that eat back to back; and the groom's car
  mla_front: [[0.8, 0.2, 1.1, 2], [1.6, 0.1, 1.3, 2]], mla_side: [[-0.4, 1.7, 1.2, 2.6], [-0.7, 4.4, 1.2, 3.4], [-1.0, 3.0, 1.2, 3.0]], mla_window: [[0.05, 3.45, 1.2, 3.45]], // round the MLA's car: see mla.js
  rent: [[3.8, 3.2, 3.2, 4.7], [3.2, 4.7, 3.8, 3.2]], // in front of the tent house
  read_out: [[-5.4, -2.3, -5.3, -0.5]], read_to: [[-6.3, -0.8, -5.4, -2.3], [-5.5, -0.5, -5.4, -2.3], [-4.6, -0.7, -5.4, -2.3], [-3.9, -1.4, -5.4, -2.3]], // the letter is read from the panchayat's step
  pump_fix: [[-3.65, -2.25, -3.1, -2.7]], // Suman kneels at the foot of the pump
  wed_kiran: [[-4.45, 1.55, -3.5, 0.4]], wed_kiran_dry: [[-4.15, -0.22, -4.15, 1.0]], wed_kiran_split: [[-3.9, 0.5, -4.9, 1.3]], wed_kiran_gate: [[-3.2, 0.95, 1.2, 6.5]], // the bride, always where you can see her: dancing beside her father, between the two who quarrel, in front of the two tables, and looking out for the car
  camp_a: [[3.0, -0.5, 2.3, 0.1], [2.3, 0.1, 3.0, -0.5]], camp_b: [[7.2, -1.0, 7.7, -1.7], [7.7, -1.7, 7.2, -1.0]], stall_front: [[6.8, -0.8, 5.6, -0.7], [5.6, -0.7, 6.8, -0.8]], feast: [[5.6, 0.95, 5.6, 0.2], [4.85, 0.2, 5.6, 0.2], [5.6, -0.55, 5.6, 0.2]], feast_raju: [[6.35, 0.2, 5.6, 0.2]], /* room for his cycle behind him */ // two camps, two people talking, and a plate or a lantern in the middle: see events.js
  shed_dry: [[-10.35, -0.75, -8, 0.4]], // under Mallika's roof
  stop_dry: [[6.6, -49.3, 6.6, -46], [7.5, -49.2, 7.5, -46], [8.4, -49.3, 8.4, -46]], // under the tin roof of the bus stop, looking out at the road (already where it stands)
  shed: [[-8.5, -0.47, -8.5, 0.42], [-7.0, 1.6, -8.4, 0.42]], pond: [[-56.4, 29.8, -66, 28]], /* on the bank beside the steps, with room to stand in front of her; already where it stands */ lane: [[0.4, 13.4, 0.4, 0], [0.6, -5, 0.6, 9]], fields: [[17, 9, 30, 12]],
  home_shivnath: [[-6.0, 2.4, -8, 6]], home_savitri: [[-6.0, 2.4, -8, 6]], home_girdhari: [[11.8, -5.5, 14, -7]], home_gupta: [[4.6, 9.8, 7, 7]], home_raju: [[-30.9, 40.7, -27, 41]], home_mallika: [[-10.8, 0.05, -13, 0.05]], // Raju and Suman live in the mohalla, a house each (already where they stand)
  home_suman: [[-28.6, 52.7, -28.6, 50]], home_kiran: [[-6.0, 2.4, -8, 6]], home_mla: [[-0.05, 4.0, -0.9, 3.0]], // the MLA lives in his car: see mla.js
  ...PLACES_MORE, // where things are used: the cart, the stove, the seats, the sweeping. All of them are in spots.js
};
settle(PLACES, {
  office: ['panchayat', 'pump', 'pump_line', 'peepal', 'pump_fix', 'read_out', 'read_to', 'mla_front', 'mla_side', 'mla_window', 'home_mla'],
  home: ['shed_mallika', 'wed_dance', 'wed_clap', 'wed_row', 'wed_side', 'wed_left', 'wed_right', 'wed_between', 'push', 'push_call', 'wed_kiran', 'wed_kiran_dry', 'wed_kiran_split', 'wed_kiran_gate', 'shed_dry', 'shed', 'home_shivnath', 'home_savitri', 'home_kiran', 'home_mallika'],
}); // everything else is on the chowk, which did not move
const SITS = SPOTS.sits, seatOf = b => SITS[`${b.place}_${b.id}`]; // who has a seat of their own at a place
export const GUESTS = ['suman', 'kiran', 'mla']; // people without a day of their own. They stay out of sight until something needs them: a bad pump, the wedding, the visit
// From this hour on: [hour, place, doing, mood]
export const DAY = {
  shivnath: [[6, 'shed', 'wash_buffalo', 'calm'], [9, 'panchayat', 'stand', 'annoyed'], [13, 'peepal', 'sit', 'calm'], [16, 'stall', 'talk', 'warm'], [20, 'home_shivnath', 'sleep']],
  savitri: [[6, 'pump', 'pump_water', 'calm'], [9, 'home_savitri', 'sleep'], [9.6, 'panchayat', 'stand', 'calm'], [11.2, 'cart', 'buy', 'calm'], [12, 'chulha', 'cook', 'calm'], [13.2, 'home_savitri', 'sleep'], [15, 'mandir', 'pray', 'calm'], [18, 'home_savitri', 'sleep']],
  phool: [[6, 'home_phool', 'sleep'], [7, 'cart', 'sell', 'warm'], [19, 'home_phool', 'sleep']],
  girdhari: [[6, 'sweep_stall', 'sweep', 'calm'], [6.6, 'stall', 'make_tea', 'warm'], [21, 'home_girdhari', 'sleep']],
  gupta: [[6, 'home_gupta', 'sleep'], [8, 'tent_house', 'count_chairs', 'doubtful'], [17, 'stall', 'talk', 'warm'], [20, 'home_gupta', 'sleep']],
  raju: [[6, 'home_raju', 'sleep'], [7, 'lane', 'cycle', 'worried'], [9, 'stall', 'talk', 'warm'], [11, 'repair', 'mend', 'calm'], [13.5, 'fields', 'stand', 'calm'], [15, 'lane', 'cycle', 'worried'], [17, 'stall', 'talk', 'warm'], [19, 'home_raju', 'sleep']],
  mallika: [[6, 'shed', 'stand'], [9, 'pond', 'graze'], [16, 'home_mallika', 'graze']],
};
const FAR = 34, SEEN = 75, QUICK = 5, FASTEST = 7; // metres and metres a second: out of your sight a walk is hurried along, so that crossing the village does not take half the day. See unseen() below
const ROOFS = ['stall_dry', 'shed_dry', 'stop_dry']; // where people wait for the rain to stop: whoever is caught in it runs to the nearest
const PACE = { shivnath: 1.2, savitri: 1.25, girdhari: 1.15, gupta: 1.3, raju: 1.5, mallika: 0.9 }, WIDE = { mallika: 0.95 }, SLIM = 0.3, RIDER = 'raju', RIDE = 2.3; // Raju goes everywhere by cycle, at this many metres a second
const UPSET = { shivnath: 'annoyed', mallika: 'annoyed' }; // the moods of the bath when Shivnath has been insulted
const RAIN = { shivnath: ['shed_dry', 'stand', 'doubtful'], savitri: ['home_savitri', 'sleep'], girdhari: ['stall_dry', 'make_tea', 'warm'], gupta: ['stall_dry', 'talk', 'annoyed'], raju: ['stall_dry', 'talk', 'worried'], phool: ['stall_dry', 'stand', 'worried'], suman: ['home_suman', 'sleep'], mallika: ['shed', 'stand', 'calm'] }; // everyone runs for a roof, except Mallika, who likes it
const AT_THING = new Set(['cook', 'sell', 'sweep']); // done with a thing that stands still, so only at exactly their own spot
const KEEPS = new Set(['push_car', 'dance', 'clap', 'read', 'cook', 'sweep', 'wade', 'vote', 'hold_hands', 'queue']); // what they go on doing even while they speak
const RACKS = { wed_: H.at({ x: -1.7, z: 2.45, yaw: 0.3, near: 4.2 }), push: H.at({ x: -1.3, z: 8.9, yaw: 0.2, near: 2.4 }), mla_: O.at({ x: -2.0, z: 5.2, yaw: 0.2, near: 2.6 }), pond_: { x: POND[0] + 14.5, z: POND[1] - 3.2, yaw: 1.2, near: 4.3 } /* on the path, before the bank */, read_: O.at({ x: -2.8, z: 0.4, yaw: -0.8, near: 2.8 }) }; // Raju does not cycle into a wedding: he leaves it here, or wherever he is `near` metres before his place, and walks the last bit
export const TIGHT = new Set(['push', 'wed_left', 'wed_right', 'stall_dry', 'stop_dry', 'pump', 'repair', 'stall_girdhari', 'stall_dry_girdhari', ...Object.keys(PLACES_MORE)]); // places people squeeze into
const snug = b => TIGHT.has(b.place) || TIGHT.has(`${b.place}_${b.id}`), WORK = { wave: 'wave',make_tea: 'brew', count_chairs: 'count', pray: 'pray', mend: 'mend', show_bill: 'page', sign: 'page', whisper: 'whisper', feast: 'feast', huddle: 'huddle', dance: 'dance', clap: 'clap', push_car: 'push', dine: 'dine', read: 'read', sell: 'sell', buy: 'choose', cook: 'cook', sweep: 'sweep', wade: 'wade', fill_hole: 'fill', vote: 'vote', hold_hands: 'hands', pay: 'pay', pay_coin: 'pay', /* one coin instead of notes: see items.js */ queue: 'queue' }, SEEDED = new Set(['wade', 'fill', 'vote', 'pay', 'queue', 'sell', 'argue', 'whisper', 'feast', 'dance', 'clap', 'push', 'dine']); // what the body does for each kind of work: see acts.js
function thirst(who, hour, water) { // what a bad pump does to the day: one more try before lunch while it coughs, and a line of empty pots once it is dry
  if (water === 'cough' && hour >= 11 && hour < 13) who.savitri = { place: 'pump', doing: 'pump_water', mood: 'worried' };
  if ((water === 'cough' && hour >= 11 && hour < 13) || (water === 'dry' && hour >= 13 && hour < 15.5)) who.suman = { place: 'pump_fix', doing: 'mend', mood: 'doubtful' }; if (water !== 'dry') return;
  if (who.shivnath.doing === 'wash_buffalo') who.shivnath = { place: 'shed', doing: 'stand', mood: 'annoyed' }; if (hour < 7 || hour >= 10) return; const fight = hour >= 8.4;
  who.savitri = { place: 'pump', doing: 'pump_water', mood: 'worried' }; who.girdhari = { place: 'pump_line', doing: fight ? 'argue' : 'queue', mood: fight ? 'annoyed' : 'worried' }; /* nobody sleeps late when the water has to be fetched from the other end of the village */ who.gupta = { place: 'pump_line', doing: fight ? 'argue' : 'queue', mood: 'annoyed' };
}
export const ordersAt = (hour, upset = false, rain = false, water = 'good') => { const who = calm(hour); thirst(who, hour, water); if (rain) for (const [id, [place, doing, mood = 'calm']] of Object.entries(RAIN)) if (who[id].doing !== 'sleep') who[id] = { place, doing, mood }; if (upset) for (const [id, mood] of Object.entries(UPSET)) if (who[id].place === 'shed') who[id].mood = mood; return who; };
const calm = hour => Object.fromEntries([...GUESTS.map(id => [id, [[0, `home_${id}`, 'sleep']]]), ...Object.entries(DAY)].map(([id, list]) => { const [, place, doing, mood = 'calm'] = list.findLast(l => l[0] <= hour) || list[list.length - 1]; return [id, { place, doing, mood }]; }));

export function createFolk({ nav, floor, blocks: chairs, solid = [], you = [], quiet = () => [] }) { // solid: things that never move ({ x, z, r }); you: people who are not villagers ({ pos }); quiet: spots the story needs empty ({ x, z, r })
  const { n, s } = nav, X = i => nav.x0 + i * s, Z = j => -(nav.y0 + j * s), I = x => clamp(Math.round((x - nav.x0) / s), 0, n - 1), J = z => clamp(Math.round((-z - nav.y0) / s), 0, n - 1);
  // How many cells each cell is from the nearest wall or steep step, up to 6
  const room = new Uint8Array(n * n).fill(6), h = nav.h; let ring = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = j * n + i; if (h[c] <= -900 || nav.k?.charCodeAt(c) === 51 /* the pond's shallows (kind 3 in world/nav.py) are open to you, not to them: villagers who go into the water are led there by dips() */ || (i + 1 < n && Math.abs(h[c + 1] - h[c]) > 30) || (j + 1 < n && Math.abs(h[c + n] - h[c]) > 30)) { room[c] = 0; ring.push(c); } }
  for (let d = 1; d < 6; d++) { const next = []; for (const c of ring) { const i = c % n; for (const k of [i ? c - 1 : -1, i < n - 1 ? c + 1 : -1, c - n, c + n]) if (k >= 0 && k < n * n && room[k] > d) { room[k] = d; next.push(k); } } ring = next; }
  const extra = [], blocks = { *[Symbol.iterator]() { yield* chairs; yield* solid; yield* extra; } }; // extra: what an event leaves in the way
  let shut = new Uint8Array(n * n); // cells under chairs and in the story's quiet spots, worked out again for each walk
  const close_ = wide => { shut = new Uint8Array(n * n); for (const b of [...blocks, ...quiet(), ...you.map(p => ({ x: p.pos.x, z: p.pos.z, r: 0.4 }))]) { /* you count too: someone standing still in the lane is walked round */ const r = b.r + wide; for (let j = J(b.z + r); j <= J(b.z - r); j++) for (let i = I(b.x - r); i <= I(b.x + r); i++) if (Math.hypot(X(i) - b.x, Z(j) - b.z) < r) shut[j * n + i] = 1; } };
  const need = id => (WIDE[id] ? 4 : 2);
  // People keep to the lanes and the trodden yards: open ground costs more to cross, and standing crops much more (nav.k, from world/nav.py)
  const ground = new Float32Array(n * n).fill(1); if (nav.k) for (let c = 0; c < n * n; c++) ground[c] = [1, 2.6, 6][nav.k.charCodeAt(c) - 48] ?? 1;

  // Shortest walk from a to b that prefers the middle of open ground. If b cannot be reached it goes to the nearest place that can.
  const cost = new Float32Array(n * n), from = new Int32Array(n * n), allow = new Uint8Array(n * n), done = new Uint8Array(n * n);
  // The lanes as a net of points (nav.lanes, from world/layout.py). A walk across the village is first found along this net, and then worked out
  // step by step only inside a strip round that line: that is quick, and it keeps people on the lanes, as villagers would be.
  const net = { P: [], E: [] }; for (const line of nav.lanes || []) line.forEach(([x, z], i) => { net.P.push([x, z]); net.E.push([]); if (i) { const a = net.P.length - 1; net.E[a].push(a - 1); net.E[a - 1].push(a); } });
  for (let a = 0; a < net.P.length; a++) for (let b = a + 2; b < net.P.length; b++) if (Math.hypot(net.P[a][0] - net.P[b][0], net.P[a][1] - net.P[b][1]) < 3 && !net.E[a].includes(b)) { net.E[a].push(b); net.E[b].push(a); } // where lanes meet
  const onNet = (x, z) => { let best = -1, d = 1e9; for (let i = 0; i < net.P.length; i++) { const q = Math.hypot(net.P[i][0] - x, net.P[i][1] - z); if (q < d) { d = q; best = i; } } return best; };
  function lanes(ax, az, bx, bz) { // the points of the net from the lane nearest a to the lane nearest b
    const A = onNet(ax, az), B = onNet(bx, bz); if (A < 0) return null; const far = new Float32Array(net.P.length).fill(Infinity), back = new Int32Array(net.P.length).fill(-1), open = [A]; far[A] = 0;
    while (open.length) { let m = 0; for (let i = 1; i < open.length; i++) if (far[open[i]] < far[open[m]]) m = i; const c = open.splice(m, 1)[0]; if (c === B) break; for (const k of net.E[c]) { const w = far[c] + Math.hypot(net.P[c][0] - net.P[k][0], net.P[c][1] - net.P[k][1]); if (w < far[k]) { if (far[k] === Infinity) open.push(k); far[k] = w; back[k] = c; } } }
    if (far[B] === Infinity) return null; const out = []; for (let c = B; c >= 0; c = back[c]) out.push(net.P[c]); return out.reverse();
  }
  const strip = (pts, r) => { for (let q = 0; q < pts.length - 1; q++) { const [x0, z0] = pts[q], [x1, z1] = pts[q + 1], m = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (r * 0.5))); for (let s = 0; s <= m; s++) { const x = x0 + (x1 - x0) * s / m, z = z0 + (z1 - z0) * s / m; for (let j = J(z + r); j <= J(z - r); j++) allow.fill(1, j * n + I(x - r), j * n + I(x + r) + 1); } } }; // squares along the line: cheap, and a little more room does no harm
  function route(id, ax, az, bx, bz, tight = false) { // tight: squeeze past furniture, to get in out of the rain
    close_(WIDE[id] || SLIM); const span = Math.hypot(bx - ax, bz - az), way = span > 24 ? lanes(ax, az, bx, bz) : null; let wide = way ? 6 : span <= 24 ? span / 2 + 12 : 0, best, near; // wide: half the width of the strip that is searched, in metres; 0 is everywhere
    const wants = need(id), SQUEEZE = 24, /* cells: they squeeze only over the last 6 m, where the furniture is, and keep clear of walls on the long walk there */ A =J(az) * n + I(ax), B = J(bz) * n + I(bx), bi = B % n, bj = (B - bi) / n;
    for (let pass = 0; pass < 2; pass++) {
    if (!wide) allow.fill(1); else { allow.fill(0); strip(way ? [[ax, az], ...way, [bx, bz]] : [[ax, az], [bx, bz]], wide); if (way) { strip([[ax, az], [ax, az]], 12); strip([[bx, bz], [bx, bz]], 12); } }
    cost.fill(Infinity); done.fill(0); const heap = [], keys = [];
    const push = (c, k) => { let i = heap.length; heap.push(c); keys.push(k); while (i) { const p = (i - 1) >> 1; if (keys[p] <= k) break; heap[i] = heap[p]; keys[i] = keys[p]; i = p; } heap[i] = c; keys[i] = k; };
    const pop = () => { const top = heap[0], c = heap.pop(), k = keys.pop(); if (heap.length) { let i = 0; for (;;) { let m = 2 * i + 1; if (m >= heap.length) break; if (m + 1 < heap.length && keys[m + 1] < keys[m]) m++; if (keys[m] >= k) break; heap[i] = heap[m]; keys[i] = keys[m]; i = m; } heap[i] = c; keys[i] = k; } return top; };
    const left = c => { const i = c % n; return Math.hypot(i - bi, (c - i) / n - bj); }; cost[A] = 0; from[A] = -1; push(A, left(A)); best = A; near = left(A);
    while (heap.length) {
      const c = pop(); if (done[c]) continue; done[c] = 1; const l = left(c); if (l < near) { near = l; best = c; } if (c === B) break; const i = c % n, j = (c - i) / n;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if ((!di && !dj) || i + di < 0 || j + dj < 0 || i + di >= n || j + dj >= n) continue; const k = c + dj * n + di; if (done[k] || !allow[k]) continue;
        const min = tight && left(k) < SQUEEZE ? 1 : wants, narrow = room[k] < min || shut[k]; if (narrow && !(room[k] >= 1 && (room[c] < min || shut[c]))) continue; // someone already standing in a tight spot may walk out of it
        const w = cost[c] + Math.hypot(di, dj) * ground[k] * (room[k] >= 5 ? 1 : 1 + (5 - room[k]) * 0.25); if (w < cost[k]) { cost[k] = w; from[k] = c; push(k, w + left(k) * 1.25); } // a little greedy, so a walk across the whole village is found quickly
      }
    }
    if (near < 1.5 || !wide) break; wide = way ? 14 : 0; // it could not be reached inside the strip: look once more, wider
    }
    const cells = []; for (let c = best; c >= 0; c = from[c]) cells.push(c); cells.reverse();
    const sees = (a, b) => { const ai = a % n, aj = (a - ai) / n, ci = b % n, cj = (b - ci) / n, m = Math.ceil(Math.hypot(ci - ai, cj - aj) * 2); for (let q = 1; q < m; q++) { const c = Math.round(aj + (cj - aj) * q / m) * n + Math.round(ai + (ci - ai) * q / m); if (room[c] < (tight && Math.hypot(c % n - bi, Math.floor(c / n) - bj) < SQUEEZE ? 1 : wants) || shut[c]) return false; } return true; };
    const out = []; for (let i = 0; i < cells.length - 1;) { let k = Math.min(cells.length - 1, i + 40); while (k > i + 1 && !sees(cells[i], cells[k])) k--; const c = cells[k]; out.push([X(c % n), Z((c - (c % n)) / n)]); i = k; } // straight lines instead of a staircase
    return { path: out, reached: near < 1.5 };
  }

  const all = new Map(), circles = b => (WIDE[b.id] ? [-0.65, 0.65].map(k => ({ x: b.pos.x + Math.sin(b.yaw) * k, z: b.pos.z + Math.cos(b.yaw) * k, r: 0.42 })) : [{ x: b.pos.x, z: b.pos.z, r: SLIM }]);
  const bodies = () => [...all.values()].filter(b => b.out).flatMap(b => circles(b).map(c => ({ ...c, id: b.id }))).concat(parked && !all.get(RIDER)?.riding ? [{ x: parked.x, z: parked.z, r: 0.3, id: RIDER }] : []);
  let parked = null; // where the cycle stands, or null while it is lying somewhere
  const park = b => { // beside him, or behind him when beside is a wall or someone's standing spot
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw), put = (x, z, turned = 0) => ({ x: b.pos.x + c * x + s * z, z: b.pos.z - s * x + c * z, yaw: b.yaw + turned }), ends = p => [-0.75, 0, 0.75].map(k => [p.x + Math.sin(p.yaw) * k, p.z + Math.cos(p.yaw) * k]);
    const others = [...(PLACES[b.place] || []).filter((_, i) => i !== b.slot).map(([x, z]) => ({ x, z, r: 0.2 })), ...extra], list = [put(0.5, 0), put(-0.5, 0), put(0, -0.7, Math.PI / 2)];
    const rack = RACKS[Object.keys(RACKS).find(k => b.place.startsWith(k))]; if (rack && Math.hypot(b.pos.x - rack.x, b.pos.z - rack.z) > 1) { parked = { ...rack }; return; }
    parked = list.find(p => ends(p).every(([x, z]) => floor(x, z) !== null && others.every(o => Math.hypot(x - o.x, z - o.z) > o.r + 0.3))) || list.find(p => floor(p.x, p.z) !== null) || list[0];
  };
  const free = (b, x, z) => { // a step never goes into a wall, a chair or a person, but moving away from one is always allowed
    const y = floor(x, z); if (y === null || Math.abs(y - b.pos.y) > 0.36) return false; const mine = WIDE[b.id] ? 0.55 : SLIM, d0 = o => Math.hypot(b.pos.x - o.x, b.pos.z - o.z);
    return [...blocks, ...you.map(p => ({ x: p.pos.x, z: p.pos.z, r: 0.35 })), ...(b.ghost > 0 ? [] : bodies().filter(o => o.id !== b.id))].every(o => { const d = Math.hypot(x - o.x, z - o.z); return d > o.r + mine || d > d0(o); });
  };
  const spot = b => { // the first free standing spot at the place, keeping the one already taken
    const own = `${b.place}_${b.id}`, list = PLACES[own] || PLACES[b.place], taken = new Set([...all.values()].filter(o => o !== b && !PLACES[own] && o.place === b.place && !PLACES[`${o.place}_${o.id}`]).map(o => o.slot)); let k = 0; while (taken.has(k) && k < list.length - 1) k++; b.slot = k; return list[k];
  };
  function send(b, { place, doing = 'stand', mood = 'calm' }) {
    if (b.place === 'pump' && place !== 'pump' && b.doing === 'pump_water' && b.arrived && b.person?.actor && folk.water !== 'dry') b.load = true; // leaves with a full pot
    if (b.doing === 'buy' && b.arrived && place !== b.place) b.bag = true; // and home from the cart with a full bag
    b.doing = doing; b.mood = mood; if (b.place === place || !PLACES[place]) { if (b.arrived) b.out = doing !== 'sleep'; return; } b.place = place; b.slot = -1; const at = spot(b); b.face = [at[2], at[3]]; b.goal = [at[0], at[1]]; b.path = null; b.ask = 0; b.arrived = false; b.out = true;
  }
  function got(b) { // there. Someone on a milk round turns back and rides the lane again
    if (b.doing === 'cycle' && parked && b.place === 'lane') { b.laps++; b.slot = 1 - Math.min(1, b.slot); const at = PLACES.lane[b.slot]; b.goal = [at[0], at[1]]; b.path = null; b.ask = 0.8; b.best = undefined; return; }
    b.arrived = true; b.load = b.bag = false; b.goal = null; b.best = undefined; if (b.riding) park(b); b.riding = false; if (b.doing === 'sleep') b.out = false;
  }
  // Far from you, or behind the camera, nobody sees how fast someone walks. Within FAR metres everyone walks properly; up to SEEN metres they do so as long as the camera looks their way.
  const view = new T.Frustum(), lens = new T.Matrix4(); let looking = false;
  const unseen = b => { const me = you[0]?.pos; if (!me) return false; const d = Math.hypot(b.pos.x - me.x, b.pos.z - me.z); return d > SEEN || (d > FAR && !(looking && view.containsPoint(b.pos))); };
  const called = b => !!(folk.plus?.[b.id] && b.goal && !WIDE[b.id] && Math.hypot(b.goal[0] - b.pos.x, b.goal[1] - b.pos.z) > 12); // sent for from far off (a meeting, the MLA, the wedding), they step out briskly until they are nearly there
  // Caught in the rain: the nearest roof that still has room, unless their own is nearly as near
  const roofFor = (b, own) => { const far = p => Math.hypot(PLACES[p][0][0] - b.pos.x, PLACES[p][0][1] - b.pos.z), room = p => [...all.values()].filter(o => o !== b && o.roof === p).length < PLACES[p].length; const best = ROOFS.filter(room).sort((p, q) => far(p) - far(q))[0] || own; return far(own) < far(best) + 12 ? own : best; };
  const there = b => { if (b.far) b.fetch = 99; else got(b); }; // the way to the cycle may end beside it, or short of it: either way he rides from here
  function step(b, dt) {
    if (folk.hail === b.id) { b.speed = 0; return; } // you are talking to them: whatever they were doing waits
    const post = b.arrived && AT_THING.has(b.doing) && !b.act && (PLACES[`${b.place}_${b.id}`] || PLACES[b.place])?.[b.slot]; b.off = !!post && Math.hypot(post[0] - b.pos.x, post[1] - b.pos.z) > 0.35; if (b.off && (b.back = (b.back || 0) + dt) > 1.5 && you.every(p => Math.hypot(p.pos.x - post[0], p.pos.z - post[1]) > 0.7)) { b.back = 0; b.arrived = false; b.goal = post.slice(0, 2); b.path = null; b.ask = 0; } // somebody stood on their place when they came: they wait beside it, and take it as soon as it is free
    if ((b.sit > 0.05 || b.wet > 0) && !b.arrived) { b.speed = 0; return; } // first they get up, or out of the water
    if (b.id === RIDER) { const rack = b.goal && RACKS[Object.keys(RACKS).find(k => b.place.startsWith(k))], walks = rack && (b.onFoot ||= Math.hypot(b.pos.x - rack.x, b.pos.z - rack.z) < 1.2 || Math.hypot(b.goal[0] - b.pos.x, b.goal[1] - b.pos.z) < rack.near); if (!rack) b.onFoot = false; if (walks && b.riding) parked = { x: b.pos.x, z: b.pos.z, yaw: b.yaw };
      const far = !!(parked && b.goal && !walks && !b.riding && Math.hypot(b.pos.x - parked.x, b.pos.z - parked.z) > 1.2 && (b.fetch = (b.fetch || 0) + dt) < 15); if (far !== !!b.far) { b.far = far; b.path = null; b.ask = 0; } if (!far) b.fetch = 0; b.riding = !!(parked && b.goal && !b.arrived && !walks && !far); } // he left it outside, so he walks back to it first
    const pace = Math.min(FASTEST, (b.hurry || (b.riding ? RIDE : b.pace * (folk.rain && !WIDE[b.id] ? 1.6 : called(b) ? 1.5 : 1))) * (unseen(b) ? QUICK : 1));
    if (b.goal && !b.path && (b.ask -= dt) <= 0) { const r = route(b.id, b.pos.x, b.pos.z, ...(b.far ? [parked.x, parked.z] : b.goal), snug(b)); b.path = r.path; b.reached = r.reached; b.tries = 0; b.lateBy = 0; }
    b.ghost = Math.max(0, b.ghost - dt); let want = 0;
    if (b.path?.length) {
      const [x, z] = b.path[0], d = Math.hypot(x - b.pos.x, z - b.pos.z), last = b.path.length === 1; if (d < (last ? 0.12 : 0.35)) b.path.shift();
      else {
        const dir = Math.atan2(x - b.pos.x, z - b.pos.z), off = Math.abs(turn(b.yaw, dir)); want = pace * (last ? clamp(d * 1.6, 0.35, 1) : 1) * (WIDE[b.id] ? clamp(1.2 - off, 0.15, 1) : clamp(1.5 - off * 0.6, 0.4, 1));
        b.speed += (want - b.speed) * Math.min(1, dt * 4); const m = b.speed * dt; let moved = false;
        for (const a of [0, 0.6, -0.6, 1.2, -1.2, 1.9]) { const nx = b.pos.x + Math.sin(dir + a) * m, nz = b.pos.z + Math.cos(dir + a) * m; if (free(b, nx, nz)) { b.pos.x = nx; b.pos.z = nz; b.yaw += turn(b.yaw, dir + a) * Math.min(1, dt * (WIDE[b.id] ? 1.8 : 6)); moved = true; break; } }
        if (!moved) b.speed = 0; b.lateBy = d < (b.best ?? 1e9) - 0.05 ? 0 : b.lateBy + dt; b.best = Math.min(b.best ?? 1e9, d); // no nearer for a while means something is in the way
        if (b.lateBy > 3) { b.path = null; b.ask = 0.2; b.best = undefined; b.lateBy = 0; b.ghost = 2.5; } // look for another way, and squeeze past other villagers meanwhile
      }
      if (b.path && !b.path.length) there(b); else if (b.path && d < (last ? 0.12 : 0.35)) b.best = undefined;
    } else { b.speed = 0; if (b.path && b.goal) there(b); }
    b.pos.y += ((floor(b.pos.x, b.pos.z) ?? b.pos.y) - b.pos.y) * Math.min(1, dt * 12);
  }
  function passer(b, dt) { // someone walking past turns heads: the eyes follow for a few seconds, then lose interest
    b.bored = Math.max(0, (b.bored || 0) - dt); if (b.bored > 0) return null; let best = null, d0 = 6; for (const o of [...all.values(), ...you]) { if (o === b || (o.id && !o.out) || (o.speed ?? 1) < 0.4) continue; const d = Math.hypot(o.pos.x - b.pos.x, o.pos.z - b.pos.z); if (d < d0 && d > 0.8 && Math.abs(turn(b.yaw, Math.atan2(o.pos.x - b.pos.x, o.pos.z - b.pos.z))) < 1.7) { best = o; d0 = d; } }
    if (!best) { b.stare = 0; return null; } b.stare = (b.stare || 0) + dt; if (b.stare > 2.5 + b.seed % 2) { b.stare = 0; b.bored = 6 + b.seed % 5; return null; } return b.stare > 0.35 ? best.pos : null;
  }
  function handOf(b) { // the point between b and whoever holds b's hand: the nearest person doing the same at the same place, no further than two arms reach
    let o = null, d0 = 1.5; for (const c of all.values()) if (c !== b && c.out && c.arrived && c.doing === 'hold_hands' && c.place === b.place) { const d = Math.hypot(c.pos.x - b.pos.x, c.pos.z - b.pos.z); if (d < d0) { d0 = d; o = c; } } if (!o) return undefined;
    const x = (o.pos.x + o.shift.x - b.pos.x - b.shift.x) / 2, z = (o.pos.z + o.shift.z - b.pos.z - b.shift.z) / 2, c = Math.cos(b.yaw), s = Math.sin(b.yaw); return { x: x * c - z * s, y: 0.86 + (o.pos.y + o.shift.y - b.pos.y - b.shift.y) / 2, z: x * s + z * c };
  }
  function seated(b, seat, dt) { // they stand in front of the seat, turn their back to it, and sit down; `b.pos` stays where they stood, so nobody walks through their knees
    const S = b.chair, ready = seat && Math.abs(turn(b.yaw, S.yaw)) < 0.25, h = Math.min(0.45, S.top - b.pos.y); b.sit = clamp(b.sit + (ready || (seat && b.sit > 0.3) ? dt : -dt) * 1.6, 0, 1); const k = b.sit * b.sit * (3 - 2 * b.sit); if (b.sit > 0 && seat) b.person.actor.sit(h); else b.person.actor.stand();
    b.shift.set((S.at[0] - b.pos.x) * k, (S.top - h - b.pos.y) * k, (S.at[1] - b.pos.z) * k); if (!seat && b.sit === 0) b.chair = null;
  }
  function dips(b, dt) { // from the edge into the water, and back out before going anywhere else. `b.pos` stays on the edge. Returns true while the legs are walking
    const own = folk.into[`${b.place}_${b.id}`] || folk.into[b.place], goes = own && b.arrived && b.doing !== 'sleep'; if (goes) b.dip = own; if (!b.dip) return false;
    const was = b.wet, D = b.dip, far = Math.hypot(D[0] - b.pos.x, D[1] - b.pos.z), k0 = clamp(b.wet + (goes ? 1 : -1) * dt * 0.75 / far, 0, 1); b.wet = goes && WIDE[b.id] ? 1 : k0; const k = b.wet, moves = k !== was; /* Mallika has been in there all night */
    b.shift.set((D[0] - b.pos.x) * k, (D[2] - b.pos.y) * T.MathUtils.smoothstep(k, 0.1, 0.8), (D[1] - b.pos.z) * k); if (moves || k > 0) { const a = moves ? Math.atan2(D[0] - b.pos.x, D[1] - b.pos.z) + (goes ? 0 : Math.PI) : Math.atan2(D[3] - D[0], D[4] - D[1]), d = turn(b.yaw, a); b.yaw += Math.sign(d) * Math.min(Math.abs(d), dt * 3); } if (!goes && k === 0) b.dip = null; return moves;
  }
  function show(b, t, dt, camera) {
    const { person: p } = b; p.root.visible = b.out; if (!b.out) { b.wet = 0; if (b.dip) { b.dip = null; b.shift.set(0, 0, 0); } return; } let speed = b.speed, look = 0; const steps = dips(b, dt); if (steps) speed = 0.75;
    const me = you[0]?.pos, dx = me ? me.x - b.pos.x : 0, dz = me ? me.z - b.pos.z : 0, near = me && Math.hypot(dx, dz) < 2.6;
    const own = seatOf(b), takes = p.actor && own && b.arrived && !b.act && !folk.taken.has(`${b.place}_${b.id}`) && Math.hypot(b.pos.x - own.spot[0], b.pos.z - own.spot[1]) < 0.6 ? own : null; if (takes) b.chair = own; if (b.chair) seated(b, takes, dt);
    const hailed = folk.hail === b.id && me; if ((b.arrived || hailed) && !b.dip) { const f = hailed ? [me.x, me.z] : b.face, d = turn(b.yaw, b.chair && (takes || b.sit > 0) ? b.chair.yaw : Math.atan2(f[0] - b.pos.x, f[1] - b.pos.z)); if (Math.abs(d) > 0.08) { b.yaw += Math.sign(d) * Math.min(Math.abs(d), dt * (WIDE[b.id] ? 0.7 : 2.4)); speed = 0.5; } }
    if (near && !b.act) look = clamp(turn(b.yaw, Math.atan2(dx, dz)), -0.9, 0.9);
    if (p.actor) {
      // what the body does: something an event asks for, then the cycle, then what they are doing at this place
      const partners = b.arrived && ['talk', 'argue', 'whisper', 'stand', 'sit'].includes(b.doing) ? [...all.values()].filter(o => o.arrived && o.out && o.person?.actor && (o.doing === b.doing || o.doing === 'talk') && o.place === b.place) : [], heard = folk.speaker && folk.speaker !== b.id ? all.get(folk.speaker) : null, listens = !!heard && b.arrived && Math.hypot(heard.pos.x - b.pos.x, heard.pos.z - b.pos.z) < 5; // who is standing together, and whether one of them is speaking right now
      const turnOf = folk.speaker ? folk.speaker === b.id : ['talk', 'argue'].includes(b.doing) && partners.length > 1 && !(me && Math.hypot(dx, dz) < 9 && b.doing === 'talk') && partners[Math.floor(t / 4) % partners.length] === b && t % 4 < 3.4; // whoever is really speaking. Far away, people standing together only look as if they were
      const scrubs = b.arrived && b.doing === 'wash_buffalo' && all.get('mallika')?.arrived && all.get('mallika').place === 'shed', argues = b.arrived && b.doing === 'argue' && (turnOf || partners.length < 2), pumps = b.arrived && b.doing === 'pump_water' && b.slot === 0 && folk.lever, weighs = b.doing === 'sell' && b.arrived && [...all.values()].some(o => o.arrived && o.doing === 'buy' && o.place === b.place), act = b.act || (b.ride > 0.02 ? 'ride' : scrubs ? 'scrub' : argues ? 'argue' : pumps ? 'pump' : b.load ? 'carry' : b.arrived && WORK[b.doing] && !b.off && !steps && !hailed && (folk.speaker !== b.id || KEEPS.has(b.doing)) ? (weighs ? 'weigh' : WORK[b.doing]) : !b.arrived && !b.script ? b.walkAct : null);
      b.force += ((b.mood === 'annoyed' ? 1 : 0) - b.force) * Math.min(1, dt * 1.5); if (act) p.actor.act = ACTS[act]; p.actor.on = b.act ? b.on : act === 'ride' ? b.ride : p.actor.on + ((act ? 1 : 0) - p.actor.on) * Math.min(1, dt * 5);
      if (pumps) { const ax = folk.lever.at.x - b.pos.x, az = folk.lever.at.z - b.pos.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw); b.grip = { x: ax * c - az * s, y: folk.lever.at.y - b.pos.y, z: ax * s + az * c }; }
      p.actor.carry(b.bag ? LOADS.bag : null); if (act) p.actor.with = b.act && b.with !== undefined ? b.with : act === 'pump' ? b.grip : act === 'ride' ? { foot: folk.cycle.foot } : act === 'hands' ? handOf(b) : SEEDED.has(act) ? b.seed : act === 'scrub' ? b.force : undefined; if (b.act || b.ride > 0.5) speed = 0;
      if (scrubs && folk.spray && (b.drip -= dt * (1 + 2.5 * b.force)) < 0) { b.drip = 0.4; const x = b.pos.x + Math.sin(b.yaw) * 0.62, z = b.pos.z + Math.cos(b.yaw) * 0.62; folk.spray.water(x, b.pos.y + 1.02, z, b.force > 0.5 ? 9 : 4); }
      const talker = heard || (!folk.speaker && !turnOf && ['talk', 'argue'].includes(b.doing) && partners.length > 1 && t % 4 < 3.4 ? partners[Math.floor(t / 4) % partners.length] : null), eyes = hailed || (near && !listens && !act) ? null : (listens || partners.length > 1) && talker && talker !== b ? talker.pos : !act && b.arrived ? passer(b, dt) : null; if (eyes) look = clamp(turn(b.yaw, Math.atan2(eyes.x - b.pos.x, eyes.z - b.pos.z)), -1, 1); // eyes on whoever speaks, or on whoever walks past
      p.actor.hears = listens || !!hailed || (!!talker && talker !== b); p.actor.manner.mood = b.mood;
      p.actor.speed = speed; p.actor.gestureGoal = act ? 0 : turnOf ? 0.8 : 0; p.actor.aimLook.set(look, b.arrived && b.doing === 'pray' ? 0.35 : 0); p.face.talking = turnOf && !(b.doing === 'argue' && !folk.speaker && me && Math.hypot(dx, dz) < 9); p.face.mood = b.mood;
    } else { p.speed = speed; p.look += (clamp(look, -0.6, 0.6) - p.look) * Math.min(1, dt * 2); const low = b.graze ? 1 : b.nod !== null ? b.nod : b.arrived && b.doing === 'graze' && !near ? 0.5 + 0.5 * Math.sign(Math.sin(t * 0.25 + 1)) : 0; p.head += (low - p.head) * Math.min(1, dt * 1.2); p.rough += ((b.mood === 'annoyed' ? 1 : 0) - p.rough) * Math.min(1, dt * 2); }
    p.root.position.copy(b.pos); p.root.position.add(b.shift); p.root.position.y += b.lift; p.root.rotation.y = b.yaw; p.update(t + b.seed, dt, camera);
    if (p.actor && b.arrived && !b.act) folk.tools?.[WORK[b.doing]]?.(b, p.actor);
    if (b.load && folk.pot) { p.actor.b.head.getWorldPosition(folk.pot.position); folk.pot.position.y += 0.2; folk.pot.rotation.y = b.yaw; carried = true; }
  }
  let carried = false; // a pot is on someone's head in this frame
  // The cycle is under Raju while he rides and beside him when he gets off; in between it slides from one to the other.
  function wheel(dt) {
    const b = all.get(RIDER), c = folk.cycle; if (!b || !c) return; b.ride = clamp(b.ride + dt * (b.riding ? 2.4 : -2.4), 0, 1); if (!parked) { b.ride = 0; return; }
    const k = b.ride * b.ride * (3 - 2 * b.ride), y = floor(parked.x, parked.z) ?? b.pos.y; c.root.visible = true; c.root.position.set(parked.x + (b.pos.x - parked.x) * k, y + (b.pos.y - y) * k, parked.z + (b.pos.z - parked.z) * k);
    const bent = turn(b.was ?? b.yaw, b.yaw) / Math.max(dt, 1e-3); b.was = b.yaw; b.tilt += (clamp(-bent * 0.12, -0.22, 0.22) - b.tilt) * Math.min(1, dt * 5); c.root.rotation.y = parked.yaw + turn(parked.yaw, b.yaw) * k; c.tip.rotation.z = b.tilt * k + 0.11 * (1 - k); if (b.riding) c.turnBy(b.speed * dt);
  }

  const folk = {
    all, route, extra, into: {}, /* places from which people go on into the water: INTO in story.js, set by main.js */ hour: 6, day: 1, running: true, orders: null, plus: null, /* plus: what an event of the day changes in the built-in day, see events.js */ upset: false, rain: false, water: 'good', speaker: null, hail: null, /* who you are talking to: they stop and turn to you */ cycle: null, spray: null, lever: null, pot: null, tools: null, taken: new Set(), /* names of villagers' seats in spots.js that you or Pintu are sitting on */ // orders: set this to village.step().who and the built-in day is ignored. upset: Shivnath has been insulted
    get parked() { return parked; }, set parked(v) { parked = v; }, park() { const b = all.get(RIDER); if (b) { park(b); b.ride = 0; } },
    // An event sends someone to a spot of its own ([x, z, look at x, look at z]) and holds them there until it lets go.
    sendTo(id, at, { doing = 'stand', mood = 'calm', pace = null, act = null, wait = 0 } = {}) { const b = all.get(id); if (b) Object.assign(b, { place: '@', slot: -1, held: true, out: true, arrived: false, goal: [at[0], at[1]], face: [at[2], at[3]], path: null, ask: wait, best: undefined, hurry: pace, walkAct: act, doing, mood }); },
    release(id) { const b = all.get(id); if (b) { b.held = false; b.hurry = null; b.walkAct = null; } },
    // Straight to this hour: everyone is already where they should be.
    jump(hour) {
      folk.hour = hour; const who = folk.orders || { ...ordersAt(hour, folk.upset, folk.rain, folk.water), ...folk.plus };
      for (const b of all.values()) { const o = who[b.id]; if (!o) continue; if (b.chair) { b.sit = 0; b.chair = null; b.shift.set(0, 0, 0); b.person?.actor?.stand(true); } if (b.dip) { b.dip = null; b.wet = 0; b.shift.set(0, 0, 0); } b.place = '?'; b.arrived = false; send(b, o); if (b.goal && o.doing === 'cycle') { b.slot = 1; b.goal = PLACES.lane[1].slice(0, 2); } const things = extra.splice(0), r = b.goal && route(b.id, ...START, ...b.goal, snug(b)).path.at(-1); extra.push(...things); /* nobody really walks here, so a tent in between does not matter */ if (!r) continue; b.pos.set(r[0], floor(...r) ?? 0.05, r[1]); b.yaw = Math.atan2(b.face[0] - r[0], b.face[1] - r[1]); b.riding = false; b.speed = 0; if (b.id === RIDER) park(b); got(b); }
    },
    get blocks() { return bodies().concat(solid, extra); },
    add(id, person) { // everyone starts at their own door
      const [x, z] = PLACES[`home_${id}`][0], b = { id, person, pos: new T.Vector3(x, floor(x, z) ?? 0.05, z), yaw: 0, speed: 0, pace: PACE[id] || 1.1, out: false, arrived: true, place: `home_${id}`, slot: 0, face: PLACES[`home_${id}`][0].slice(2), doing: 'sleep', mood: 'calm', ghost: 0, ask: 0, lateBy: 0, seed: all.size * 1.37, act: null, on: 0, lift: 0, shift: new T.Vector3(), /* where he is drawn, away from where he stands */ ride: 0, tilt: 0, force: 0, drip: 0, laps: 0, script: null, held: false, hurry: null, walkAct: null, graze: false, riding: false, load: false, bag: false, grip: null, with: undefined, wet: 0, dip: null, /* how far into the water, and where to */ sit: 0, chair: null, nod: null }; /* nod: how far an animal's head is down while you feed it */
      const r = route(id, ...START, x, z).path.at(-1); if (r) b.pos.set(r[0], floor(...r) ?? 0.05, r[1]); all.set(id, b); if (id === RIDER) park(b); return b;
    },
    update(t, dt, camera) {
      if (folk.running) { folk.hour += dt / HOUR; if (folk.hour >= 22) { folk.hour = 6; folk.day++; } }
      const who = folk.orders || { ...ordersAt(folk.hour, folk.upset, folk.rain, folk.water), ...folk.plus }; let sent = 0; carried = false; folk.tools?.clear(); wheel(dt);
      looking = !!camera; if (camera) view.setFromProjectionMatrix(lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const b of all.values()) { if (b.script) { b.script(b, dt); if (b.person) show(b, t, dt, camera); continue; } let o = b.held ? null : who[b.id]; if (!folk.rain) b.roof = null; else if (o && ROOFS.includes(o.place)) o = { ...o, place: b.roof ||= roofFor(b, o.place) }; if (o && (o.place !== b.place || o.doing !== b.doing || o.mood !== b.mood) && (o.place === b.place || !sent++)) send(b, o); step(b, dt); if (b.person) show(b, t, dt, camera); } // one new walk a frame, so nothing stutters
      if (folk.pot) folk.pot.visible = carried;
    },
  };
  return folk;
}
