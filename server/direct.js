// /api/direct: of the events the code already allows this hour, which fits best. 105B only picks; it never adds one.
import { readFileSync } from 'node:fs';
import { sentence } from './tell.js';
import { LAST_DAY } from '../village/rules.js';

const WORDS = JSON.parse(readFileSync(new URL('../village/words.json', import.meta.url), 'utf8'));
const MAX = 12;

export function badDirect(b) {
  if (!b || typeof b !== 'object') return 'bad_json';
  if (!Array.isArray(b.possible) || !b.possible.length || b.possible.length > MAX || !b.possible.every(e => typeof e === 'string' && Object.hasOwn(WORDS.events, e))) return 'bad_possible';
  if (b.facts != null && (!Array.isArray(b.facts) || b.facts.length > MAX || !b.facts.every(f => typeof f === 'string' && sentence(f)))) return 'bad_facts';
  if (!Number.isInteger(b.day) || b.day < 1 || b.day > LAST_DAY) return 'bad_day';
  if (!Number.isInteger(b.hour) || b.hour < 6 || b.hour > 21) return 'bad_hour';
  return null;
}

export function directRequest(b, model) {
  const system = [
    'You direct a story in an Indian village. Several things could happen this hour. Choose the one that best continues what has happened so far.',
    'Reply with the id of one option only, exactly as written, and nothing else.',
  ].join('\n');
  const user = [
    `Day ${b.day} of ${LAST_DAY}, ${b.hour}:00.`,
    ...(b.facts || []).map(f => `So far: ${sentence(f)}`),
    'Options:',
    ...b.possible.map(e => `${e}: ${WORDS.events[e]}`),
  ].join('\n');
  return { model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], max_tokens: 60, temperature: 0.2 }; // it often repeats the option text after the id
}

// Only an id from possible is accepted; anything else is no answer, and the game uses its own pick.
export function pickDirected(reply, possible) {
  const word = typeof reply === 'string' ? reply.trim().replace(/^["'`*]+/, '').match(/^[a-z_]+/)?.[0] : null; // it sometimes adds ": <the option>"
  return possible.includes(word) ? word : null;
}
