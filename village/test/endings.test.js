// The brain's ending is the game's ending: same numbers as the episode files, same result as endingFor in src/story.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TRUST, MARK, endingOf } from '../endings.js';
import { createVillage } from '../engine.js';
import { CHAPTERS, endingFor } from '../../src/story.js';

const eps = Object.fromEntries(CHAPTERS.map(id => [id, JSON.parse(readFileSync(new URL(`../../public/episodes/${id}.json`, import.meta.url), 'utf8'))]));

test('trust and file marks are the ones in the episode files', () => {
  assert.deepEqual(Object.keys(TRUST), CHAPTERS);
  for (const ep of CHAPTERS) for (const [id, c] of Object.entries(eps[ep].choices)) {
    assert.equal(TRUST[ep][id], c.scores.trust ?? 0, `${ep}:${id} trust`);
    assert.equal(MARK[ep][id], c.file, `${ep}:${id} mark`);
  }
});

// The game's own way to the ending: scores and file built as src/game.js does when each choice is made.
function gameEnding(choices) {
  const scores = { trust: 50, money: 50, peace: 50 }, file = [];
  for (const ep of CHAPTERS) {
    const c = eps[ep].choices[choices[ep]];
    for (const n in scores) scores[n] = Math.min(100, Math.max(0, scores[n] + (c.scores[n] || 0)));
    file.push({ record: c.record, mark: c.file });
  }
  return endingFor(choices.ep7, scores, file.slice(0, 6));
}

test('every one of the 2,187 weeks ends as it does in the game, and all five endings can happen', () => {
  const seen = new Set();
  const walk = (i, choices) => {
    if (i === CHAPTERS.length) { const e = endingOf(choices); assert.equal(e, gameEnding(choices), JSON.stringify(choices)); seen.add(e); return; }
    for (const id of Object.keys(eps[CHAPTERS[i]].choices)) walk(i + 1, { ...choices, [CHAPTERS[i]]: id });
  };
  walk(0, {});
  assert.deepEqual([...seen].sort(), ['end_alone', 'end_city', 'end_split', 'end_stay', 'end_transfer']);
});

test('the brain settles the ending when the letter is answered, and step() reports it', () => {
  const v = createVillage({ seed: 4 });
  const week = { ep1: 'meeting', ep2: 'pump', ep3: 'search', ep4: 'own', ep5: 'show', ep6: 'revote' };
  for (const [ep, c] of Object.entries(week)) v.decide(ep, c);
  assert.equal(v.step().ending, null, 'no ending before the letter');
  v.decide('ep7', 'tear');
  assert.equal(v.step().ending, gameEnding({ ...week, ep7: 'tear' }));
  assert.equal(v.step().ending, 'end_stay', 'trust 50 + 55, held at 100, keeps him');
  assert.ok(v.why('ending').length >= 1, 'the ending can be traced to the choices');
});
