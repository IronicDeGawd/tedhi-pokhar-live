// node tools/voiceclip.mjs out.mp4 [seconds] [w] [h]  -> the arrival film with Lallan's question voiced by Bulbul (needs `npm run dev` running and `npm run build` done)
import { chromium } from 'playwright'; import { spawn, execFileSync } from 'node:child_process'; import ffi from '@ffmpeg-installer/ffmpeg'; import http from 'node:http'; import { readFile, writeFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const ff = ffi.path, [out, sec = '15', w = '1280', h = '720'] = process.argv.slice(2), fps = 24, START = 3.5, API = process.env.API || 'http://localhost:5183';
const ASK = 'सचिव जी, स्वागत है। आपका कमरा तैयार है, बस उसमें दो सौ कुर्सियाँ हैं। तो बताइए, अब क्या करेंगे?';
// 1. the real voice, from the game's own server
const r = await fetch(API + '/api/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: ASK, speaker: 'rahul', pace: 1.15 }) }); if (!r.ok) throw new Error('speak ' + r.status);
const mp3 = out + '.mp3'; await writeFile(mp3, Buffer.from(await r.arrayBuffer()));
// 2. its loudness for every film frame, so the lips follow it
const pcm = execFileSync(ff, ['-loglevel', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', '24000', '-'], { maxBuffer: 1 << 28 }), n = 24000 / fps, env = [];
for (let i = 0; i + n * 2 <= pcm.length; i += n * 2) { let s = 0; for (let j = 0; j < n; j++) s += pcm.readInt16LE(i + j * 2) ** 2; env.push(Math.sqrt(s / n)); }
const top = Math.max(...env) * 0.6, lv = env.map(v => Math.min(1, v / top));
// 3. the film, frame by frame
const M = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const srv = http.createServer(async (q, s) => { try { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname); const d = await readFile(join('dist', u === '/' ? 'index.html' : u)); s.writeHead(200, { 'content-type': M[extname(u) || '.html'] || 'application/octet-stream' }); s.end(d); } catch { s.writeHead(404); s.end(); } }).listen(0);
const b = await chromium.launch({ args: process.env.GPU ? ['--use-gl=angle', '--use-angle=gl-egl', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: +w, height: +h } }); pg.on('pageerror', e => console.log('pageerror', e.message));
await pg.goto(`http://localhost:${srv.address().port}/?still=1&q=1`); await pg.waitForFunction(() => document.title === 'done', null, { timeout: 90000 });
await pg.addStyleTag({ content: '#hint{display:none!important}#tag{position:fixed;left:16px;top:14px;padding:6px 12px;border-radius:6px;background:#1b140cd9;color:#ffd97a;font-size:16px}' });
await pg.evaluate(ask => { __game.lal.asked = true; document.getElementById('sub').innerHTML = `${ask}<small>लल्लन, कसम से न्यूज़</small>`; const t = document.createElement('div'); t.id = 'tag'; t.textContent = 'Voice: Sarvam Bulbul (text to speech), live from the API'; document.body.append(t); }, ASK);
const f = spawn(ff, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', fps, '-c:v', 'mjpeg', '-i', '-', '-itsoffset', START, '-i', mp3, '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const N = Math.round(sec * fps), t0 = Date.now();
for (let i = 0; i < N; i++) {
  const k = i - Math.round(START * fps), l = k >= 0 && k < lv.length ? lv[k] : -1;
  await pg.evaluate(([t, dt, l]) => { const g = __game; g.lal.ask = l < 0 ? null : 'say'; g.lallan.face.voice = l < 0 ? null : () => ({ open: 0.06 + 0.85 * l, wide: 0.4 * l }); document.getElementById('sub').hidden = l < 0; __clip(t, dt); }, [i / fps, 1 / fps, l]);
  const j = await pg.screenshot({ type: 'jpeg', quality: 92, timeout: 120000 }); if (!f.stdin.write(j)) await new Promise(ok => f.stdin.once('drain', ok)); if (i % 24 === 0) console.log(i, '/', N, ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
f.stdin.end(); await new Promise(ok => f.on('close', ok)); await b.close(); srv.close(); console.log('saved', out);
