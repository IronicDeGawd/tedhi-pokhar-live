import * as T from 'three';
import { createStage } from './stage.js';
import { buildWorld, SUN_DIR, time } from './world.js';
import { loadCharacter } from './cast.js';
import { loadAnimal } from './animal.js';
import { createFolk, DAY, GUESTS, START } from './folk.js';
import { O, H, POND } from './layout.js';
import { createProps, createSpray, shedBlocks } from './props.js';
import { createCrash } from './crash.js';
import { createSky, rainAt } from './sky.js';
import { createSounds } from './sounds.js';
import { createWater } from './water.js';
import { createPlaces, placeBlocks } from './places.js';
import { createEvents } from './events.js';
import { INTO, pintuQuiet, pumpFor } from './story.js';
import { createTraces } from './traces.js';
import { createWedding } from './wedding.js';
import { createVisit } from './mla.js';
import { createStrays } from './strays.js';
import { ACTS } from './acts.js';
import { createChatter } from './chatter.js';
import { createConverse } from './converse.js';
import { createGame } from './game.js';
import { createChairs } from './chairs.js';
import { createMarker } from './marker.js';
import { createPal } from './pal.js';
import { createLoading } from './loading.js';
import { createSpeed } from './speed.js';
import { createTitle } from './title.js';
import { createMap } from './map.js';
import { createItems } from './items.js';
import { createInteract } from './interact.js';
import { SPOTS, spotBlocks } from './spots.js';

const p = new URLSearchParams(location.search), num = (k, d) => (p.has(k) ? +p.get(k) : d), still = p.has('still');
const quality = num('q', matchMedia('(pointer: coarse)').matches ? 1 : 2);
const loading = createLoading(), stage = createStage({ quality }), { renderer, scene, camera, composer, aimSun } = stage, speed = createSpeed(stage);
const [world, me, pintu] = await Promise.all([buildWorld(scene, renderer, quality > 0 ? 1 : 0.5, loading.bytes('village')), loadCharacter(p.get('me') || 'nikhil', loading.bytes('nikhil')), loadCharacter('pintu', loading.bytes('pintu'))]);
await loading.step(0.82, 'गलियाँ और खेत सज रहे हैं');
stage.people(me.root, pintu.root); scene.add(me.root, pintu.root); // you are Nikhil, the new secretary; Pintu is your office assistant

// ---- where feet can go ------------------------------------------------------------------------------------------------
const nav = world.info.nav;
function floor(x, z) { // height in metres, or null where something is in the way
  if (!nav) return 0.05; const u = (x - nav.x0) / nav.s, v = (-z - nav.y0) / nav.s, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j; if (i < 0 || j < 0 || i >= nav.n - 1 || j >= nav.n - 1) return null;
  const g = (a, b) => nav.h[b * nav.n + a], c = g(Math.round(u), Math.round(v)); if (c <= -900) return null; const k = [g(i, j), g(i + 1, j), g(i, j + 1), g(i + 1, j + 1)].map(h => (h <= -900 ? c : h));
  return ((k[0] * (1 - fu) + k[1] * fu) * (1 - fv) + (k[2] * (1 - fu) + k[3] * fu) * fv) / 100;
}
let laid = 'blocked'; const INSULT = ['returned', 'meeting']; // Shivnath had the chairs put in your room: moving them without asking him is the insult
const [chairs, props] = await Promise.all([createChairs(scene, floor), createProps(scene, world.group, floor)]), spray = createSpray(scene), layout = name => { laid = name; chairs.set(name); folk.upset = INSULT.includes(name); stage.still(); };
const pos = new T.Vector3(num('x', START[0]), 0, num('z', START[1])); pos.y = floor(pos.x, pos.z) ?? 0.05; let yaw = num('yaw', Math.PI), camYaw = num('cy', 0), camPitch = 0.13, camDist = 4.2, vel = 0;
const keys = new Set(), stick = new T.Vector2();
addEventListener('keydown', ev => { if (ev.target.tagName === 'INPUT') return; if (/^(Key[WASD]|Arrow|Shift)/.test(ev.code)) { keys.add(ev.code); if (ev.code.startsWith('Arrow')) ev.preventDefault(); } if (ev.code === 'KeyT') { chatting = !chatting; me.face.mood = chatting ? 'warm' : 'calm'; } }); let chatting = false;
addEventListener('keyup', ev => keys.delete(ev.code)); addEventListener('blur', () => keys.clear());
const cv = renderer.domElement; let drag = null, move = null;
cv.addEventListener('pointerdown', ev => { cv.setPointerCapture(ev.pointerId); if (ev.pointerType === 'touch' && ev.clientX < innerWidth * 0.42 && !move) move = { id: ev.pointerId, x: ev.clientX, y: ev.clientY }; else drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY }; });
cv.addEventListener('pointermove', ev => { if (drag?.id === ev.pointerId) { camYaw -= (ev.clientX - drag.x) * 0.005; camPitch = T.MathUtils.clamp(camPitch + (ev.clientY - drag.y) * 0.004, -0.22, 0.95); drag.x = ev.clientX; drag.y = ev.clientY; } if (move?.id === ev.pointerId) stick.set((ev.clientX - move.x) / 55, (ev.clientY - move.y) / 55).clampLength(0, 1); });
const end = ev => { if (drag?.id === ev.pointerId) drag = null; if (move?.id === ev.pointerId) { move = null; stick.set(0, 0); } }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
cv.addEventListener('wheel', ev => { ev.preventDefault(); camDist = T.MathUtils.clamp(camDist * Math.exp(ev.deltaY * 0.001), 1.1, 9); }, { passive: false });
const hintEl = document.getElementById('hint'); hintEl?.classList.toggle('touch', matchMedia('(pointer: coarse)').matches);

