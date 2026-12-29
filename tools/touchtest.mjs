// node tools/touchtest.mjs  -> plays by touch against `npm run dev`, held upright and sideways: walk, look, both at once, hold to talk, and nothing off the screen
import { chromium } from 'playwright';
const URL_ = process.env.URL || 'http://localhost:5183/', b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
let bad = 0;
const run = async ([name, width, height]) => {
  const check = (ok, what) => { console.log(ok ? '  ok  ' : '  FAIL', name, what); if (!ok) bad++; };
  const pg = await (await b.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage(), cdp = await pg.context().newCDPSession(pg); pg.on('pageerror', e => check(false, e.message));
  await pg.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) WebGL2RenderingContext.prototype[k] = () => {}; }); // the picture is not needed
  await pg.route('**/api/health', r => r.fulfill({ json: { hear: true, match: true, speak: true } })); await pg.route('**/api/speak', r => r.fulfill({ status: 503, json: {} })); let sent = 0; await pg.route('**/api/answer*', r => { sent = r.request().postDataBuffer()?.length || 0; return r.fulfill({ json: { text: 'सबको बुलाइए', choice: 'meeting' } }); });
  const touch = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([id, x, y]) => ({ id, x, y })) }), wait = ms => pg.waitForTimeout(ms), at = () => pg.evaluate(() => ({ x: __game.pos.x, z: __game.pos.z, a: Math.atan2(__game.camera.matrixWorld.elements[8], __game.camera.matrixWorld.elements[10]) })), state = () => pg.evaluate(() => __game.game.state);
  const inside = async sel => { const r = await pg.locator(sel).boundingBox(); return !!r && r.x >= 0 && r.y >= 0 && r.x + r.width <= width && r.y + r.height <= height; };
  await pg.goto(URL_ + '?fixed'); await pg.waitForSelector('#play', { timeout: 60000 }); check(await inside('#load h1') && await inside('#play') && await inside('#menu small'), 'the whole title screen fits'); await pg.tap('#play'); await pg.waitForSelector('#load', { state: 'detached' });
  const L = [width * 0.2, height * 0.7], R = [width * 0.75, height * 0.5]; let p = await at();
  await touch('touchStart', [1, ...L]); await touch('touchMove', [1, L[0], L[1] + 60]); await wait(1200); await touch('touchEnd'); let q = await at(); check(q.z > p.z + 0.5, `left thumb walks (${(q.z - p.z).toFixed(1)} m)`);
  await wait(500); p = await at(); await wait(300); q = await at(); check(Math.hypot(q.x - p.x, q.z - p.z) < 0.05, 'letting go stops');
  await touch('touchStart', [2, ...R]); for (let i = 1; i <= 6; i++) await touch('touchMove', [2, R[0] - i * 12, R[1]]); await touch('touchEnd'); await wait(300); q = await at(); check(Math.abs(q.a - p.a) > 0.2, 'right thumb looks around');
  p = await at(); await touch('touchStart', [1, ...L]); await touch('touchStart', [1, ...L], [2, ...R]); await touch('touchMove', [1, L[0], L[1] - 60], [2, R[0] + 60, R[1]]); await wait(700); await touch('touchEnd'); q = await at(); check(Math.hypot(q.x - p.x, q.z - p.z) > 0.3 && Math.abs(q.a - p.a) > 0.15, 'both thumbs at once');
  await pg.evaluate(() => __game.pos.set(0.62, 0.05, -55.47)); await pg.waitForSelector('#sub:not([hidden])'); check(await inside('#sub'), 'the subtitle fits');
  const box = async () => pg.evaluate(() => { const v = __game.pal.pos.clone(); v.y += 1.6; v.project(__game.camera); return [v.x, v.y, v.z]; }), f = await box(); check(Math.abs(f[0]) < 0.9 && Math.abs(f[1]) < 0.9 && f[2] < 1, 'Pintu\'s face is in the picture');
  for (let i = 0; i < 60 && !(await pg.isVisible('#talk')); i++) { if (await pg.isVisible('#sub')) await pg.tap('#sub', { timeout: 400 }).catch(() => {}); await wait(100); } check(await inside('#talk') && await inside('#choices'), 'tapping skips lines; the options and the talk button fit');
  const t = await pg.locator('#talk').boundingBox(), T = [t.x + t.width / 2, t.y + t.height / 2]; await touch('touchStart', [1, ...T]); await wait(1100); check(await state() === 'LISTEN', 'holding the button listens'); await touch('touchEnd');
  for (let i = 0; i < 40 && await state() !== 'REACT'; i++) await wait(100); check(await state() === 'REACT' && sent > 500, `letting go sends the answer (${sent} bytes)`); await pg.waitForSelector('#sub:not([hidden])');
  const s = await pg.locator('#sub').boundingBox(), n = await pg.locator('#note').boundingBox(); check(n && (n.y + n.height <= s.y || n.y >= s.y + s.height), 'what you said and his reply do not overlap'); await pg.context().close();
};
await Promise.all([['upright', 360, 740], ['sideways', 740, 360]].map(run)); await b.close(); console.log(bad ? `${bad} problem(s)` : 'all good'); process.exit(bad ? 1 : 0);
