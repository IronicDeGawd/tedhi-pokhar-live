// Episode files are the only source of choices. The browser names an episode; it never sends options.
import { readFile, readdir } from 'node:fs/promises';

const DIR = new URL('../public/episodes/', import.meta.url);
const INSTRUCTIONS = 'Which decision did Nikhil make? The reply may be in Hindi, English or a mix. Choose unclear if he did not decide.';
const UNCLEAR = 'He put the decision off until later, asked for time to think, asked a question, joked, refused, or said something else.';
export const MIN_TOP = 0.6, MIN_LEAD = 0.2;

export const validEpisode = id => typeof id === 'string' && /^ep\d+$/.test(id);

const loaded = new Map();
export function loadEpisode(id) {
  if (!validEpisode(id)) return Promise.resolve(null);
  if (!loaded.has(id)) loaded.set(id, readFile(new URL(`${id}.json`, DIR), 'utf8').then(JSON.parse).catch(e => {
    if (e.code !== 'ENOENT') console.error(`[episodes] ${id} unreadable:`, e.message);
    loaded.delete(id); return null;
  }));
  return loaded.get(id);
}

// The player's words go into state as a quoted string, never into instructions or criteria.
export function decisionRequest(ep, words, model) {
  const criteria = Object.fromEntries(Object.entries(ep.choices).map(([id, c]) => [id, c.means]));
  criteria.unclear = UNCLEAR;
  return {
    model,
    state: `${ep.context} Nikhil replied: ${JSON.stringify(words)}`,
    questions: { decision: { type: 'choice', instructions: INSTRUCTIONS, criteria } },
  };
}

// Every line the game may ask to voice: each string in an episode file, plus the news anchor's
// "<headline>। <ticker>।" that src/game.js builds from a bulletin. Nothing else gets spoken.
export function linesOf(ep) {
  const lines = new Set();
  const walk = v => {
    if (typeof v === 'string') lines.add(v);
    else if (v && typeof v === 'object') {
      if (typeof v.headline === 'string' && typeof v.ticker === 'string') lines.add(`${v.headline}। ${v.ticker}।`);
      Object.values(v).forEach(walk);
    }
  };
  walk(ep);
  return lines;
}

export async function allLines() {
  const ids = (await readdir(DIR)).map(f => f.replace(/\.json$/, '')).filter(validEpisode);
  const lines = new Set();
  const eps = await Promise.all(ids.map(loadEpisode));
  if (eps.includes(null)) throw new Error('an episode file could not be read'); // never keep a partial set
  for (const ep of eps) for (const l of linesOf(ep)) lines.add(l);
  return lines;
}

// Top choice only if it is clearly ahead. Anything else, including unclear, is null.
export function pickChoice(probabilities, ids) {
  if (!probabilities || typeof probabilities !== 'object') return null;
  const ranked = Object.entries(probabilities).filter(([, p]) => typeof p === 'number').sort((a, b) => b[1] - a[1]);
  if (!ranked.length) return null;
  const [[top, p], next] = ranked;
  if (!ids.includes(top) || p < MIN_TOP || p - (next?.[1] ?? 0) < MIN_LEAD) return null;
  return top;
}
