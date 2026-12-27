import * as T from 'three';
import { createStage } from './stage.js';
import { buildWorld, time } from './world.js';
import { loadCharacter } from './cast.js';
import { createGame } from './game.js';
import { createChairs } from './chairs.js';
import { createMarker } from './marker.js';
import { createLoading } from './loading.js';
import { createSpeed } from './speed.js';

const p = new URLSearchParams(location.search), num = (k, d) => (p.has(k) ? +p.get(k) : d), still = p.has('still');
const quality = num('q', matchMedia('(pointer: coarse)').matches ? 1 : 2);
const loading = createLoading(), stage = createStage({ quality }), { renderer, scene, camera, composer, aimSun } = stage, speed = createSpeed(stage);
const [world, me, lallan] = await Promise.all([buildWorld(scene, renderer, quality > 0 ? 1 : 0.5, loading.bytes('village')), loadCharacter(p.get('me') || 'nikhil', loading.bytes('nikhil')), loadCharacter('lallan', loading.bytes('lallan'))]);
await loading.step(0.82, 'गलियाँ और खेत सज रहे हैं');
stage.people(me.root, lallan.root); scene.add(me.root, lallan.root); // you are Nikhil, the new secretary; Lallan is the reporter

// ---- where feet can go ------------------------------------------------------------------------------------------------
const nav = world.info.nav;
function floor(x, z) { // height in metres, or null where something is in the way
  if (!nav) return 0.05; const u = (x - nav.x0) / nav.s, v = (-z - nav.y0) / nav.s, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j; if (i < 0 || j < 0 || i >= nav.n - 1 || j >= nav.n - 1) return null;
  const g = (a, b) => nav.h[b * nav.n + a], c = g(Math.round(u), Math.round(v)); if (c <= -900) return null; const k = [g(i, j), g(i + 1, j), g(i, j + 1), g(i + 1, j + 1)].map(h => (h <= -900 ? c : h));
  return ((k[0] * (1 - fu) + k[1] * fu) * (1 - fv) + (k[2] * (1 - fu) + k[3] * fu) * fv) / 100;
}
const chairs = await createChairs(scene, floor), layout = name => { chairs.set(name); stage.still(); }; layout('blocked');
const pos = new T.Vector3(num('x', 0.75), 0, num('z', 9.2)); pos.y = floor(pos.x, pos.z) ?? 0.05; let yaw = num('yaw', Math.PI), camYaw = num('cy', 0), camPitch = 0.13, camDist = 4.2, vel = 0;
const keys = new Set(), stick = new T.Vector2();
addEventListener('keydown', ev => { if (ev.target.tagName === 'INPUT') return; if (/^(Key[WASD]|Arrow|Shift)/.test(ev.code)) { keys.add(ev.code); if (ev.code.startsWith('Arrow')) ev.preventDefault(); } if (ev.code === 'KeyT') { me.face.talking = !me.face.talking; me.actor.gestureGoal = me.face.talking ? 1 : 0; me.face.mood = me.face.talking ? 'warm' : 'calm'; } });
addEventListener('keyup', ev => keys.delete(ev.code)); addEventListener('blur', () => keys.clear());
const cv = renderer.domElement; let drag = null, move = null;
cv.addEventListener('pointerdown', ev => { cv.setPointerCapture(ev.pointerId); if (ev.pointerType === 'touch' && ev.clientX < innerWidth * 0.42 && !move) move = { id: ev.pointerId, x: ev.clientX, y: ev.clientY }; else drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY }; });
cv.addEventListener('pointermove', ev => { if (drag?.id === ev.pointerId) { camYaw -= (ev.clientX - drag.x) * 0.005; camPitch = T.MathUtils.clamp(camPitch + (ev.clientY - drag.y) * 0.004, -0.22, 0.95); drag.x = ev.clientX; drag.y = ev.clientY; } if (move?.id === ev.pointerId) stick.set((ev.clientX - move.x) / 55, (ev.clientY - move.y) / 55).clampLength(0, 1); });
const end = ev => { if (drag?.id === ev.pointerId) drag = null; if (move?.id === ev.pointerId) { move = null; stick.set(0, 0); } }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
cv.addEventListener('wheel', ev => { ev.preventDefault(); camDist = T.MathUtils.clamp(camDist * Math.exp(ev.deltaY * 0.001), 1.1, 9); }, { passive: false });
document.getElementById('hint')?.classList.toggle('touch', matchMedia('(pointer: coarse)').matches);