const inp = new T.Vector3(), eye = new T.Vector3(), at = new T.Vector3(), Y = new T.Vector3(0, 1, 0), ray = new T.Raycaster(); const angTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const pushing = () => {
  inp.set((keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + stick.x, 0, (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) + stick.y); return Math.min(1, inp.length());
};
function walk(dt) {
  const go = pushing(), fast = keys.has('ShiftLeft') || keys.has('ShiftRight'); const wet = T.MathUtils.clamp((-0.4 - pos.y) / 0.4, 0, 1); /* 0 on the bank, 1 thigh deep in the pond: water slows you down and nobody runs in it */ vel += (go * (fast && !wet ? 2.5 : 1.45) * (1 - 0.5 * wet) - vel) * Math.min(1, dt * (go > 0.05 ? 8 : 13)); // letting go stops you sooner than pushing gets you going
  if (go > 0.05) { inp.applyAxisAngle(Y, camYaw).normalize(); yaw += angTo(yaw, Math.atan2(inp.x, inp.z)) * Math.min(1, dt * 9); }
  // Walls, Pintu and chairs stop you. Neither he nor a chair ever traps you: you can always move away from what you are already touching.
  const gap = game?.joined ? 0.45 : 0.95, apart = (x, z) => Math.hypot(x - pal.pos.x, z - pal.pos.z); // walking together, he makes way
  if (vel > 0.03) { const s = vel * dt, dx = Math.sin(yaw) * s, dz = Math.cos(yaw) * s, ok = (x, z) => { const h = floor(x, z); return h !== null && Math.abs(h - pos.y) < 0.36 && (apart(x, z) > gap || apart(x, z) > apart(pos.x, pos.z)) && inTheWay.every(b => { const d = Math.hypot(x - b.x, z - b.z); return d > b.r + 0.22 || d > Math.hypot(pos.x - b.x, pos.z - b.z); }); }; let moved = false; for (const [x, z] of [[dx, dz], [dx, 0], [0, dz]]) if ((x || z) && ok(pos.x + x * 1.0, pos.z + z * 1.0)) { pos.x += x; pos.z += z; moved = true; break; } if (!moved) vel *= 0.6; }
  pos.y += ((floor(pos.x, pos.z) ?? pos.y) - pos.y) * Math.min(1, dt * 12); me.actor.speed = vel;
  if (wet > 0.15 && vel > 0.25 && Math.random() < dt * 3.5) { const x = pos.x + Math.sin(yaw) * 0.3, z = pos.z + Math.cos(yaw) * 0.3; spray?.water?.(x, SPOTS.pond.water + 0.03, z, 3); items?.ring(x, SPOTS.pond.water, z); } // your legs push the water: drops and a ring where you step
  me.root.position.copy(pos); me.root.rotation.y = yaw;
}
const inTheWay = { every: f => chairs.blocks.every(f) && folk.blocks.every(f) }; // chairs and villagers stop both of you
const pal = createPal({ person: pintu, pos, floor, blocks: inTheWay, home: O.at({ x: -0.55, z: 4.7, yaw: 0.35 }) }); // he waits on the lane up to the office
// ---- the villagers: they come out of their own doors once their models have arrived, after the game has started ----
const folk = createFolk({ nav, floor, blocks: chairs.blocks, solid: [...shedBlocks, ...placeBlocks, ...spotBlocks], you: [{ pos, get speed() { return vel; } }, pal], quiet: () => [{ x: 3.3, z: -3.4, r: 1.2 }, ...(marker.on ? [{ x: marker.pos.x, z: marker.pos.z, r: 1.6 }] : [])] });
folk.cycle = props.cycle; folk.spray = spray; layout('blocked');
const crash = createCrash({ folk, floor, you: [{ pos }, pal], cycle: props.cycle, spill: props.spill, spray });
// The pradhan's street is a long way from the chowk now, so the morning she bolts is first seen from there: the rough bath, then her run up the lane out of the mohalla.
// The view is back with you at the chowk a few seconds before she arrives. If the bath never starts (nobody there yet), the first camera lets go after a while.
const dawn = { at: 0 }, WITNESS = [
  { from: [H.x(-3.3), 1.55, H.z(3.1)], at: [H.x(-8.3), 1.05, H.z(0.3)], fov: 40, until: () => crash.since > 2.4 || (!crash.due && !crash.on) || performance.now() - dawn.at > 60000 },
  { from: [-24.3, 1.35, 1.9], at: [-31.6, 1.1, 16], fov: 44, ear: [-27, 1, 6], until: () => crash.leg > 9 || !crash.on },
];
// The next morning, a little before eight. The village brain will decide what a day brings; until then an insulted Shivnath always means the crash.
async function morning(kept = () => {}) { // kept: called once it is the new day, to save it
  const veil = document.getElementById('veil'), wait = ms => new Promise(ok => setTimeout(ok, ms)); veil.hidden = false; void veil.offsetWidth; veil.classList.add('on'); await wait(700);
  pal.place(-2.45, 2.95, 1.8, -1); pos.set(-1.5, floor(-1.5, 3.3) ?? 0.05, 3.3); camYaw = -0.72; yaw = camYaw + Math.PI; camPitch = 0.13; vel = 0; // west of the lane, clear of the vegetable cart: the shed is on the left, the tea stall straight ahead
  crash.clean(); folk.day++; const second = folk.day === 2; night(); folk.jump(7.55); if (folk.upset && second) { crash.plan(); dawn.at = performance.now(); watch = [...WITNESS]; } kept(); stage.still(); await wait(1100); veil.classList.remove('on'); setTimeout(() => { veil.hidden = true; if (!folk.upset && second) setTimeout(() => chatter.scene('quiet'), 2500); }, 800);
}
function night() { today = folk.day; if (crash.over) crash.clean(); game?.night(); traces.fresh(); } // a new day has begun
let today = 1; const sounds = createSounds(), places = createPlaces({ scene, props, floor, folk, sounds, you: { pos } }), sky = createSky({ stage, world: world.group, solid: scene.children.filter(o => ['shed', 'mandir', 'repair'].includes(o.name)), lamps: [[4.4, 2.2, -2.7, 9, 11], [5.35, 2.4, -5.6, 7, 9]] }); sky.thunder = sounds.thunder; let shot = null;
const heavens = dt => { // until the first story is over it stays daytime: evening and rain belong to the days after
  if (!sky.fixed && game && !game.alive) folk.hour = Math.min(folk.hour, 16.5); const hour = sky.fixed?.hour ?? folk.hour, rain = sky.fixed?.rain ?? (game?.alive ? rainAt(folk.day, hour) : 0); sky.update(dt, hour, rain); folk.rain = sky.state.rain > 0.35;
  if (game?.alive && !crash.on && quietNow()) { const now = rain ? 'rain' : hour > 19 ? 'night' : null; if (now !== shot) { shot = now; if (now) chatter.scene(now); } }
  sounds.update({ rain: sky.state.rain, night: sky.state.look.stars, covered: Math.max(0, 1 - Math.hypot(pos.x - 5, pos.z + 3.2) / 4) > 0.2 ? 1 : 0 });
};
const water = createWater({ scene, world: world.group, folk, floor, pot: props.pot, spray, sounds, you: { pos } });
const strays = createStrays({ scene, folk, floor, blocks: () => [...chairs.blocks, ...shedBlocks, ...placeBlocks, ...spotBlocks, ...folk.extra], you: { pos, still: () => vel < 0.2 }, pal, sounds });
const wedding = createWedding({ scene, props, floor, folk, sky, sounds, spray, settle: () => stage.still(), you: { pos }, pal });
const visit = createVisit({ scene, props, floor, folk, sounds, settle: () => stage.still(), you: { pos }, pal });
const items = createItems({ scene, props, floor, folk, sounds, spray, you: { pos } });
const events = createEvents({ props, scene, floor, folk, sky, you: { pos }, wedding, visit }); pintu.actor.act = null; folk.into = Object.fromEntries(Object.entries(INTO).map(([k, [x, z, y, ...look]]) => [k, [x, z, floor(x, z) ?? y, ...look]])); /* their feet stand on the pond's real bed where it is shallow enough to have one */
const traces = createTraces({ scene, props, items, floor, folk, chairs, strays, camera, settle: () => stage.still(), you: { pos } }); // what your decisions have left in the village
const village = (t, dt) => {
  heavens(dt); const free = !!game?.alive, busy = crash.on || crash.due, choices = game?.save.choices || {}, h = folk.hour, still = folk.running && free && game.shot; if (still) folk.running = false; // while a chapter is being told, the clock waits
  events.update(dt, { free, busy, layout: laid, speaking: !!chatter?.speaker, day: storyDay(), choices, peace: game?.save.scores.peace, hush: !!game && !quietNow(), strike: !!game?.strike }); water.update(dt, { free, busy, mended: pumpFor(choices) }); places.update(dt); strays.update(t, dt, { free: !!chatter && !chatter.speaker && !crash.on }); crash.update(dt); folk.update(t, dt, camera); spray.update(dt); traces.update(dt, { day: storyDay(), hour: folk.hour, choices, story: events.story, said: events.said }); if (still) folk.running = true;
  if (folk.day !== today) { const natural = folk.day === today + 1 && h > 21; if (natural) night(); else { today = folk.day; if (crash.over) crash.clean(); } } // a test that sets the day by hand does not count as a night
};
const storyDay = () => folk.day - (game?.save.late || 0);
const shadows = (...more) => stage.people(me.root, pintu.root, ...[...folk.all.values()].map(b => b.person.root), ...strays.all.map(b => b.a.root), ...more);
async function built_({ root }) { // pictures sent and shaders built before anyone sees them
  root.traverse(o => { if (o.isMesh) for (const k of ['map', 'normalMap', 'roughnessMap']) if (o.material[k]) renderer.initTexture(o.material[k]); });
  const rt = renderer.getRenderTarget(); renderer.setRenderTarget(composer.inputBuffer); const ready = renderer.compileAsync(root, camera, scene); renderer.setRenderTarget(rt); await ready;
}
async function villagers() {
  for (const id of [...Object.keys(DAY), ...GUESTS]) {
    const person = await (id === 'mallika' ? loadAnimal(id) : loadCharacter(id)).catch(e => console.warn('villager', id, e)); if (!person) continue; // the story goes on without them
    if (person.rig) renderer.initTexture(person.rig.uniforms.uCard.value); await built_(person); person.root.visible = false; scene.add(person.root); folk.add(id, person); shadows(); await new Promise(r => setTimeout(r, 60));
  }
  strays.load(async a => { await built_(a); scene.add(a.root); shadows(a.root); await new Promise(r => setTimeout(r, 60)); }); // the small animals come last
  if (game?.alive && folk.upset && folk.day === 2 && folk.hour < 8.6 && !crash.on && !crash.over) crash.plan(); // someone coming back to a saved game finds the village on the morning after
}
function company(dt) { // Pintu, and Nikhil's glance at him while they stand and talk
  const joined = !!game?.joined && !game.shot && !events.strike, A = pintu.actor, sulks = events.strike && !pal.ask, bops = !sulks && !pal.ask && vel < 0.2 && wedding.pal(), cold = !sulks && !bops && !pal.ask && !!game?.alive && !game.shot && vel < 0.2 && A.speed < 0.1 && !use?.busy && !A.sat && pintuQuiet(storyDay(), game.save.choices); /* unpaid, he waits with folded arms, and says nothing */ if (sulks || bops || cold) { A.act = bops ? ACTS.dance : ACTS.sulk; A.with = 1.1; } pal.back = !!sulks; A.on += ((sulks || bops || cold ? 1 : 0) - A.on) * Math.min(1, dt * 4);
  const M = me.actor, deed = ACTS[game?.deed]; if (deed) { M.act = deed; M.with = 0; M.on += (1 - M.on) * Math.min(1, dt * 4); } else if (!use?.body(dt)) { const does = !use?.busy && wedding.join(dt, vel < 0.2 && !joined && !game?.shot); if (does) { M.act = ACTS[does.act]; M.with = 0; yaw += angTo(yaw, does.yaw) * Math.min(1, dt * 5); } M.on += ((does ? 1 : 0) - M.on) * Math.min(1, dt * 5); if (M.on < 0.01) M.act = null; } // at the wedding you dance, or push. Everything else you do with your hands is in interact.js
  if (A.on < 0.01) A.act = null; // on strike he stands where he is, arms folded
  const { close, toHim } = pal.update(dt, { yaw, vel, joined, game: !!game });
  const speaks = chatting || !!game?.turns.recording, heard = folk.speaker && folk.all.get(folk.speaker), by = p => heard && Math.hypot(heard.pos.x - p.x, heard.pos.z - p.z) < 5; me.face.talking = speaks; M.gestureGoal = speaks ? 0.8 : 0; M.hears = !speaks && (pal.ask === 'say' || !!by(pos)); M.manner.mood = me.face.mood; A.hears = !pal.ask && (speaks || !!by(pal.pos)); A.manner.mood = pintu.face.mood; // Nikhil's hands talk while you do
  if (close && vel < 0.2 && !joined && !use?.busy) me.actor.aimLook.set(T.MathUtils.clamp(angTo(yaw, toHim), -0.9, 0.9), 0);
}
function follow(dt) {
  lens(upright() ? 54 : 38); const sat = me.actor.sat; at.set(pos.x, pos.y + 1.34 - 0.34 * sat, pos.z).add(eye.set(upright() ? 0.15 : 0.42, 0, 0).applyAxisAngle(Y, camYaw)); const cp = Math.cos(camPitch); let d = camDist; eye.set(Math.sin(camYaw) * cp, Math.sin(camPitch), Math.cos(camYaw) * cp);
  for (let s = 0.5 + 0.9 * sat /* the bench you sit on is no wall */; s <= camDist; s += 0.2) { const h = floor(at.x + eye.x * s, at.z + eye.z * s); if (h === null && at.y + eye.y * s < 3.4 && Math.hypot(at.x + eye.x * s - POND[0], at.z + eye.z * s - POND[1]) > 7.5 /* the pond's deep middle is no wall: the camera may hang over the water */) { d = Math.max(0.9, s - 0.35); break; } }
  const wall = sat > 0 && use?.wall; if (wall) { const behind = (x, z) => -(x * Math.sin(yaw) + z * Math.cos(yaw)), back = behind(eye.x, eye.z); if (back > 0.05) d = Math.min(d, Math.max(0.1, (wall - behind(at.x - pos.x, at.z - pos.z)) / back)); if (!wallSeen) { wallSeen = true; turnTo = yaw + Math.PI; } } else wallSeen = false; // a seat with a wall right behind it: the camera stays in front of the wall, and settles once so that you look out over your desk
  if (turnTo !== null) { const off = angTo(camYaw, turnTo); camYaw += off * Math.min(1, dt * 2.5); if (Math.abs(off) < 0.03 || drag) turnTo = null; }
  camNow += (d - camNow) * Math.min(1, dt * (d < camNow ? 14 : 3)); camera.position.copy(at).addScaledVector(eye, camNow); camera.position.y = Math.max(camera.position.y, pos.y + 0.25); camera.lookAt(at);
  const rel = angTo(yaw, camYaw + Math.PI); me.actor.aimLook.set(vel > 0.2 ? 0 : T.MathUtils.clamp(-rel, -0.8, 0.8) * 0.6 * -1, camPitch * 0.4 - 0.1);
}
let camNow = camDist, wallSeen = false, turnTo = null;

// ---- fixed views, for review pictures ------------------------------------------------------------------------------------
const seenFrom = (to, v) => ({ ...v, from: [to.x(v.from[0]), v.from[1], to.z(v.from[2])], at: [to.x(v.at[0]), v.at[1], to.z(v.at[2])] }); // a camera measured round the old crossing, moved with its part of the village
export const VIEWS = {
  crossing: { from: [1.0, 1.9, 13.2], at: [0.3, 1.75, -2], fov: 46 }, tea: { from: [2.2, 1.6, -0.2], at: [5.1, 1.35, -5.2], fov: 46 }, panchayat: seenFrom(O, { from: [-1.6, 1.75, 2.0], at: [-6.6, 1.75, -5.6], fov: 48 }), house: seenFrom(H, { from: [-2.6, 1.8, -0.6], at: [-7.6, 1.5, 6.6], fov: 48 }), tent: { from: [2.0, 1.9, -0.4], at: [7.4, 2.5, 6.2], fov: 52 },
  pond: { from: [POND[0] + 9.5, 1.7, POND[1] - 3.2], at: [POND[0] - 1, -0.3, POND[1] + 0.8], fov: 52 }, tree: seenFrom(O, { from: [-1.6, 1.7, -3.0], at: [1.0, 3.0, -10], fov: 50 }), air: { from: [15, 15, 22], at: [0, 0, -1.5], fov: 42 }, fields: { from: [17.5, 2.6, 2.5], at: [34, 0.8, 24], fov: 44 }, tv: { from: [5.75, 1.80, -4.75], at: [6.04, 1.86, -6.55], fov: 33 },
  // the bigger village: from the road, down the lane to the mohalla, the pradhan's street, and all of it from above
  road: { from: [-9, 2.2, -43.5], at: [-3, 1.8, -62], fov: 50 }, lane: { from: [0.6, 1.8, -44], at: [0.6, 1.4, -10], fov: 46 }, mohalla: { from: [-24, 2.0, 12], at: [-34, 1.5, 34], fov: 50 }, street: { from: [-30.5, 1.8, 35.2], at: [-44, 1.4, 36.4], fov: 48 }, school: { from: [1.4, 1.8, -27], at: [12, 1.6, -33], fov: 50 },
  above: { from: [30, 75, 60], at: [-14, 0, -4], fov: 50 }, top: { from: [-17, 150, -5.9], at: [-17, 0, -6], fov: 58 },
};
function setView(o) {
  const v = typeof o.view === 'string' ? VIEWS[o.view] : o; if (v?.from) { camera.position.set(...v.from); if (v.fov) { camera.fov = v.fov; camera.updateProjectionMatrix(); } camera.lookAt(new T.Vector3(...v.at)); aimSun(new T.Vector3(v.at[0], 0, v.at[2])); } }
function still_(c, o, P, y) { // freeze one person in an exact pose
  const f = c.face, A = c.actor; c.root.position.copy(P); c.root.rotation.y = y; c.root.visible = !o.hide; f.mood = o.mood || 'calm'; for (let i = 0; i < 60; i++) f.update(0.1, 0.05);
  f.open = o.open ?? 0; f.wide = o.wide ?? 0; f.gaze.set(...(o.gaze || [0, 0])); f.write(o.blink ?? 0); A.speed = o.walk ?? 0; A.gait = o.walk ? 1 : 0; A.phase = o.phase ?? 0; A.gesture = A.gestureGoal = o.gesture ?? 0; A.look.set(...(o.look || [0, 0])); A.aimLook.copy(A.look); A.hold = A.holdGoal = o.mic ?? 0; A.offer = A.offerGoal = o.offer ?? 0;
  A.manner.mood = f.mood; A.manner.freeze(o.move, o.u, o.side, o.r); A.act = o.act ? ACTS[o.act] : null; A.on = o.act ? 1 : 0; A.with = o.with; if (o.seat) A.sit(o.seat, true); else A.stand(true); A.update(o.t ?? 0.4, 0); c.grip(); c.root.updateMatrixWorld(true); c.rig.sync(camera); // move: one of MOVES or RESTS in manner.js, u: how many seconds into it
}
window.__render = o => { // o: you, o.l: Pintu
  if (o.p) { pos.set(o.p[0], 0, o.p[1]); pos.y = floor(pos.x, pos.z) ?? 0.05; } if (o.yaw !== undefined) yaw = o.yaw; const l = o.l || {}; if (l.p) { pal.pos.set(l.p[0], 0, l.p[1]); pal.pos.y = floor(l.p[0], l.p[1]) ?? 0.05; } if (l.yaw !== undefined) pal.yaw = l.yaw;
  setView(o); time.value = o.t ?? 3; camera.updateMatrixWorld(); still_(me, o, pos, yaw); still_(pintu, l, pal.pos, pal.yaw); composer.render();
};
// Fixed cameras for the conversations. While one is held, Nikhil stands still. `tv` is only for the news, which is switched off.
const SHOTS = { talk: seenFrom(O, { from: [-2.75, 1.55, 7.35], at: [0.1, 1.22, 5.55], fov: 40 }), tea: { from: [3.75, 1.5, 0.35], at: [3.35, 0.98, -3.3], fov: 34, wide: 0.27 }, tv: { from: [5.673, 1.982, -5.45], at: [5.934, 1.87, -6.363], fov: 33 } }; let cut = null; // the tv shot faces the screen, measured from the model, aimed low so the subtitle sits under the set
const upright = () => camera.aspect < 1, lens = fov => { if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } }; // a phone held upright; checked every frame, because it can be turned at any moment
// The same shot of two people for a talk anywhere in the village: from the side, the sunny one if it is open, as far back as the ground allows. Null when there is a wall on both sides.
function aside() {
  const dx = pal.pos.x - pos.x, dz = pal.pos.z - pos.z, d = Math.hypot(dx, dz) || 1, mx = (pos.x + pal.pos.x) / 2, mz = (pos.z + pal.pos.z) / 2; let best = null;
  for (const s of [1, -1]) { const nx = s * dz / d, nz = -s * dx / d; let far = 0; const open = f => { const x = mx + nx * f, z = mz + nz * f; return floor(x, z) !== null && [...folk.all.values()].every(b => !b.out || Math.hypot(b.pos.x - x, b.pos.z - z) > (b.id === 'mallika' ? 1.5 : 0.75)); }; /* nobody stands in the picture */ while (far < 3.3 && open(far + 0.3)) far += 0.3; const good = far + (nx * SUN_DIR.x + nz * SUN_DIR.z > 0 ? 1.5 : 0); /* with the sun behind the camera their faces are lit */ if (far >= 2 && good > (best?.good || 0) + 0.2) best = { far, good, nx, nz }; }
  return best && { from: [mx + best.nx * best.far, pos.y + 1.5, mz + best.nz * best.far], at: [mx, pos.y + 1.17, mz], fov: 40 };
}
let two = null;
function hold(name) {
  const fresh = cut !== name; if (fresh) { cut = name; keys.clear(); stick.set(0, 0); two = name === 'talk' && game.episode !== 'ep1' ? aside() : null; } const v = two || SHOTS[name], over = name === 'talk' && !two && game.episode !== 'ep1';
  vel = 0; me.actor.speed = 0; me.root.position.copy(pos); me.root.rotation.y = yaw; me.root.visible = name !== 'tv';
  if (name === 'talk' && (upright() || over)) { // two people side by side do not fit: look over Nikhil's shoulder at Pintu instead
    const dx = Math.sin(yaw), dz = Math.cos(yaw); lens(46); camera.position.set(pos.x - dx * 0.95 - dz * 0.5, pos.y + 1.62, pos.z - dz * 0.95 + dx * 0.5); camera.lookAt(at.set(pal.pos.x + dz * 0.1, pal.pos.y + 1.15, pal.pos.z - dx * 0.1)); return;
  }
  lens(v.wide ? Math.max(v.fov, 2 * Math.atan(v.wide / camera.aspect) * 180 / Math.PI) : v.fov); camera.position.set(...v.from); camera.lookAt(at.set(...v.at));
}
function release() { cut = null; me.root.visible = true; }
// Something that happens far from you, seen from where it happens: a list of cameras, each held until its `until()` is true. Then the view comes back to you.
// from, at: the camera. `ear`: where the listening is done, so the people in the shot can be heard. The first use is the morning Mallika bolts (see morning()).
let watch = null; const heard = new T.Vector3(), ears = { get pos() { return watch ? heard : pos; } };
function witness() {
  const v = watch[0]; if (cut !== v) { cut = v; keys.clear(); stick.set(0, 0); heard.set(...(v.ear || v.at)); }
  vel = 0; me.actor.speed = 0; me.root.position.copy(pos); me.root.rotation.y = yaw; lens(v.fov); camera.position.set(...v.from); camera.lookAt(at.set(...v.at)); if (v.until()) { watch.shift(); if (!watch.length) watch = null; }
}
// The blue bench at the tea stall, facing the low table: both sit on it, turned a little towards each other.
const sit = () => {
  use?.cancel(); const B = SPOTS.seats.stall_bench, h = 0.4525, y = B.top - h; pal.sit(B.two.at[0], y, B.two.at[1], B.two.yaw); pos.set(B.at[0], y, B.at[1]); yaw = B.yaw; vel = 0; me.actor.sit(h, true); pintu.actor.sit(h, true); pintu.actor.lean = 0.3; me.actor.lean = -0.3; };
