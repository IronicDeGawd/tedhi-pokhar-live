// The speech server: one program that answers the game's /api/* calls. See context/plan/speech-server.md.
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, normalize, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEpisode, validEpisode, decisionRequest, pickChoice, allLines } from './episodes.js';
import { hasKey, health, models, transcribe, decide, voice, SarvamError } from './sarvam.js';
import { fromGame, playerOf, limiter } from './guard.js';

const envFile = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const PORT = Number(process.env.PORT) || 8787;
const MAX_AUDIO = 2_000_000;
const ANSWER_BUDGET_MS = 7500; // the game gives up at 8 s, retries included
const SPEAK_BUDGET_MS = 5500; // the game gives up at 6 s
const allowAnswer = limiter(20, 10 * 60_000);
const AUDIO_TYPES = new Set(['audio/webm', 'audio/mp4']);

const json = (res, status, body) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body)); };

// Reads the body up to `max` bytes; null means it was too big.
async function readBody(req, max) {
  if (Number(req.headers['content-length']) > max) return null;
  const parts = []; let size = 0;
  for await (const c of req) { if ((size += c.length) > max) return null; parts.push(c); }
  return Buffer.concat(parts);
}

async function answer(req, res, url) {
  const t0 = Date.now(), deadline = t0 + ANSWER_BUDGET_MS;
  const type = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  const id = url.searchParams.get('episode'), lang = url.searchParams.get('lang') || 'hi-IN';
  if (!AUDIO_TYPES.has(type)) return json(res, 415, { error: 'bad_type' });
  if (!validEpisode(id)) return json(res, 400, { error: 'bad_episode' });
  if (!/^[a-z]{2}-IN$/.test(lang)) return json(res, 400, { error: 'bad_lang' });
  const ep = await loadEpisode(id);
  if (!ep) return json(res, 404, { error: 'no_episode' });
  if (!hasKey()) return json(res, 503, { error: 'no_key' });
  if (!allowAnswer(playerOf(req))) return json(res, 429, { error: 'too_many' });
  const audio = await readBody(req, MAX_AUDIO);
  if (!audio) { res.setHeader('connection', 'close'); return json(res, 413, { error: 'too_big' }); }
  if (!audio.length) return json(res, 200, { text: '', choice: null });

  const text = await transcribe(audio, type, lang, deadline), t1 = Date.now();
  if (!text) { console.log(`[answer] ${id} nothing heard stt=${t1 - t0}ms`); return json(res, 200, { text: '', choice: null }); }
  const probabilities = await decide(decisionRequest(ep, text, models().match), deadline);
  const choice = pickChoice(probabilities, Object.keys(ep.choices));
  console.log(`[answer] ${id} choice=${choice} stt=${t1 - t0}ms match=${Date.now() - t1}ms`); // never the words
  json(res, 200, { text, choice });
}

// Each voiced line is kept on disk and in memory, keyed by model, speaker, pace and text, so it is paid for once.
const CACHE_DIR = fileURLToPath(new URL('./.cache/', import.meta.url));
const voiced = new Map(); // key -> Promise<Buffer>
let allowed = null;

function cachedVoice(text, speaker, pace, deadline) {
  const key = createHash('sha256').update(JSON.stringify([models().tts, speaker, pace, text])).digest('hex');
  if (!voiced.has(key)) {
    const file = join(CACHE_DIR, `${key}.mp3`);
    voiced.set(key, readFile(file).catch(async () => {
      const mp3 = await voice(text, speaker, pace, deadline);
      await mkdir(CACHE_DIR, { recursive: true });
      await writeFile(file, mp3).catch(() => {}); // a full disk only costs a new call next time
      return mp3;
    }).catch(e => { voiced.delete(key); throw e; }));
  }
  return voiced.get(key);
}

async function speak(req, res) {
  if (!hasKey()) return json(res, 503, { error: 'no_key' });
  const raw = await readBody(req, 8000);
  if (!raw) return json(res, 413, { error: 'too_big' });
  let body; try { body = JSON.parse(raw); } catch { return json(res, 400, { error: 'bad_json' }); }
  const { text, speaker, pace } = body ?? {};
  if (typeof speaker !== 'string' || !/^[a-z_]{2,40}$/.test(speaker)) return json(res, 400, { error: 'bad_speaker' });
  if (typeof pace !== 'number' || !(pace >= 0.5 && pace <= 2)) return json(res, 400, { error: 'bad_pace' });
  allowed ||= allLines();
  if (typeof text !== 'string' || !(await allowed).has(text)) return json(res, 403, { error: 'not_a_game_line' });
  const t0 = Date.now(), mp3 = await cachedVoice(text, speaker, pace, t0 + SPEAK_BUDGET_MS);
  console.log(`[speak] ${speaker} ${Date.now() - t0}ms`);
  res.writeHead(200, { 'content-type': 'audio/mpeg', 'content-length': mp3.length });
  res.end(mp3);
}

// The built game from dist/, on the same address as /api/*.
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon' };

async function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'get_only' });
  let rel; try { rel = decodeURIComponent(url.pathname); } catch { return json(res, 400, { error: 'bad_path' }); }
  const file = normalize(join(DIST, rel.endsWith('/') ? rel + 'index.html' : rel));
  if (!file.startsWith(DIST)) return json(res, 403, { error: 'bad_path' });
  let body, path = file;
  try { body = await readFile(path); } catch { path = join(DIST, 'index.html'); body = await readFile(path).catch(() => null); }
  if (!body) return json(res, 404, { error: 'no_build' }); // run npm run build first
  const hashed = path.includes(`${sep}assets${sep}`);
  res.writeHead(200, { 'content-type': TYPES[extname(path).toLowerCase()] || 'application/octet-stream', 'content-length': body.length, 'cache-control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache' });
  res.end(req.method === 'HEAD' ? undefined : body);
}

const server = createServer(async (req, res) => {
  let url;
  try { url = new URL(`http://local${req.url.startsWith('/') ? '' : '/'}${req.url}`); } catch { return json(res, 400, { error: 'bad_path' }); }
  try {
    if (url.pathname === '/api/health') return json(res, 200, health());
    if (req.method === 'POST' && url.pathname.startsWith('/api/') && !fromGame(req)) return json(res, 403, { error: 'not_from_game' });
    if (url.pathname === '/api/speak') return req.method === 'POST' ? await speak(req, res) : json(res, 405, { error: 'post_only' });
    if (url.pathname === '/api/answer') return req.method === 'POST' ? await answer(req, res, url) : json(res, 405, { error: 'post_only' });
    if (url.pathname.startsWith('/api/')) return json(res, 404, { error: 'not_found' });
    await serveStatic(req, res, url);
  } catch (e) {
    if (e instanceof SarvamError) return json(res, e.status, { error: e.code });
    console.log('[server]', e.name);
    if (!res.headersSent) json(res, 500, { error: 'server_error' });
  }
});

server.listen(PORT, () => console.log(`[server] http://localhost:${PORT} key=${hasKey() ? 'set' : 'missing'}`));
