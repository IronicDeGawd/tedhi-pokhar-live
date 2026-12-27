// node tools/voices.mjs          -> voices every written line that has no file yet, through `npm run dev` (needs the Sarvam key in .env)
// node tools/voices.mjs --check  -> only checks that every line has its file. Run it after changing a line in public/episodes/
import { readFileSync, readdirSync, existsSync, writeFileSync, mkdirSync, statSync } from 'node:fs'; import { lines, voiceFile } from '../src/voices.js';
const API = process.env.API || 'http://localhost:5183', only = process.argv.includes('--check'), want = new Map(); mkdirSync('public/voice', { recursive: true });
for (const f of readdirSync('public/episodes').filter(f => f.endsWith('.json'))) for (const l of lines(JSON.parse(readFileSync(`public/episodes/${f}`, 'utf8')))) want.set(voiceFile(...l), l);
let missing = 0, made = 0;
for (const [file, [text, speaker, pace]] of want) {
  if (existsSync(`public/${file}`)) continue; if (only) { console.log('missing:', text); missing++; continue; }
  const r = await fetch(API + '/api/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, speaker, pace }) }); if (!r.ok) { console.log('failed', r.status, text); missing++; continue; }
  writeFileSync(`public/${file}`, Buffer.from(await r.arrayBuffer())); made++;
}
const have = readdirSync('public/voice').map(f => `voice/${f}`), old = have.filter(f => !want.has(f)); if (old.length) console.log('no longer used, can be deleted:', old.join(' '));
console.log(`${want.size} lines, ${made} voiced now, ${missing} missing, ${Math.round(have.reduce((a, f) => a + statSync(`public/${f}`).size, 0) / 1024)} KB`); process.exit(missing ? 1 : 0);