const beside = (x, z) => { // where Pintu stands for a talk at (x, z): where he is if that will do, or else the nearest open spot in front of you
  const d = Math.hypot(pal.pos.x - x, pal.pos.z - z), y = floor(x, z) ?? 0.05, ok = (a, b) => { const h = floor(a, b); return h !== null && Math.abs(h - y) < 0.36 && inTheWay.every(o => Math.hypot(a - o.x, b - o.z) > o.r + 0.22); }; if (game?.episode === 'ep1' || (d > 1 && d < 2.4)) return null;
  for (const r of [1.5, 1.2, 2]) { const a0 = Math.atan2(pal.pos.x - x, pal.pos.z - z); for (const k of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const a = x + Math.sin(a0 + k) * r, b = z + Math.cos(a0 + k) * r; if (ok(a, b)) return [a, b]; } } return null;
};
const stand = (x, z, his = beside(x, z)) => { use?.cancel(); me.actor.lean = pintu.actor.lean = 0; me.actor.stand(true); pintu.actor.stand(true); if (his) pal.place(his[0], his[1], x, z); pos.set(x, floor(x, z) ?? 0.05, z); yaw = Math.atan2(pal.pos.x - x, pal.pos.z - z); camYaw = yaw + Math.PI; vel = 0; }; // put Nikhil on his mark, and Pintu on `his` if given, facing each other
// The story marker, and how to find it: distance next to the goal, and an arrow at the screen edge when the marker is out of view.
const marker = createMarker(scene, time), distEl = document.getElementById('dist'), arrowEl = document.getElementById('arrow'), ndc = new T.Vector3();
function guide(shot) {
  if (!marker.on || shot) { if (distEl) distEl.textContent = ''; if (arrowEl) arrowEl.hidden = true; return; }
  distEl.textContent = ` · ${Math.max(1, Math.round(Math.hypot(pos.x - marker.pos.x, pos.z - marker.pos.z)))} मी`;
  ndc.copy(marker.pos); ndc.y += 1.2; ndc.project(camera); const behind = ndc.z > 1; let x = behind ? -ndc.x : ndc.x, y = behind ? -ndc.y : ndc.y;
  const out = behind || Math.abs(x) > 0.9 || Math.abs(y) > 0.84; arrowEl.hidden = !out; if (!out) return;
  const k = 1 / Math.max(Math.abs(x) / 0.9, Math.abs(y) / 0.84, 1e-3); if (behind || k < 1) { x *= k; y *= k; }
  arrowEl.style.transform = `translate(${(x * 0.5 + 0.5) * innerWidth}px, ${(-y * 0.5 + 0.5) * innerHeight}px) rotate(${Math.atan2(-y, x)}rad)`;
}
const game = still ? null : await createGame({ pintu, pal, pos, tv: world.group.userData.tv, stand, sit, marker: { radius: marker.radius, set: (x, z) => marker.set(x, floor(x, z) ?? 0.05, z), hide: () => marker.hide() }, onLayout: layout, onMorning: morning, clock: () => ({ day: folk.day, hour: folk.hour, ready: !crash.on && !crash.due && document.getElementById('veil').hidden }), onScene: name => events.play(name), onDay: (day, hour) => { folk.day = today = day; folk.hour = hour; traces.fresh(); } }), map = game && createMap();
let use = null; // what you are doing with the things around you: set once the village can talk
window.__step = (t, dt) => { time.value = t; game?.update(); const shot = game?.shot || (watch ? 'watch' : null); use?.update(t, dt); if (watch && !game?.shot) witness(); else if (shot) hold(shot); else { if (cut) release(); if (use?.busy) use.move(dt); else walk(dt); follow(dt); } hintEl?.classList.toggle('off', !!shot); marker.update(t); guide(shot); company(dt); map?.update({ pos, yaw: camYaw, friend: pal.pos, marker, shown: !shot, t }); aimSun(watch ? at : pos); /* the sun's shadows are drawn round whatever is being looked at */ me.update(t, dt, camera); pintu.update(t + 3.1, dt, camera); chatter?.update(dt); converse?.update(dt); village(t, dt); if (use) use.after(t, dt); else items.update(t, dt, me); if (!shot) unblock(); composer.render(); };
// Whoever stands right in front of the lens is not drawn for that moment: when the village gathers round you, the back of a head would fill the picture. The villagers' own code shows them again each frame.
function unblock() { for (const b of folk.all.values()) if (b.out && b.person && Math.hypot(b.pos.x + b.shift.x - camera.position.x, b.pos.z + b.shift.z - camera.position.z) < 1.5) b.person.root.visible = false; }
// The villagers may speak whenever the story itself is not talking.
const quietNow = () => !game.shot && !['PROBLEM', 'ASK', 'REACT', 'CLARIFY'].includes(game.state) && document.getElementById('veil').hidden;
const chatter = game && await createChatter({ folk, you: ears, pal, visit, face: pintu.face, free: quietNow, event: () => crash.on || crash.due, now: () => ({ layout: laid, day: storyDay(), rain: folk.rain, dry: folk.water === 'dry', choices: game.save.choices }), cam: () => camYaw });
const facts = () => ({ choices: game.save.choices, layout: laid, day: storyDay(), hour: folk.hour, crashed: !!crash.hit, dry: folk.water === 'dry', rain: folk.rain }), calm = () => !crash.on && !events.strike;
const converse = chatter && createConverse({ folk, pal, you: { pos }, game, chatter, free: quietNow, calm, now: facts });
use = chatter && createInteract({ floor, folk, chairs, items, sounds, spray, water, places, strays, me, pal, game, chatter, free: quietNow, calm, now: facts, wants: () => pushing() > 0.05, you: { pos, get yaw() { return yaw; }, set yaw(v) { yaw = v; }, get vel() { return vel; }, set vel(v) { vel = v; } } });
if (chatter) events.has = name => !!chatter.talk.scenes[name]; if (chatter) crash.tell = water.tell = events.tell = strays.tell = (name, urgent) => chatter.scene(name, urgent); if (chatter) game.before = () => chatter.finish(); // Pintu lets whoever is speaking finish
// A short scripted film: Nikhil walks in, Pintu is waiting. Used for the review clip.
const mixv = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), ez = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
let clipOn = false;
window.__clip = (t, dt) => {
  if (!clipOn) { clipOn = true; pos.set(O.x(0.62), 0, O.z(10.6)); yaw = Math.PI; }
  const go = 1.38 * (1 - ez(2.7, 3.2, t)); vel = go; pos.z -= go * dt; yaw = Math.PI + 0.62 * ez(2.5, 3.4, t); pos.y = floor(pos.x, pos.z) ?? 0.08; me.actor.speed = go > 0.05 ? go : 0; me.root.position.copy(pos); me.root.rotation.y = yaw; me.face.mood = t < 3.2 ? 'calm' : t < 4.6 ? 'surprised' : 'worried';
  const k = ez(1.9, 3.7, t), from = mixv([-1.7, 1.45, O.z(6.9)], [-2.75, 1.55, O.z(7.35)], k), look = mixv([0.62, 1.15, Math.max(pos.z, O.z(7.4))], [0.1, 1.22, O.z(5.55)], k); camera.position.set(...from); camera.fov = 42 - 2 * k; camera.updateProjectionMatrix(); camera.lookAt(new T.Vector3(...look)); camera.updateMatrixWorld();
  time.value = t + 2; company(dt); if (t < 2.6) me.actor.aimLook.set(0.35 * Math.sin(t * 1.3), 0); aimSun(new T.Vector3(0, 0, O.z(5))); me.update(t, dt, camera); pintu.update(t + 3.1, dt, camera); composer.render();
};
const handle = { use, items, traces, game, sky, water, places, events, wedding, visit, strays, chatter, converse, folk, villagers, village, crash, props, spray, morning, chairs, marker, layout, speed, me, pintu, pal, pos, camera, scene, stage, world, set: o => { if (o.yaw !== undefined) yaw = o.yaw; if (o.camYaw !== undefined) camYaw = o.camYaw; if (o.camDist) camDist = o.camDist; if (o.camPitch !== undefined) camPitch = o.camPitch; }, keys, floor };
// ---- behind the loading screen: wait for every picture, build the shaders, draw the first frames, and choose how sharp to draw ----------------
await loading.textures(); await loading.step(0.86, 'धूप और परछाईं उतर रही है'); stage.still(); props.spill.show(1); props.cycle.root.visible = true; // drawn once now, so the crash itself does not stutter
renderer.setRenderTarget(composer.inputBuffer); const built = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await built; // built for the buffer the game really draws into
await loading.step(0.94, 'बस, पहुँच ही गए');
const tidy = () => { props.spill.show(0); props.cycle.root.visible = false; };
window.__spots = SPOTS; window.__game = handle; // the test scripts wait for this
if (still) { tidy(); stage.setLevel(stage.top); stage.shade.every = 1; __render({ view: p.get('v') || 'crossing' }); document.title = 'done'; loading.done(); } else {
  const hidden = []; scene.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; hidden.push(o); } }); __step(0, 0); for (const o of hidden) o.frustumCulled = true; tidy(); // draw everything once, so nothing is sent to the graphics card mid-walk
  await loading.step(0.98); if (!p.has('fixed')) speed.pick(() => __step(0, 0)); // ?fixed keeps the starting level, for tests
  const panel = p.has('dev') ? (await import('./panel.js')).createPanel({ stage, speed, world, sky, water, events }) : null;
  loading.ready(); const over = await createTitle(game.saved); keys.clear(); game.begin(over); // nothing moves or draws until they press play
  const timer = new T.Timer(); renderer.setAnimationLoop(ts => { timer.update(ts); const t = performance.now(); __step(timer.getElapsed(), Math.min(0.05, timer.getDelta())); if (!p.has('fixed')) speed.frame(ts); panel?.frame(ts, performance.now() - t); });
  loading.done(); villagers();
}
