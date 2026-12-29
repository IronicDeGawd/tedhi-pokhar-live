// The brain and the game tell the same story: every choice of chapters 1 to 7 does here what it does in src/story.js and src/events.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createVillage } from '../engine.js';
import { DECISIONS, PRESENT, LAST_DAY } from '../rules.js';
import { EVENTS, FIXED } from '../events/index.js';
import { PEOPLE } from '../routines.js';
import { AFTER, CHAPTERS, mallikaGone, pintuQuiet, weddingFor } from '../../src/story.js';
import { EVENTS as SHOWN, WEDDING, eventAt } from '../../src/events.js';

const eps = Object.fromEntries(CHAPTERS.map(id => [id, JSON.parse(readFileSync(new URL(`../../public/episodes/${id}.json`, import.meta.url), 'utf8'))]));
const people = who => Object.keys(who).filter(id => PEOPLE.includes(id)).sort();

// Plays all nine days with these choices. Each is made in the hour after its chapter starts, like a player who does not dawdle.
function play(choices, { seed = 1, each = () => {} } = {}) {
  const v = createVillage({ seed }), made = {};
  const decide = ep => { if (choices[ep]) v.decide(ep, made[ep] = choices[ep]); };
  decide('ep1');
  for (;;) {
    const now = v.step();
    if (now.over) return v;
    if (now.pick) v.happen(now.pick);
    each(now, v.save(), made);
    for (const ep of CHAPTERS.slice(1)) if (eps[ep].when.day === now.day && Math.ceil(eps[ep].when.hours[0]) === now.hour) decide(ep);
  }
}
const FIRST = { ep1: 'meeting', ep2: 'pump', ep3: 'search', ep4: 'pay', ep5: 'show', ep6: 'pond', ep7: 'month' };

test('the brain knows every choice of every chapter, and calls it what the episode file calls it', () => {
  assert.deepEqual(Object.keys(DECISIONS), CHAPTERS);
  for (const ep of CHAPTERS) {
    assert.deepEqual(Object.keys(DECISIONS[ep]).sort(), Object.keys(eps[ep].choices).sort(), ep);
    if (ep !== 'ep1') for (const [id, c] of Object.entries(eps[ep].choices)) assert.equal(DECISIONS[ep][id], c.layout, `${ep}:${id}`);
  }
});

test('whoever stands in the scene after a choice knows of it at once', () => {
  for (const ep of CHAPTERS.slice(1, -1)) for (const [id, c] of Object.entries(eps[ep].choices)) assert.deepEqual([...PRESENT[ep][id]].sort(), people(SHOWN[c.then.event].who), `${ep}:${id}`);
});

test('what a choice brings back comes on the same day, in the same hours, to the same people', () => {
  const back = Object.entries(AFTER).flatMap(([key, days]) => Object.entries(days).flatMap(([day, names]) => names.map(name => ({ key, day: Number(day), name }))));
  assert.deepEqual(FIXED.filter(e => !e.big && !e.calendar).map(e => e.id).sort(), back.map(b => b.name).sort());
  for (const { key, day, name } of back) {
    const e = EVENTS[name], [from, to] = SHOWN[name].hours, [ep, id] = key.split(':');
    assert.equal(e.day, day, name);
    assert.ok(e.hour >= from && e.hour + e.lasts <= Math.ceil(to), `${name}: ${e.hour} + ${e.lasts} in ${from} to ${to}`);
    assert.deepEqual([...e.who].sort(), people(SHOWN[name].who), name);
    for (const choice of Object.keys(eps[ep].choices)) {
      const s = play({ ...FIRST, [ep]: choice }).save();
      assert.equal(s.happened.some(h => h.event === name && h.day === day && h.hour === e.hour), choice === id, `${name} after ${ep}:${choice}`);
    }
  }
});

test('the ordinary days are the game calendar: same hours and people, and on the days eventAt in src/events.js gives them', () => {
  const calendar = FIXED.filter(e => e.calendar);
  for (const e of calendar) {
    const [from, to] = SHOWN[e.id].hours;
    assert.ok(e.hour >= from && e.hour + e.lasts <= Math.ceil(to), `${e.id}: ${e.hour} + ${e.lasts} in ${from} to ${to}`);
    assert.deepEqual([...e.who].sort(), people(SHOWN[e.id].who), e.id);
  }
  // Every way the chairs went, with and without a complaint on paper (no pakoras on day 4), over a few weathers.
  for (const ep1 of Object.keys(eps.ep1.choices)) for (const ep3 of Object.keys(eps.ep3.choices)) for (const seed of [1, 2, 3, 4]) {
    const layout = eps.ep1.choices[ep1].layout;
    play({ ...FIRST, ep1, ep3 }, { seed, each: (now, s, made) => {
      for (const e of calendar.filter(e => e.hour === now.hour)) {
        const want = now.weather !== 'rain' && eventAt(now.day, e.hour + 0.5, layout, { choices: made }) === e.id;
        const got = s.happened.some(h => h.event === e.id && h.day === now.day);
        assert.equal(got, want, `${e.id} on day ${now.day}, chairs ${ep1}, ep3 ${ep3}, seed ${seed}, ${now.weather}`);
      }
    } });
  }
});

