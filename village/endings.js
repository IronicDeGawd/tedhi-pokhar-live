// The ending, decided here so the game can take it from the brain (#48). The same rule as endingFor in src/story.js:
// trust starts at 50 and each choice moves it (clamped to 0..100 after every chapter), and the file is the mark each
// choice left. village/test/endings.test.js keeps these numbers equal to the episode files and the result equal to the game's.
export const TRUST = {
  ep1: { return: 5, keep: -10, meeting: 10 },
  ep2: { pump: 10, road: -10, split: -5 },
  ep3: { girdhari: -5, gupta: -5, search: 10 },
  ep4: { pay: 5, bill: -5, own: 10 },
  ep5: { hide: -15, show: 10, savitri: 10 },
  ep6: { pond: 0, revote: 5, share: 5 },
  ep7: { leave: 0, tear: 0, month: 0 },
};
export const MARK = {
  ep1: { return: 'mixed', keep: 'bad', meeting: 'good' },
  ep2: { pump: 'good', road: 'mixed', split: 'bad' },
  ep3: { girdhari: 'mixed', gupta: 'mixed', search: 'bad' },
  ep4: { pay: 'good', bill: 'mixed', own: 'bad' },
  ep5: { hide: 'good', show: 'bad', savitri: 'mixed' },
  ep6: { pond: 'mixed', revote: 'good', share: 'bad' },
  ep7: { leave: 'mixed', tear: 'bad', month: 'good' },
};
const ORDER = Object.keys(TRUST);

export function trustOf(choices) {
  let t = 50;
  for (const ep of ORDER) if (choices[ep] != null) t = Math.min(100, Math.max(0, t + (TRUST[ep][choices[ep]] ?? 0)));
  return t;
}

// The most common mark; a tie is mixed. Only chapters 1 to 6: the letter was written before the last entry.
export function fileMarkOf(choices) {
  const marks = ORDER.slice(0, 6).filter(ep => choices[ep] != null).map(ep => MARK[ep][choices[ep]]);
  const n = m => marks.filter(x => x === m).length, best = ['good', 'mixed', 'bad'].sort((a, b) => n(b) - n(a));
  return n(best[0]) > n(best[1]) ? best[0] : 'mixed';
}

// One of end_stay, end_split, end_alone, end_city, end_transfer. Null until the letter is answered.
export function endingOf(choices) {
  const c = choices.ep7, trust = trustOf(choices);
  if (!c) return null;
  if (c === 'month') return 'end_split';
  if (c === 'tear') return trust >= 60 ? 'end_stay' : 'end_split';
  return trust < 45 ? 'end_alone' : fileMarkOf(choices) === 'good' ? 'end_city' : 'end_transfer';
}
