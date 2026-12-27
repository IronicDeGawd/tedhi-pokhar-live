// The speech server: one program that answers the game's /api/* calls. See context/plan/speech-server.md.
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadEpisode, validEpisode, decisionRequest, pickChoice } from './episodes.js';
import { hasKey, health, models, transcribe, decide, SarvamError } from './sarvam.js';

const envFile = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const PORT = Number(process.env.PORT) || 8787;
const MAX_AUDIO = 2_000_000;
const ANSWER_BUDGET_MS = 7500; // the game gives up at 8 s, retries included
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

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://local');
  try {
    if (url.pathname === '/api/health') return json(res, 200, health());
    if (url.pathname === '/api/answer') return req.method === 'POST' ? await answer(req, res, url) : json(res, 405, { error: 'post_only' });
    json(res, 404, { error: 'not_found' });
  } catch (e) {
    if (e instanceof SarvamError) return json(res, e.status, { error: e.code });
    console.log('[server]', e.name);
    if (!res.headersSent) json(res, 500, { error: 'server_error' });
  }
});

server.listen(PORT, () => console.log(`[server] http://localhost:${PORT} key=${hasKey() ? 'set' : 'missing'}`));
