import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createVillage, chooseRules, holds } from '../engine.js';

// Plays until `until` returns true or the week ends; calls happen(pick) like the game does when 105B is off.
function play(v, until = () => false, { happen = true } = {}) {
  const seen = [];
  for (let i = 0; i < 200; i++) {
    const now = v.step();
    seen.push(now);
    if (happen && now.pick) v.happen(now.pick);
    if (now.over || until(now)) break;
  }
  return seen;
}

test('the PDF example: chairs outside, Shivnath hears at the stall, rough bath, Mallika charges, crash', () => {
  let found = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const v = createVillage({ seed });
    v.decide('ep1', 'meeting');
    const hours = play(v, now => now.day > 2 || v.save().happened.length > 0, { happen: false });
    const heard = hours.find(h => h.news.some(n => n.to === 'shivnath' && n.fact === 'chairs_outside'));
    assert.ok(heard, `seed ${seed}: Shivnath hears about the chairs`);
    assert.equal(heard.day, 1);
    if (heard.weather !== 'rain') { assert.equal(heard.who.shivnath.place, 'stall'); assert.equal(heard.hour, 17); } // in the rain they sit together at the panchayat earlier
    const charge = hours.find(h => h.day === 2 && h.hour === 8);
    if (!charge || charge.weather === 'rain') continue; // in the rain Mallika keeps to her rain day
    assert.equal(charge.who.mallika.doing, 'charge');
    assert.equal(charge.who.mallika.place, 'lane');
    assert.equal(charge.who.raju.place, 'lane');
    if (charge.possible.includes('crash')) found++;
  }
  assert.ok(found >= 25, `crash possible on day 2 at 8 in ${found}/40 games`);
});

test('why() walks the crash back to the chairs, oldest first', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const v = createVillage({ seed });
    v.decide('ep1', 'meeting');
    const hours = play(v, now => now.possible.includes('crash') && now.who.mallika.place === 'lane', { happen: false });
    if (!hours.at(-1).possible.includes('crash')) continue;
    assert.equal(v.happen('crash'), true);
    assert.deepEqual(v.why('crash'), ['chairs_outside', 'shivnath_insulted', 'mallika_rough']);
    return;
  }
  assert.fail('no game reached the crash');
});

test('a villager reacts only to what they know: chairs returned, so no insult', () => {
  const v = createVillage({ seed: 3 });
  v.decide('ep1', 'return');
  play(v, now => now.day > 2, { happen: false });
  const s = v.save();
  assert.ok(!s.facts.shivnath_insulted);
  assert.ok(!s.facts.mallika_rough);
});

test('happen() takes only an event from possible', () => {
  const v = createVillage({ seed: 1 });
  v.step();
  assert.equal(v.happen('crash'), false);
  assert.equal(v.happen('nothing'), false);
});

test('whoever is at the place sees the event and knows its facts', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const v = createVillage({ seed });
    v.decide('ep1', 'meeting');
    const hours = play(v, now => now.possible.includes('crash'), { happen: false });
    if (!hours.at(-1).possible.includes('crash')) continue;
    v.happen('crash');
    const s = v.save();
    assert.ok(s.known.raju.includes('crash') && s.known.raju.includes('stall_broken'));
    assert.ok(!s.known.savitri.includes('crash'), 'Savitri was at home');
    assert.equal(v.step().who.raju.mood, 'surprised');
    return;
  }
  assert.fail('no game reached the crash');
});

test('anger fades over days unless something feeds it', () => {
  const v = createVillage({ seed: 9 });
  v.decide('ep1', 'meeting');
  const anger = [];
  play(v, now => { if (now.hour === 6) anger[now.day] = v.save().facts.shivnath_anger || 0; return false; }, { happen: false });
  assert.equal(anger[2], 0.6, 'fed on day 1, so no fade on day 2');
  assert.ok(anger[4] < anger[3] && anger[5] < anger[4], `fades: ${anger.join(', ')}`);
});

test('Pintu minds being paid last, and gets over it', () => {
  const v = createVillage({ seed: 3 });
  v.decide('ep4', 'bill');
  play(v, now => now.day === 2 && now.hour === 6, { happen: false });
  assert.equal(v.save().facts.pintu_anger, 0.6, '1.5 times his temper of 0.4');
  play(v, now => now.day === 6, { happen: false });
  assert.ok(v.save().facts.pintu_anger < 0.6);
  const paid = createVillage({ seed: 3 });
  paid.decide('ep4', 'pay');
  play(paid, now => now.hour === 8, { happen: false });
  assert.ok(!paid.save().facts.pintu_anger, 'paid first, nothing to mind');
});

test('of the rules that fit, the most specific one in a group wins', () => {
  const s = { facts: { a: true, b: true }, known: {}, hour: 8, day: 1, weather: 'clear' };
  const rules = [{ id: 'one', group: 'g', when: { facts: { a: true } } }, { id: 'two', group: 'g', when: { facts: { a: true, b: true } } }, { id: 'other', when: { facts: { a: true } } }];
  assert.deepEqual(chooseRules(rules, { s, who: {} }).map(r => r.id), ['two', 'other']);
  assert.equal(holds({ facts: { a: 0.5 } }, { s: { ...s, facts: { a: 0.4 } }, who: {} }), false);
  assert.equal(holds({ facts: { a: { below: 0.5 } } }, { s: { ...s, facts: {} }, who: {} }), true);
});

test('a saved game carries on exactly, mid-week', () => {
  const a = createVillage({ seed: 21 });
  a.decide('ep1', 'meeting');
  play(a, now => now.day === 2 && now.hour === 7);
  const b = createVillage({ saved: JSON.parse(JSON.stringify(a.save())) });
  for (let i = 0; i < 40; i++) { const x = a.step(), y = b.step(); assert.deepEqual(y, x); if (x.pick) { a.happen(x.pick); b.happen(y.pick); } }
});

test('saw() makes the fact known to that villager only', () => {
  const v = createVillage({ seed: 2 });
  v.saw('girdhari', 'fed_dog');
  const s = v.save();
  assert.ok(s.facts.fed_dog && s.known.girdhari.includes('fed_dog') && !s.known.raju.includes('fed_dog'));
  v.saw('girdhari', 'Bad Fact!');
  assert.equal(v.save().facts['Bad Fact!'], undefined);
});
