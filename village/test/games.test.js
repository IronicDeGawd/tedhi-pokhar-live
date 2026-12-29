// 1,000 automatic games (PDF "How we know it works"). Each plays like the game with 105B off: happen(pick) every hour.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createVillage } from '../engine.js';
import { readFileSync } from 'node:fs';
import { EVENTS, FIXED, BIG_DAYS } from '../events/index.js';
import { DECISIONS } from '../rules.js';
import { PEOPLE } from '../routines.js';
import { sentence } from '../../server/tell.js';

const GAMES = 1000, CHOICES = ['meeting', 'return', 'keep'];
// Standing spots per place in src/folk.js PLACES. Homes are inside, so they are not counted.
const SPOTS = { panchayat: 3, stall: 4, tent_house: 2, pump: 2, peepal: 2, mandir: 1, shed: 2, pond: 1, lane: 2, fields: 1 };

// Chapters 2 to 7 are answered in the hour after they start, a different mix of choices in every game.
const LATER = ['ep2', 'ep3', 'ep4', 'ep5', 'ep6', 'ep7'].map((ep, i) => {
  const { when } = JSON.parse(readFileSync(new URL(`../../public/episodes/${ep}.json`, import.meta.url), 'utf8'));
  return { ep, day: when.day, hour: Math.ceil(when.hours[0]), pick: seed => Object.keys(DECISIONS[ep])[Math.floor(seed / 3 ** (i + 1)) % 3] };
});

function playGame(seed) {
  const v = createVillage({ seed }), choice = CHOICES[seed % 3], choices = { ep1: choice };
  v.decide('ep1', choice);
  if (seed % 4 === 0) v.saw('girdhari', 'fed_dog');
  const hours = [];
  for (;;) {
    const now = v.step();
    if (now.over) break;
    hours.push(now);
    if (now.pick) v.happen(now.pick);
    for (const c of LATER) if (c.day === now.day && c.hour === now.hour) v.decide(c.ep, choices[c.ep] = c.pick(seed));
  }
  return { v, choice, choices, hours, happened: v.save().happened.map(h => h.event) };
}

const games = Array.from({ length: GAMES }, (_, i) => playGame(i + 1));

test('every event happens in some of the 1,000 games', () => {
  const count = Object.fromEntries(Object.keys(EVENTS).map(e => [e, 0]));
  for (const g of games) for (const e of g.happened) count[e]++;
  for (const [e, n] of Object.entries(count)) assert.ok(n >= 10, `${e} happened in ${n} games`);
});

test('every game runs all nine days, 16 hours a day', () => {
  for (const g of games) assert.equal(g.hours.length, 9 * 16);
});

test('no routine gets stuck: every villager goes to at least two places and does two things each day', () => {
  for (const g of games) for (let day = 1; day <= 9; day++) {
    const hours = g.hours.filter(h => h.day === day);
    for (const id of PEOPLE) {
      assert.ok(new Set(hours.map(h => h.who[id].place)).size >= 2, `${id} day ${day}`);
      assert.ok(new Set(hours.map(h => h.who[id].doing)).size >= 2, `${id} day ${day}`);
    }
  }
});

// Events on a fixed day bring their people to one place, and the game has its own standing spots for those (src/events.js, src/story.js).
const gathered = h => FIXED.some(e => (e.day === h.day || !!e.days?.[h.day]) && h.hour >= e.hour && h.hour < e.hour + e.lasts);

test('the big days come on their day in every game, and the ninth day brings a verdict', () => {
  for (const g of games) {
    for (const e of BIG_DAYS) assert.ok(g.v.save().happened.some(x => x.event === e.id && x.day === e.day && x.hour === e.hour), `${e.id} in game`);
    const f = g.v.save().facts;
    assert.ok(['good', 'mixed', 'bad'].includes(f.verdict_outcome) && Number.isInteger(f.verdict_balance));
    const wed = g.hours.find(h => h.day === 3 && h.hour === 19);
    for (const id of PEOPLE) assert.equal(wed.who[id].place, 'home_shivnath');
  }
  const outcomes = new Set(games.map(g => g.v.save().facts.verdict_outcome));
  assert.ok(outcomes.size >= 2, `verdicts seen: ${[...outcomes]}`);
});

test('no two villagers stand in the same spot: never more people at a place than it has spots', () => {
  for (const g of games) for (const h of g.hours.filter(h => !gathered(h))) {
    const at = {};
    for (const id of PEOPLE) { const p = h.who[id].place; if (SPOTS[p]) at[p] = (at[p] || 0) + 1; }
    for (const [p, n] of Object.entries(at)) assert.ok(n <= SPOTS[p], `day ${h.day} ${h.hour}:00 ${n} people at ${p}`);
  }
});

const rate = (choice, event) => { const of = games.filter(g => g.choice === choice); return of.filter(g => g.happened.includes(event)).length / of.length; };

test('the crash is at least three times as likely after one of the chair choices', () => {
  const r = Object.fromEntries(CHOICES.map(c => [c, rate(c, 'crash')]));
  const [top, ...rest] = Object.values(r).sort((a, b) => b - a);
  assert.ok(rest.every(x => top >= 3 * x), `crash rates ${JSON.stringify(r)}`);
});

test('Mallika in the pond before chapter 3 is a sometimes thing, not every week', () => {
  const r = games.filter(g => g.happened.includes('mallika_missing')).length / games.length;
  assert.ok(r >= 0.1 && r <= 0.45, `mallika_missing in ${(100 * r).toFixed(0)}% of games`); // it was 61%: she went missing twice in most weeks
});

test('the three choices lead to clearly different days', () => {
  const profile = c => Object.keys(EVENTS).map(e => rate(c, e));
  const far = (a, b) => a.reduce((t, x, i) => t + Math.abs(x - b[i]), 0);
  const [m, r, k] = CHOICES.map(profile);
  for (const [a, b, name] of [[m, r, 'meeting/return'], [m, k, 'meeting/keep'], [r, k, 'return/keep']]) assert.ok(far(a, b) >= 0.5, `${name} differ by ${far(a, b).toFixed(2)}`);
});

test('every event can be traced back through facts to its cause', () => {
  for (const g of games.slice(0, 300)) for (const e of g.happened) {
    const chain = g.v.why(e);
    for (const f of chain) assert.ok(sentence(f), `${e}: ${f} has no sentence`);
    const ev = EVENTS[e], needsFacts = Object.values(ev.needs.facts || {}).some(w => w === true);
    if (needsFacts) assert.ok(chain.length > 0, `${e} has needs but no cause`);
  }
  const crash = games.find(g => g.choice === 'meeting' && g.happened.includes('crash') && g.v.why('crash').length);
  assert.deepEqual(crash.v.why('crash'), ['chairs_outside', 'shivnath_insulted', 'mallika_rough']);
});
