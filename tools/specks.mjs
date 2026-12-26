// node tools/views.mjs outPrefix '[{"view":"crossing","p":[0,3],"yaw":0}, ...]' [w] [h] [query]  -> one jpg per entry, from the built game
import { chromium } from 'playwright'; import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const [out, json, w = '1280', h = '800', q = ''] = process.argv.slice(2); const M = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.css': 'text/css', '.woff2': 'font/woff2' };
const srv = http.createServer(async (r, s) => { try { const u = decodeURIComponent(new URL(r.url, 'http://x').pathname); const d = await readFile(join('dist', u === '/' ? 'index.html' : u)); s.writeHead(200, { 'content-type': M[extname(u) || '.html'] || 'application/octet-stream' }); s.end(d); } catch { s.writeHead(404); s.end(); } }).listen(0);
const port = srv.address().port, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await b.newPage({ viewport: { width: +w, height: +h } }); let errs = 0;
pg.on('console', m => { if (['error', 'warning'].includes(m.type()) && errs++ < 8) console.log(m.type(), m.text().slice(0, 1800)); }); pg.on('pageerror', e => console.log('pageerror', e.message.slice(0, 600)));
const t0 = Date.now(); await pg.goto(`http://localhost:${port}/?still=1&${q}`); await pg.waitForFunction(() => document.title === 'done', null, { timeout: 80000 }).catch(() => console.log('timeout')); console.log('loaded', Date.now() - t0, 'ms');

const r = await pg.evaluate(async () => {
  const G = __game, R = G.stage.renderer, m = G.me.mesh; __game.stage.composer.render = () => {};
  __render({ from: [1.0, 1.35, 8.1], at: [0.62, 1.05, 6.53], fov: 38, p: [0.62, 6.53], yaw: 3.76, l: { hide: 1 } });
  G.world.group.visible = false; const orig = m.material, mk = (o) => { const x = orig.clone(); x.onBeforeCompile = () => {}; Object.assign(x, o); x.needsUpdate = true; return x; }, out = {};
  const bg = G.scene.background, fog = G.scene.fog; G.scene.fog = null; R.shadowMap.enabled = false; R.setRenderTarget(null);
  const { Vector3 } = G.camera.position.constructor ? { Vector3: G.camera.position.constructor } : {}; const gl = R.getContext(); const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight; R.setClearColor(0x000000, 1); G.stage.sky.visible = false;
  const biasMat = q => { const x = orig.clone(); x.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'vec4 sampledDiffuseColor=texture2D(map,vMapUv,' + q.toFixed(2) + '); diffuseColor*=sampledDiffuseColor;'); }; x.customProgramCacheKey = () => 'b' + q; x.needsUpdate = true; return x; };
  const tests = { now: orig };
  for (const [k, mat] of Object.entries(tests)) { m.material = mat; R.render(G.scene, G.camera); const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); // isolated bright pixels on dark cloth
    let c = 0; const at = [], L = (x, y) => { const i = (y * W + x) * 4; return (px[i] + px[i + 1] + px[i + 2]) / 3; }; for (let y = 40; y < H - 40; y++) for (let x = 40; x < W - 40; x++) { const v = L(x, y), a = [L(x - 5, y), L(x + 5, y), L(x, y - 5), L(x, y + 5)]; if (L(x - 5, y) > 0 && L(x + 5, y) > 0 && L(x, y - 5) > 0 && L(x, y + 5) > 0 && v > Math.max(...a) + 14 && Math.max(...a) < 70) { c++; if (at.length < 6) { const i = (y * W + x) * 4; at.push([x, H - y, px[i], px[i + 1], px[i + 2]]); } } } out[k] = { c, at }; }
  return out; });
for (const [k, v] of Object.entries(r)) console.log(k, JSON.stringify(v)); await b.close(); srv.close();
