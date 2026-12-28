// node tools/voices.mjs          -> voices every written line that has no file yet (needs the Sarvam key in .env)
// node tools/voices.mjs --check  -> only checks that every line has its file. Run it after changing a line in public/episodes/ or public/village/talk.json
import { readFileSync, readdirSync, existsSync, writeFileSync, mkdirSync, statSync } from 'node:fs'; import { lines, talkLines, voiceFile } from '../src/voices.js'; import { voice } from '../server/sarvam.js';
const only = process.argv.includes('--check'), want = new Map(); mkdirSync('public/voice', { recursive: true }); if (!only && existsSync('.env')) process.loadEnvFile('.env');
const read = f => JSON.parse(readFileSync(f, 'utf8')); for (const f of readdirSync('public/episodes').filter(f => f.endsWith('.json'))) for (const l of lines(read(`public/episodes/${f}`))) want.set(voiceFile(...l), l);
for (const l of talkLines(read('public/village/talk.json'))) want.set(voiceFile(...l), l);
let missing = 0, made = 0; const todo = [...want].filter(([file]) => !existsSync(`public/${file}`));
const work = async () => { for (let next; (next = todo.shift());) { const [file, [text, speaker, pace]] = next; if (only) { console.log('missing:', text); missing++; continue; } try { writeFileSync(`public/${file}`, await voice(text, speaker, pace, Date.now() + 20000)); made++; } catch (e) { console.log('failed', e.message, text); missing++; } } };
await Promise.all([work(), work(), work()]);
const have = readdirSync('public/voice').map(f => `voice/${f}`), old = have.filter(f => !want.has(f)); if (old.length) console.log('no longer used, can be deleted:', old.join(' '));
console.log(`${want.size} lines, ${made} voiced now, ${missing} missing, ${Math.round(have.reduce((a, f) => a + statSync(`public/${f}`).size, 0) / 1024)} KB`); process.exit(missing ? 1 : 0);
