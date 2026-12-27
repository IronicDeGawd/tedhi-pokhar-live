// Episode files are the only source of choices. The browser names an episode; it never sends options.
import { readFile } from 'node:fs/promises';

const DIR = new URL('../public/episodes/', import.meta.url);
const INSTRUCTIONS = 'Which decision did Nikhil make? The reply may be in Hindi, English or a mix. Choose unclear if he did not decide.';
const UNCLEAR = 'He asked a question, joked, refused, or said something else.';
export const MIN_TOP = 0.6, MIN_LEAD = 0.2;

export const validEpisode = id => typeof id === 'string' && /^ep\d+$/.test(id);

const loaded = new Map();
export function loadEpisode(id) {
  if (!validEpisode(id)) return Promise.resolve(null);
  if (!loaded.has(id)) loaded.set(id, readFile(new URL(`${id}.json`, DIR), 'utf8').then(JSON.parse).catch(() => { loaded.delete(id); return null; }));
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

// Top choice only if it is clearly ahead. Anything else, including unclear, is null.
export function pickChoice(probabilities, ids) {
  if (!probabilities || typeof probabilities !== 'object') return null;
  const ranked = Object.entries(probabilities).filter(([, p]) => typeof p === 'number').sort((a, b) => b[1] - a[1]);
  if (!ranked.length) return null;
  const [[top, p], next] = ranked;
  if (!ids.includes(top) || p < MIN_TOP || p - (next?.[1] ?? 0) < MIN_LEAD) return null;
  return top;
}