const inp = new T.Vector3(), eye = new T.Vector3(), at = new T.Vector3(), Y = new T.Vector3(0, 1, 0), ray = new T.Raycaster(); const angTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function walk(dt) {
  inp.set((keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + stick.x, 0, (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) + stick.y);
  const go = Math.min(1, inp.length()), fast = keys.has('ShiftLeft') || keys.has('ShiftRight'); vel += (go * (fast ? 2.5 : 1.45) - vel) * Math.min(1, dt * 8);
  if (go > 0.05) { inp.applyAxisAngle(Y, camYaw).normalize(); yaw += angTo(yaw, Math.atan2(inp.x, inp.z)) * Math.min(1, dt * 9); }
  // Walls, Lallan and chairs stop you. A chair never traps you: you can always move away from one you are already touching.
  if (vel > 0.03) { const s = vel * dt, dx = Math.sin(yaw) * s, dz = Math.cos(yaw) * s, ok = (x, z) => { const h = floor(x, z); return h !== null && Math.abs(h - pos.y) < 0.36 && Math.hypot(x - lal.pos.x, z - lal.pos.z) > 0.95 && chairs.blocks.every(b => { const d = Math.hypot(x - b.x, z - b.z); return d > b.r + 0.22 || d > Math.hypot(pos.x - b.x, pos.z - b.z); }); }; let moved = false; for (const [x, z] of [[dx, dz], [dx, 0], [0, dz]]) if ((x || z) && ok(pos.x + x * 1.0, pos.z + z * 1.0)) { pos.x += x; pos.z += z; moved = true; break; } if (!moved) vel *= 0.6; }
  pos.y += ((floor(pos.x, pos.z) ?? pos.y) - pos.y) * Math.min(1, dt * 12); me.actor.speed = vel; me.root.position.copy(pos); me.root.rotation.y = yaw;
}
// Lallan waits at the crossing. He turns to you, asks his question, then holds the mic out for your answer.
const lal = { pos: new T.Vector3(-0.55, 0, 4.7), home: 0.35, yaw: 0.35, since: 0 }; lal.pos.y = floor(lal.pos.x, lal.pos.z) ?? 0.05;
function reporter(dt) {
  const dx = pos.x - lal.pos.x, dz = pos.z - lal.pos.z, d = Math.hypot(dx, dz), near = d < 6, close = d < 2.7, A = lallan.actor, f = lallan.face, toYou = Math.atan2(dx, dz), diff = angTo(lal.yaw, near ? toYou : lal.home);
  lal.turning = Math.abs(diff) > (lal.turning ? 0.06 : 0.45); if (lal.turning) lal.yaw += Math.sign(diff) * Math.min(Math.abs(diff), dt * 2.4); A.speed = lal.turning ? 0.5 : 0;
  lal.since = close ? lal.since + dt : 0;
  const asking = game ? lal.ask === 'say' : lal.ask === 'say' || (lal.ask === undefined && close && lal.since > 0.4 && lal.since < 4.2); // the game decides when he speaks; the review film times it itself
  A.holdGoal = close || lal.ask ? 1 : 0; A.offerGoal = (game ? lal.offer : close && !asking && lal.since > 1) ? 1 : 0; A.gestureGoal = asking ? 0.8 : 0; f.talking = asking; f.mood = lal.mood || (!close ? 'calm' : asking ? 'warm' : 'doubtful'); A.aimLook.set(near ? T.MathUtils.clamp(angTo(lal.yaw, toYou), -0.9, 0.9) : 0, 0);
  lallan.root.position.copy(lal.pos); lallan.root.rotation.y = lal.yaw; if (close && vel < 0.2) me.actor.aimLook.set(T.MathUtils.clamp(angTo(yaw, Math.atan2(-dx, -dz)), -0.9, 0.9), 0);
}
function follow(dt) {
  at.set(pos.x, pos.y + 1.34, pos.z).add(eye.set(0.42, 0, 0).applyAxisAngle(Y, camYaw)); const cp = Math.cos(camPitch); let d = camDist; eye.set(Math.sin(camYaw) * cp, Math.sin(camPitch), Math.cos(camYaw) * cp);
  for (let s = 0.5; s <= camDist; s += 0.2) { const h = floor(at.x + eye.x * s, at.z + eye.z * s); if (h === null && at.y + eye.y * s < 3.4) { d = Math.max(0.9, s - 0.35); break; } }
  camNow += (d - camNow) * Math.min(1, dt * (d < camNow ? 14 : 3)); camera.position.copy(at).addScaledVector(eye, camNow); camera.position.y = Math.max(camera.position.y, pos.y + 0.25); camera.lookAt(at);
  const rel = angTo(yaw, camYaw + Math.PI); me.actor.aimLook.set(vel > 0.2 ? 0 : T.MathUtils.clamp(-rel, -0.8, 0.8) * 0.6 * -1, camPitch * 0.4 - 0.1);
}
let camNow = camDist;

// ---- fixed views, for review pictures ------------------------------------------------------------------------------------
export const VIEWS = {
  crossing: { from: [1.0, 1.9, 13.2], at: [0.3, 1.75, -2], fov: 46 }, tea: { from: [2.2, 1.6, -0.2], at: [5.1, 1.35, -5.2], fov: 46 }, panchayat: { from: [-1.6, 1.75, 2.0], at: [-6.6, 1.75, -5.6], fov: 48 }, house: { from: [-2.6, 1.8, -0.6], at: [-7.6, 1.5, 6.6], fov: 48 }, tent: { from: [2.0, 1.9, -0.4], at: [7.4, 2.5, 6.2], fov: 52 },
  pond: { from: [-11.2, 1.7, -11.8], at: [-18.5, -0.3, -8.2], fov: 52 }, tree: { from: [-1.6, 1.7, -3.0], at: [1.0, 3.0, -10], fov: 50 }, air: { from: [15, 15, 22], at: [0, 0, -1.5], fov: 42 }, fields: { from: [17.5, 2.6, 2.5], at: [34, 0.8, 24], fov: 44 }, tv: { from: [5.75, 1.80, -4.75], at: [6.04, 1.86, -6.55], fov: 33 },
};
function setView(o) {
  const v = typeof o.view === 'string' ? VIEWS[o.view] : o; if (v?.from) { camera.position.set(...v.from); if (v.fov) { camera.fov = v.fov; camera.updateProjectionMatrix(); } camera.lookAt(new T.Vector3(...v.at)); aimSun(new T.Vector3(v.at[0], 0, v.at[2])); } }
function still_(c, o, P, y) { // freeze one person in an exact pose
  const f = c.face, A = c.actor; c.root.position.copy(P); c.root.rotation.y = y; c.root.visible = !o.hide; f.mood = o.mood || 'calm'; for (let i = 0; i < 60; i++) f.update(0.1, 0.05);
  f.open = o.open ?? 0; f.wide = o.wide ?? 0; f.gaze.set(...(o.gaze || [0, 0])); f.write(o.blink ?? 0); A.speed = o.walk ?? 0; A.gait = o.walk ? 1 : 0; A.phase = o.phase ?? 0; A.gesture = A.gestureGoal = o.gesture ?? 0; A.look.set(...(o.look || [0, 0])); A.aimLook.copy(A.look); A.hold = A.holdGoal = o.mic ?? 0; A.offer = A.offerGoal = o.offer ?? 0;
  A.update(o.t ?? 0.4, 0); c.grip(); c.root.updateMatrixWorld(true); c.rig.sync(camera);
}
window.__render = o => { // o: you, o.l: Lallan
  if (o.p) { pos.set(o.p[0], 0, o.p[1]); pos.y = floor(pos.x, pos.z) ?? 0.05; } if (o.yaw !== undefined) yaw = o.yaw; const l = o.l || {}; if (l.p) { lal.pos.set(l.p[0], 0, l.p[1]); lal.pos.y = floor(l.p[0], l.p[1]) ?? 0.05; } if (l.yaw !== undefined) lal.yaw = l.yaw;
  setView(o); time.value = o.t ?? 3; camera.updateMatrixWorld(); still_(me, o, pos, yaw); still_(lallan, l, lal.pos, lal.yaw); composer.render();
};
// Fixed cameras for the conversation and the bulletin. While one is held, Nikhil stands still.
const SHOTS = { talk: { from: [-2.75, 1.55, 7.35], at: [0.1, 1.22, 5.55], fov: 40 }, tv: { from: [5.673, 1.982, -5.45], at: [5.934, 1.87, -6.363], fov: 33 } }; let cut = null; // the tv shot faces the screen, measured from the model, aimed low so the subtitle sits under the set
function hold(name) {
  const v = SHOTS[name]; if (cut !== name) { cut = name; camera.fov = v.fov; camera.updateProjectionMatrix(); keys.clear(); stick.set(0, 0); }
  vel = 0; me.actor.speed = 0; me.root.position.copy(pos); me.root.rotation.y = yaw; me.root.visible = name !== 'tv'; camera.position.set(...v.from); camera.lookAt(at.set(...v.at));
}
function release() { cut = null; camera.fov = 38; camera.updateProjectionMatrix(); me.root.visible = true; }
const stand = (x, z) => { pos.set(x, floor(x, z) ?? 0.05, z); yaw = Math.atan2(lal.pos.x - x, lal.pos.z - z); camYaw = yaw + Math.PI; vel = 0; }; // put Nikhil on his mark, facing Lallan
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
const game = still ? null : await createGame({ lallan, lal, pos, tv: world.group.userData.tv, stand, marker: { radius: marker.radius, set: (x, z) => marker.set(x, floor(x, z) ?? 0.05, z), hide: () => marker.hide() }, onLayout: layout });
window.__step = (t, dt) => { time.value = t; game?.update(); const shot = game?.shot; if (shot) hold(shot); else { if (cut) release(); walk(dt); follow(dt); } marker.update(t); guide(shot); reporter(dt); aimSun(pos); me.update(t, dt, camera); lallan.update(t + 3.1, dt, camera); composer.render(); };
// A short scripted film: Nikhil walks in, Lallan is waiting. Used for the review clip.
const mixv = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), ez = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
let clipOn = false;
window.__clip = (t, dt) => {
  if (!clipOn) { clipOn = true; pos.set(0.62, 0, 10.6); yaw = Math.PI; }
  const go = 1.38 * (1 - ez(2.7, 3.2, t)); vel = go; pos.z -= go * dt; yaw = Math.PI + 0.62 * ez(2.5, 3.4, t); pos.y = floor(pos.x, pos.z) ?? 0.08; me.actor.speed = go > 0.05 ? go : 0; me.root.position.copy(pos); me.root.rotation.y = yaw; me.face.mood = t < 3.2 ? 'calm' : t < 4.6 ? 'surprised' : 'worried';
  const k = ez(1.9, 3.7, t), from = mixv([-1.7, 1.45, 6.9], [-2.75, 1.55, 7.35], k), look = mixv([0.62, 1.15, Math.max(pos.z, 7.4)], [0.1, 1.22, 5.55], k); camera.position.set(...from); camera.fov = 42 - 2 * k; camera.updateProjectionMatrix(); camera.lookAt(new T.Vector3(...look)); camera.updateMatrixWorld();
  time.value = t + 2; reporter(dt); if (t < 2.6) me.actor.aimLook.set(0.35 * Math.sin(t * 1.3), 0); aimSun(new T.Vector3(0, 0, 5)); me.update(t, dt, camera); lallan.update(t + 3.1, dt, camera); composer.render();
};
const handle = { game, chairs, marker, layout, speed, me, lallan, lal, pos, camera, scene, stage, world, set: o => { if (o.yaw !== undefined) yaw = o.yaw; if (o.camYaw !== undefined) camYaw = o.camYaw; if (o.camDist) camDist = o.camDist; if (o.camPitch !== undefined) camPitch = o.camPitch; }, keys, floor };
// ---- behind the loading screen: wait for every picture, build the shaders, draw the first frames, and choose how sharp to draw ----------------
await loading.textures(); await loading.step(0.86, 'धूप और परछाईं उतर रही है'); stage.still();
renderer.setRenderTarget(composer.inputBuffer); const built = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await built; // built for the buffer the game really draws into
await loading.step(0.94, 'बस, पहुँच ही गए');
window.__game = handle; // the test scripts wait for this
if (still) { stage.setLevel(stage.top); stage.shade.every = 1; __render({ view: p.get('v') || 'crossing' }); document.title = 'done'; loading.done(); } else {
  const hidden = []; scene.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; hidden.push(o); } }); __step(0, 0); for (const o of hidden) o.frustumCulled = true; // draw everything once, so nothing is sent to the graphics card mid-walk
  await loading.step(0.98); if (!p.has('fixed')) speed.pick(() => __step(0, 0)); // ?fixed keeps the starting level, for tests
  const panel = p.has('dev') ? (await import('./panel.js')).createPanel({ stage, speed, world }) : null;
  const timer = new T.Timer(); renderer.setAnimationLoop(ts => { timer.update(ts); const t = performance.now(); __step(timer.getElapsed(), Math.min(0.05, timer.getDelta())); if (!p.has('fixed')) speed.frame(ts); panel?.frame(ts, performance.now() - t); });
  loading.done();
}
