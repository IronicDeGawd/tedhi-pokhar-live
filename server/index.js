// The speech server: one program that answers the game's /api/* calls. See context/plan/speech-server.md.
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile, writeFile, mkdir, rename, unlink, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, normalize, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEpisode, validEpisode, decisionRequest, confirmRequest, pickChoice, maybeChoice, pickConfirmed, ordersNotAnswer, allLines } from './episodes.js';
import { hasKey, health, models, transcribe, decide, voice, chat, SarvamError } from './sarvam.js';
import { badTell, lineRequest, badLine, clean, writtenLine, VOICES } from './tell.js';
import { badDirect, directRequest, pickDirected } from './direct.js';
import { fromGame, playerOf, limiter } from './guard.js';

const envFile = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const PORT = Number(process.env.PORT) || 8787;
const MAX_AUDIO = 2_000_000;
const ANSWER_BUDGET_MS = 7500; // the game gives up at 8 s, retries included
const SPEAK_BUDGET_MS = 5500; // the game gives up at 6 s
const allowAnswer = limiter(60, 10 * 60_000); // was 20: a player who retries, or a household behind one address, ran into it within a chapter or two
const TELL_BUDGET_MS = 4000, LINE_BUDGET_MS = 1800; // 105B took 0.2-0.6 s and Bulbul 0.8-1.9 s when measured
const allowTell = limiter(40, 10 * 60_000);
const DIRECT_BUDGET_MS = 2000, allowDirect = limiter(60, 10 * 60_000); // a game hour is 20 s, so 30 asks in 10 minutes at most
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
  const ids = Object.keys(ep.choices), confirm = url.searchParams.get('confirm');
  if (confirm !== null && !ids.includes(confirm)) return json(res, 400, { error: 'bad_confirm' });
  if (!hasKey()) return json(res, 503, { error: 'no_key' });
  if (!allowAnswer(playerOf(req))) return json(res, 429, { error: 'too_many' });
  const audio = await readBody(req, MAX_AUDIO);
  if (!audio) { res.setHeader('connection', 'close'); return json(res, 413, { error: 'too_big' }); }
  if (!audio.length) return json(res, 200, { text: '', choice: null, maybe: null });

  const text = await transcribe(audio, type, lang, deadline), t1 = Date.now();
  if (!text) { console.log(`[answer] ${id} nothing heard stt=${t1 - t0}ms`); return json(res, 200, { text: '', choice: null, maybe: null }); }
  if (ordersNotAnswer(text)) { console.log(`[answer] ${id} orders, not an answer stt=${t1 - t0}ms`); return json(res, 200, { text, choice: null, maybe: null }); }
  const request = confirm ? confirmRequest(ep, text, models().match, confirm) : decisionRequest(ep, text, models().match);
  const probabilities = await decide(request, deadline);
  const choice = confirm ? pickConfirmed(probabilities, ids, confirm) : pickChoice(probabilities, ids);
  const maybe = confirm ? null : maybeChoice(probabilities, ids); // never ask twice in a row
  console.log(`[answer] ${id} choice=${choice} maybe=${maybe}${confirm ? ` confirm=${confirm}` : ''} stt=${t1 - t0}ms match=${Date.now() - t1}ms`); // never the words
  json(res, 200, { text, choice, maybe });
}

// Each voiced line is kept on disk and in memory, keyed by model, speaker, pace and text, so it is paid for once.
const CACHE_DIR = fileURLToPath(new URL('./.cache/', import.meta.url));
const voiced = new Map(); // key -> Promise<Buffer>
let allowed = null;
// The voices and paces src/game.js uses (its VOICE table). Anything else would be a new paid call. Keep in step with game.js.
const GAME_VOICES = { sunny: 1.1, kavya: 1.2 };

async function keep(file, mp3) {
  const tmp = `${file}.${process.pid}.tmp`; // write then rename, so a half-written file is never served
  try { await mkdir(CACHE_DIR, { recursive: true }); await writeFile(tmp, mp3); await rename(tmp, file); }
  catch (e) { console.error('[speak] cache write failed', e.code); await unlink(tmp).catch(() => {}); }
}

