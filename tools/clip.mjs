// node tools/clip.mjs out.mp4 seconds [w] [h]  -> renders window.__clip(t) frame by frame
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import ffi from '@ffmpeg-installer/ffmpeg'; const ff = ffi.path;
const [out, sec = '10', w = '1080', h = '1080', q = '', fps = '24'] = process.argv.slice(2);
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const M = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const srv = http.createServer(async (r, s) => { try { const u = decodeURIComponent(new URL(r.url, 'http://x').pathname); const d = await readFile(join(process.env.DIST || 'dist', u === '/' ? 'index.html' : u)); s.writeHead(200, { 'content-type': M[extname(u) || '.html'] || 'application/octet-stream' }); s.end(d); } catch { s.writeHead(404); s.end(); } }).listen(0);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: +w, height: +h } }); pg.on('pageerror', e => console.log('pageerror', e.message));
await pg.goto(`http://localhost:${srv.address().port}/?still=1&${q}`); await pg.waitForFunction(() => document.title === 'done', null, { timeout: 90000 });
await pg.addStyleTag({ content: '#hint{display:none!important}' });
const f = spawn(ff, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', fps, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const N = Math.round(sec * fps);
for (let i = 0; i < N; i++) { await pg.evaluate(([t, dt]) => __clip(t, dt), [i / fps, 1 / fps]); const j = await pg.screenshot({ type: 'jpeg', quality: 95, timeout: 120000 }); if (!f.stdin.write(j)) await new Promise(r => f.stdin.once('drain', r)); if (i % 24 === 0) console.log(i, '/', N); }
f.stdin.end(); await new Promise(r => f.on('close', r)); await b.close(); srv.close(); console.log('saved', out);