test('the three big days are the days of the wedding, the MLA and the letter', () => {
  assert.equal(EVENTS.wedding.day, WEDDING);
  assert.equal(EVENTS.mla_visit.day, eps.ep5.when.day);
  assert.equal(EVENTS.verdict.day, eps.ep7.when.day);
  assert.equal(LAST_DAY, eps.ep7.when.day);
});

test('the village gets the wedding the game shows', () => {
  for (const [ep1, a] of Object.entries(eps.ep1.choices)) for (const [ep2, b] of Object.entries(eps.ep2.choices)) {
    const f = play({ ...FIRST, ep1, ep2 }).save().facts, want = weddingFor({ ep1, ep2 }, 50 + a.scores.peace + b.scores.peace, a.layout);
    assert.deepEqual(['wed_good', 'wed_dry', 'wed_split', 'wed_mud'].filter(w => f[w]), [want], `${ep1}, ${ep2}`);
  }
});

test('Mallika is gone in the same hours as in the game', () => {
  for (const ep3 of [undefined, ...Object.keys(eps.ep3.choices)]) play({ ...FIRST, ep3 }, {
    each: (now, s, made) => assert.equal(!!s.facts.mallika_gone, mallikaGone(now.day, now.hour, made), `${ep3}: day ${now.day} at ${now.hour}`),
  });
});

test('while Mallika is gone Shivnath waits at the empty post, and there is no crash', () => {
  for (let seed = 1; seed <= 40; seed++) play({ ...FIRST, ep3: undefined }, { seed, each: (now, s) => {
    if (!s.facts.mallika_gone) return;
    assert.equal(now.who.mallika.place, 'pond');
    assert.ok(!now.possible.includes('crash'));
    if (now.hour === 10 && !FIXED.some(e => e.day === now.day)) assert.equal(now.who.shivnath.place, 'shed');
  } });
});

test('Pintu strikes until he has an answer, and paid last he goes quiet as long as in the game', () => {
  for (const ep4 of [undefined, 'pay', 'bill', 'own']) {
    const strikes = [];
    play({ ...FIRST, ep4 }, { each: (now, s, made) => {
      if (s.facts.pintu_on_strike) strikes.push(now.day);
      if (now.day !== 5 || now.hour > 11) assert.equal(!!s.facts.pintu_quiet, pintuQuiet(now.day, made), `${ep4}: day ${now.day} at ${now.hour}`);
      if (s.facts.pintu_quiet) assert.ok(now.news.every(n => n.from !== 'pintu'), 'he tells nobody anything');
    } });
    assert.ok(strikes.includes(5), `${ep4}: he strikes on day 5`);
    assert.equal(strikes.includes(6), !ep4, `${ep4}: and on day 6 only without an answer`);
  }
});

test('a complaint angers the one it is about, and finding Mallika calms Shivnath', () => {
  const evening = (ep3, id) => { let a; play({ ...FIRST, ep3 }, { each: (now, s) => { if (now.day === 4 && now.hour === 21) a = s.facts[`${id}_anger`] || 0; } }); return a; };
  assert.ok(evening('girdhari', 'gupta') >= 0.5 && evening('search', 'gupta') < 0.5);
  assert.ok(evening('gupta', 'girdhari') >= 0.5 && evening('search', 'girdhari') < 0.5);
  assert.equal(evening('search', 'shivnath'), 0);
});

test('every later event walks back to the choice that caused it', () => {
  for (const [key, days] of Object.entries(AFTER)) for (const name of Object.values(days).flat()) {
    const [ep, id] = key.split(':'), v = play({ ...FIRST, [ep]: id });
    assert.ok(v.why(name).includes(DECISIONS[ep][id]), `${name}: ${v.why(name)}`);
  }
});

test('a village where no chapter was answered still reaches the ninth day', () => {
  const s = play({}).save();
  assert.deepEqual(FIXED.filter(e => !e.calendar && s.happened.some(h => h.event === e.id)).map(e => e.id), ['wedding', 'mla_visit', 'verdict']);
});
