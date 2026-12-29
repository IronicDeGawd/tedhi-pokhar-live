// Free talk through all seven chapters: what the game sends to /api/tell is true by then, and the server takes it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { happened, factsFor, choiceFor, PLAYED, TALKERS } from '../../src/converse.js';
import { AFTER, CHAPTERS } from '../../src/story.js';
import { badTell, MAX_FACTS } from '../tell.js';
import { DECISIONS } from '../../village/rules.js';

const eps = Object.fromEntries(CHAPTERS.map(id => [id, JSON.parse(readFileSync(`public/episodes/${id}.json`, 'utf8'))]));
const LAYOUT = Object.fromEntries(Object.entries(eps.ep1.choices).map(([id, c]) => [id, c.layout]));
const FIRST = { ep1: 'meeting', ep2: 'pump', ep3: 'search', ep4: 'pay', ep5: 'show', ep6: 'pond', ep7: 'month' };
// The game at this day and hour, with the chapters answered that have come by then.
const at = (day, hour, all = FIRST) => ({ day, hour, layout: LAYOUT[all.ep1], choices: Object.fromEntries(Object.entries(all).filter(([ep]) => ep === 'ep1' || day > PLAYED[ep] || (day === PLAYED[ep] && hour >= Math.ceil(eps[ep].when.hours[0])))) });
const mixes = CHAPTERS.flatMap(ep => Object.keys(eps[ep].choices).map(id => ({ ...FIRST, [ep]: id })));

test('the days of the chapters are those of the episode files', () => {
  assert.deepEqual(PLAYED, Object.fromEntries(CHAPTERS.slice(1).map(ep => [ep, eps[ep].when.day])));
});

test('the server takes whatever the game can send, on every day and after every choice', () => {
  const heard = ['', 'क्या हाल है', 'पानी', 'सड़क', 'शादी', 'चिट्ठी', 'पैसे', 'वोट', 'मल्लिका', 'विधायक जी', 'सिक्का'], sent = new Set();
  for (const all of mixes) for (let day = 1; day <= 10; day++) for (const hour of [9, 13, 18, 21]) for (const who of TALKERS) for (const h of heard) {
    const w = at(day, hour, all), facts = factsFor(who, w, h), choice = choiceFor(w.choices, facts[0]);
    assert.equal(badTell({ who, kind: 'chat', heard: h, choice, facts, mood: 'calm' }), null, `${who} day ${day}: ${choice} ${facts}`);
    assert.ok(facts.length <= Math.min(1, MAX_FACTS) && Object.values(w.choices).includes(choice)); sent.add(choice);
  }
  assert.deepEqual([...sent].sort(), Object.values(DECISIONS).flatMap(d => Object.keys(d)).sort(), 'every choice of every chapter gets told');
});

test('nobody knows of a choice, or of what it brings back, before it has happened', () => {
  for (const all of mixes) for (const [ep, id] of Object.entries(all)) if (ep !== 'ep1') {
    const fact = DECISIONS[ep][id], day = PLAYED[ep];
    assert.ok(!happened(at(day, 6, all)).includes(fact), `${fact} too early`); assert.ok(happened(at(day, 21, all)).includes(fact), fact);
    for (const [d, names] of Object.entries(AFTER[`${ep}:${id}`] || {})) for (const n of names) { assert.ok(!happened(at(+d, 7, all)).includes(n), `${n} too early`); assert.ok(happened(at(+d, 18, all)).includes(n), n); }
  }
  for (const [key, days] of Object.entries(AFTER)) { const [ep, id] = key.split(':'), other = mixes.filter(m => m[ep] !== id); for (const n of Object.values(days).flat()) for (const m of other) assert.ok(!happened(at(10, 12, m)).includes(n), n); }
});

test('the wedding people remember is the one the village had, whatever the scores are later', () => {
  const kind = (ep1, ep2) => happened(at(9, 12, { ...FIRST, ep1, ep2 })).filter(f => f.startsWith('wed_'));
  assert.deepEqual([kind('meeting', 'pump'), kind('keep', 'split'), kind('return', 'road'), kind('keep', 'road'), kind('meeting', 'road')], [['wed_mud'], ['wed_split'], ['wed_dry'], ['wed_good'], ['wed_good']]);
});

test('you get what you asked about, and the decision it goes back to', () => {
  const w = at(9, 12), ask = (heard, who = 'savitri') => { const [f] = factsFor(who, w, heard); return [f, choiceFor(w.choices, f)]; };
  assert.deepEqual(ask('वो चिट्ठी आई थी'), ['letter_answered', 'month']);
  assert.deepEqual(ask('सिक्का मिल गया क्या'), ['coin_found', 'pond']);
  assert.deepEqual(ask('समिति ने क्या लिखा'), ['committee', 'show']);
  assert.deepEqual(ask('पिंटू की तनख़्वाह का क्या हुआ'), ['pintu_paid', 'pay']);
  assert.deepEqual(ask('मल्लिका कैसी है'), ['mallika_found', 'search']);
  assert.deepEqual(ask('रजिस्टर कहाँ है'), ['register', 'search']);
  assert.deepEqual(ask('हैंडपंप में पानी आ रहा है'), ['pump_fixed', 'pump']);
  assert.deepEqual(ask('शादी कैसी रही'), ['wed_mud', 'pump']);
  assert.deepEqual(ask('साइकिल कैसी है'), ['crash', 'meeting']);
  const road = at(9, 12, { ...FIRST, ep2: 'road' });
  for (const s of ['सड़क कैसी है', 'सड़क कैसी है'.normalize('NFD'), 'how is the road']) assert.deepEqual(factsFor('raju', road, s), ['road_fixed'], s);
  assert.notDeepEqual(ask('बिल्कुल ठीक', 'raju')[0], 'gupta_bill', '"certainly" is not about the bill');
});

test('unasked, everyone speaks of what concerns them', () => {
  const w = at(9, 12);
  assert.deepEqual(TALKERS.map(who => factsFor(who, w)[0]), ['letter_answered', 'visit_truth', 'register', 'no_credit', 'two_thanks', 'coin_found']);
});
