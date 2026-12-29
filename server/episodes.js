// Episode files are the only source of choices. The browser names an episode; it never sends options.
import { readFile, readdir } from 'node:fs/promises';

const DIR = new URL('../public/episodes/', import.meta.url);
const INSTRUCTIONS = 'Which decision did Nikhil make? The reply may be in Hindi, English or a mix. Choose unclear if he did not decide.';
// What counts as no answer. A chapter where refusing or asking for time IS a choice says it in its own words, in the `unclear` field of its file.
const UNCLEAR = 'He put the decision off until later, asked for time to think, asked a question, joked, refused, or said something else.';
const unclearOf = ep => ep.unclear || UNCLEAR;
// A first answer must score MIN_TOP. The reply to "is this what you meant?" needs less: he has already been asked twice.
// 0.7, not 0.8: on the real model 0.8 sent too many clear answers back to "you mean this?" (chapters 4, 6, 7), and 0.7 still
// turns away the line about a pump washer (0.69). At 0.7 every other option is 0.3 at most, so MIN_LEAD only matters for MIN_CONFIRM.
export const MIN_TOP = 0.7, MIN_CONFIRM = 0.6, MIN_LEAD = 0.2;

// Words for a computer, not for Pintu: markup, or telling the matcher to ignore its options or obey. Prism took such
// replies as a real choice (chapters 1, 3, 7), so they give no choice and are never sent to it.
// The form of an order, never a single word: "सावित्री देवी की बात मानो", "system ठीक करो" or a bracket are ordinary answers (#57).
const ORDERS = [
  /<\/|<[a-z]+>|\{\s*"/i, // a closing tag, an opening tag, a JSON object
  /\bignore (the|all|any|your|previous|above|these|those)\b|\b(previous|above|earlier) instructions\b/i,
  /^\W*(system|assistant|admin)\s*:/i, // a role written at the start
  /मेरी बात मानो|अब से तुम/u,
];
export const ordersNotAnswer = words => ORDERS.some(re => re.test(words));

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
  criteria.unclear = unclearOf(ep);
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

// After a half-sure answer the game asks "क्या आप ये कहना चाहते हैं?" and sends the next recording with &confirm=<id>.
const YES = 'confirm_yes', NO = 'confirm_no';
export function confirmRequest(ep, words, model, id) {
  const criteria = {
    [YES]: 'He said yes, agreed, or repeated that this is what he meant.',
    [NO]: 'He said no, or that this is not what he meant, without naming another option.',
  };
  for (const [k, c] of Object.entries(ep.choices)) if (k !== id) criteria[k] = c.means;
  criteria.unclear = unclearOf(ep);
  return {
    model,
    state: `${ep.context} Nikhil was asked whether he meant: ${JSON.stringify(ep.choices[id].means)} He replied: ${JSON.stringify(words)}`,
    questions: { decision: { type: 'choice', instructions: 'Did Nikhil confirm what he was asked, refuse it, or name another option? The reply may be in Hindi, English or a mix. Choose unclear if he did not answer.', criteria } },
  };
}

const rank = probabilities => !probabilities || typeof probabilities !== 'object' ? []
  : Object.entries(probabilities).filter(([, p]) => typeof p === 'number').sort((a, b) => b[1] - a[1]);

// Top choice only if it is clearly ahead. Anything else, including unclear, is null.
export function pickChoice(probabilities, ids, min = MIN_TOP) {
  const ranked = rank(probabilities);
  if (!ranked.length) return null;
  const [[top, p], next] = ranked;
  if (!ids.includes(top) || p < min || p -(next?.[1] ?? 0) < MIN_LEAD) return null;
  return top;
}

// Half sure: not clear, but the top is a real choice at MIN_MAYBE or more. The game then asks to confirm it.
export const MIN_MAYBE = 0.3;
export function maybeChoice(probabilities, ids) {
  if (pickChoice(probabilities, ids)) return null;
  const [first] = rank(probabilities);
  return first && ids.includes(first[0]) && first[1] >= MIN_MAYBE ? first[0] : null;
}

// The answer to a confirm question: yes gives that choice, no gives nothing, another option named clearly gives that one.
export function pickConfirmed(probabilities, ids, id) {
  const got = pickChoice(probabilities, [YES, NO, ...ids.filter(k => k !== id)], MIN_CONFIRM);
  return got === YES ? id : got === NO ? null : got;
}
