// node tools/wadetest.mjs  -> walks you into the pond on the real map, against `npm run dev`: in from the bank, slower in the water, stopped where it gets deep, out again. Time is driven by hand, so it needs no graphics card
import { chromium } from 'playwright';
const URL_ = process.env.URL || 'http://localhost:5183/', b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); let bad = 0; const check = (ok, what) => { console.log(ok ? '  ok  ' : '  FAIL', what); if (!ok) bad++; };
pg.on('pageerror', e => check(false, 'page error: ' + e.message));
await pg.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) WebGL2RenderingContext.prototype[k] = () => {}; localStorage.setItem('tedhi-pokhar-save', JSON.stringify({ at: 'FREE', scores: { trust: 50, money: 50, peace: 50 }, file: [], choices: { ep1: 'keep' }, layout: 'slept', bulletin: null })); });
await pg.route('**/api/**', r => r.fulfill({ status: 503, json: {} }));
await pg.goto(URL_ + '?q=0&fixed'); await pg.waitForSelector('#play', { timeout: 90000 }); await pg.click('#play'); await pg.waitForFunction(() => __game.folk.all.size === 10 && document.getElementById('veil').hidden, null, { timeout: 90000 });
const r = await pg.evaluate(() => {
  const G = __game, P = __spots.pond.at, mid = [P[0] - 4.4, P[1] - 4.4]; /* the spot for skipping stones stands 4.4 m north-east of the pond's middle */ G.stage.renderer.setAnimationLoop(null); G.stage.composer.render = () => {}; G.folk.running = false; G.events.update = () => {}; let t = 100;
  const step = (s, f) => { for (let i = 0; i < s * 60; i++) { t += 1 / 60; __step(t, 1 / 60); if (f?.()) return true; } return false; }, far = () => Math.hypot(G.pos.x - mid[0], G.pos.z - mid[1]);
  const walk = (from, towards, s, stop) => { G.keys.clear(); G.pos.set(from[0], G.floor(...from) ?? 0.05, from[1]); const yaw = Math.atan2(towards[0] - from[0], towards[1] - from[1]); G.set({ yaw, camYaw: yaw + Math.PI }); step(0.3); G.keys.add('KeyW'); const out = step(s, stop); G.keys.clear(); return out; };
  const out = { sides: [] };
  for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) { // from eight sides, straight at the middle
    const ang = a * Math.PI / 4, from = [mid[0] + Math.sin(ang) * 13, mid[1] + Math.cos(ang) * 13]; if (G.floor(...from) === null) { out.sides.push({ a, shut: true }); continue; }
    let low = 0; walk(from, mid, 14, () => { low = Math.min(low, G.pos.y); return false; }); out.sides.push({ a, low: +low.toFixed(2), end: +far().toFixed(1), y: +G.pos.y.toFixed(2) });
  }
  // speed: on the bank and in the water
  const dry0 = [mid[0] + 13, mid[1] - 13], dry1 = [mid[0] + 20, mid[1] - 20]; walk(dry1, dry0, 0.8); const p0 = G.pos.clone(); G.keys.add('KeyW'); step(1); out.dry = Math.hypot(G.pos.x - p0.x, G.pos.z - p0.z); out.body = Math.hypot(G.me.root.position.x - G.pos.x, G.me.root.position.z - G.pos.z); G.keys.clear();
  const best = out.sides.filter(s => !s.shut).sort((x, y) => x.low - y.low)[0], ang = best.a * Math.PI / 4, from = [mid[0] + Math.sin(ang) * 13, mid[1] + Math.cos(ang) * 13];
  walk(from, mid, 20, () => G.pos.y < -0.6); out.inY = G.pos.y; const q0 = G.pos.clone(), deep = { x: G.pos.x, z: G.pos.z }; G.keys.add('KeyW'); step(1); out.wet = Math.hypot(G.pos.x - q0.x, G.pos.z - q0.z); G.keys.clear();
  G.keys.add('ShiftLeft'); G.keys.add('KeyW'); const q1 = G.pos.clone(); step(1); out.run = Math.hypot(G.pos.x - q1.x, G.pos.z - q1.z); G.keys.clear();
  step(10, () => false); out.floorNow = G.floor(G.pos.x, G.pos.z) !== null; // wherever you stop, you stand on ground
  out.back = walk([deep.x, deep.z], from, 14, () => G.pos.y > -0.1); out.pal = G.floor(G.pal.pos.x, G.pal.pos.z) !== null; return out;
});
const open = r.sides.filter(s => !s.shut), wetSides = open.filter(s => s.low < -0.5);
check(wetSides.length >= 3, `you can wade in from ${wetSides.length} of 8 sides ${JSON.stringify(r.sides)}`);
check(open.every(s => s.low >= -0.96), `nowhere deeper than the thigh: ${Math.min(...open.map(s => s.low))} m`);
check(open.every(s => s.end > 1.5), `the middle is too deep: you are stopped ${Math.min(...open.map(s => s.end))} m from it`);
check(r.inY < -0.6 && r.wet < r.dry * 0.75 && r.wet > r.dry * 0.3, `water slows you: ${r.dry.toFixed(2)} m a second on the bank, ${r.wet.toFixed(2)} in the pond`);
check(r.dry > 1 && r.body < 0.05, `Nikhil's body walks with him: ${r.body.toFixed(2)} m from where he stands after ${r.dry.toFixed(2)} m`);
check(r.run < r.dry * 1.1, `and nobody runs in it: ${r.run.toFixed(2)} m a second with Shift`);
check(r.floorNow && r.back, 'you stand on the bed, and you can walk out again'); check(r.pal, 'Pintu stays on ground he can stand on');
await b.close(); console.log(bad ? `${bad} FAILED` : 'all good'); process.exit(bad ? 1 : 0);