function cachedVoice(text, speaker, pace, deadline) {
  const key = createHash('sha256').update(JSON.stringify([models().tts, speaker, pace, text])).digest('hex');
  if (!voiced.has(key)) {
    const file = join(CACHE_DIR, `${key}.mp3`);
    voiced.set(key, readFile(file).catch(async e => {
      if (e.code !== 'ENOENT') console.error('[speak] cache read failed', e.code);
      const mp3 = await voice(text, speaker, pace, deadline);
      await keep(file, mp3);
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
  if (!Object.hasOwn(GAME_VOICES, speaker) || GAME_VOICES[speaker] !== pace) return json(res, 400, { error: 'bad_voice' });
  if (typeof text !== 'string') return json(res, 400, { error: 'bad_text' });
  allowed ||= allLines().catch(e => { allowed = null; throw e; });
  if (!(await allowed).has(text)) return json(res, 403, { error: 'not_a_game_line' });
  const t0 = Date.now(), mp3 = await cachedVoice(text, speaker, pace, t0 + SPEAK_BUDGET_MS);
  console.log(`[speak] ${speaker} ${Date.now() - t0}ms`);
  res.writeHead(200, { 'content-type': 'audio/mpeg', 'content-length': mp3.length });
  res.end(mp3);
}

// A villager's line: 105B words it, the check guards it, and the written line stands in for anything that fails.
async function tell(req, res) {
  const t0 = Date.now();
  const raw = await readBody(req, 4000);
  if (!raw) return json(res, 413, { error: 'too_big' });
  let b; try { b = JSON.parse(raw); } catch { return json(res, 400, { error: 'bad_json' }); }
  const bad = badTell(b);
  if (bad) return json(res, 400, { error: bad });
  if (!allowTell(playerOf(req))) return json(res, 429, { error: 'too_many' });

  let text = null, why = 'off';
  if (hasKey() && models().line !== 'off') {
    try { text = clean(await chat(lineRequest(b, models().line), t0 + LINE_BUDGET_MS)); why = text ? badLine(text, b) : 'cut_off'; }
    catch (e) { if (!(e instanceof SarvamError)) throw e; why = e.code; }
  }
  const live = !why;
  if (!live) text = writtenLine(b);
  const v = VOICES[b.who];
  let audio = null;
  if (v && hasKey()) {
    try { audio = (await (live ? voice(text, v[0], v[1], t0 + TELL_BUDGET_MS) : cachedVoice(text, v[0], v[1], t0 + TELL_BUDGET_MS))).toString('base64'); }
    catch (e) { if (!(e instanceof SarvamError)) throw e; } // the game shows the words without a voice
  }
  console.log(`[tell] ${b.who} ${b.kind} live=${live}${live ? '' : ` (${why})`} audio=${!!audio} ${Date.now() - t0}ms`); // never the words
  json(res, 200, { text, audio, live });
}

// Which allowed event fits best. The game asks only when its own pick is not null, and uses that pick on {event:null}.
async function direct(req, res) {
  const t0 = Date.now();
  const raw = await readBody(req, 4000);
  if (!raw) return json(res, 413, { error: 'too_big' });
  let b; try { b = JSON.parse(raw); } catch { return json(res, 400, { error: 'bad_json' }); }
  const bad = badDirect(b);
  if (bad) return json(res, 400, { error: bad });
  if (!allowDirect(playerOf(req))) return json(res, 429, { error: 'too_many' });
  if (b.possible.length === 1) return json(res, 200, { event: b.possible[0] });
  let event = null;
  if (hasKey() && models().line !== 'off') {
    try { const reply = await chat(directRequest(b, models().line), t0 + DIRECT_BUDGET_MS); event = pickDirected(reply, b.possible); }
    catch (e) { if (!(e instanceof SarvamError)) throw e; }
  }
  console.log(`[direct] ${b.possible.length} options -> ${event} ${Date.now() - t0}ms`);
  json(res, 200, { event });
}

// The built game from dist/, on the same address as /api/*.
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon' };

async function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'get_only' });
  let rel; try { rel = decodeURIComponent(url.pathname); } catch { return json(res, 400, { error: 'bad_path' }); }
  const file = normalize(join(DIST, rel.endsWith('/') ? rel + 'index.html' : rel));
  if (rel.includes('\\') || !file.startsWith(DIST)) return json(res, 403, { error: 'bad_path' }); // a backslash is a folder separator on Windows only: refuse it everywhere
  let path = file, info = await stat(path).catch(() => null);
  if (!info?.isFile()) { path = join(DIST, 'index.html'); info = await stat(path).catch(() => null); }
  if (!info) return json(res, 404, { error: 'no_build' }); // run npm run build first
  // Files named after their content never change. Everything else is kept too, but the browser asks first whether it is still current.
  const hashed = [`${sep}assets${sep}`, `${sep}voice${sep}`].some(d => path.includes(d)), etag = `"${info.size.toString(36)}-${Math.round(info.mtimeMs).toString(36)}"`;
  const headers = { etag, 'cache-control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache' };
  if (req.headers['if-none-match']?.split(',').some(t => t.trim().replace(/^W\//, '') === etag)) { res.writeHead(304, headers); return res.end(); }
  const body = await readFile(path);
  res.writeHead(200, { ...headers, 'content-type': TYPES[extname(path).toLowerCase()] || 'application/octet-stream', 'content-length': body.length });
  res.end(req.method === 'HEAD' ? undefined : body);
}

const server = createServer(async (req, res) => {
  let url;
  try { url = new URL(`http://local${req.url.startsWith('/') ? '' : '/'}${req.url}`); } catch { return json(res, 400, { error: 'bad_path' }); }
  try {
    if (url.pathname === '/api/health') return json(res, 200, health());
    if (req.method === 'POST' && url.pathname.startsWith('/api/') && !fromGame(req)) return json(res, 403, { error: 'not_from_game' });
    if (url.pathname === '/api/speak') return req.method === 'POST' ? await speak(req, res) : json(res, 405, { error: 'post_only' });
    if (url.pathname === '/api/direct') return req.method === 'POST' ? await direct(req, res) : json(res, 405, { error: 'post_only' });
    if (url.pathname === '/api/tell') return req.method === 'POST' ? await tell(req, res) : json(res, 405, { error: 'post_only' });
    if (url.pathname === '/api/answer') return req.method === 'POST' ? await answer(req, res, url) : json(res, 405, { error: 'post_only' });
    if (url.pathname.startsWith('/api/')) return json(res, 404, { error: 'not_found' });
    await serveStatic(req, res, url);
  } catch (e) {
    if (e instanceof SarvamError) return json(res, e.status, { error: e.code });
    console.error(`[server] ${req.method} ${url.pathname}`, e.stack);
    if (!res.headersSent) json(res, 500, { error: 'server_error' });
  }
});

server.listen(PORT, () => console.log(`[server] http://localhost:${PORT} key=${hasKey() ? 'set' : 'missing'}`));
