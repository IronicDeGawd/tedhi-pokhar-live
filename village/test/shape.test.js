import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createVillage } from '../engine.js';
import { LAST_DAY } from '../rules.js';

const IDS = ['pintu', 'shivnath', 'girdhari', 'gupta', 'savitri', 'raju', 'mallika', 'dog', 'goats', 'hens'];
const PLACES = ['panchayat', 'stall', 'tent_house', 'shed', 'pump', 'pond', 'peepal', 'lane', 'fields', 'mandir'];
const DOING = ['stand', 'walk', 'sit', 'talk', 'argue', 'sweep', 'make_tea', 'wash_buffalo', 'count_chairs', 'pump_water', 'pray', 'cycle', 'graze', 'sleep', 'charge'];
const MOODS = ['calm', 'warm', 'worried', 'doubtful', 'surprised', 'annoyed'];
const WEATHER = ['clear', 'cloudy', 'rain'];

export function checkStep(now) {
  assert.ok(Number.isInteger(now.day) && now.day >= 1 && now.day <= LAST_DAY,`day ${now.day}`);
  assert.ok(Number.isInteger(now.hour) && now.hour >= 6 && now.hour <= 21, `hour ${now.hour}`);
  assert.ok(WEATHER.includes(now.weather), `weather ${now.weather}`);
  assert.equal(typeof now.over, 'boolean');
  assert.deepEqual(Object.keys(now.who).sort(), [...IDS].sort());
  for (const [id, o] of Object.entries(now.who)) {
    assert.ok(PLACES.includes(o.place) || /^home_[a-z]+$/.test(o.place), `${id} place ${o.place}`);
    assert.ok(DOING.includes(o.doing), `${id} doing ${o.doing}`);
    assert.ok(MOODS.includes(o.mood), `${id} mood ${o.mood}`);
    if ('with' in o) assert.ok(IDS.includes(o.with), `${id} with ${o.with}`);
  }
  assert.ok(Array.isArray(now.possible) && now.possible.every(e => typeof e === 'string'));
  assert.ok(now.pick === null || now.possible.includes(now.pick), `pick ${now.pick}`);
  assert.ok(Array.isArray(now.news));
  for (const n of now.news) { assert.ok(IDS.includes(n.from) && IDS.includes(n.to)); assert.equal(typeof n.fact, 'string'); }
}

test('step() gives the agreed shape every hour of the nine days', () => {
  const v = createVillage({ seed: 7 });
  let now, hours = 0;
  do { now = v.step(); checkStep(now); hours++; } while (!now.over && hours < 500);
  assert.ok(now.over, 'the game ends');
  assert.equal(hours, 9 * 16 + 1);
});

test('the first step is day 1 at 6:00', () => {
  const now = createVillage({ seed: 1 }).step();
  assert.equal(now.day, 1); assert.equal(now.hour, 6);
});

test('decide, saw, happen and why take the agreed arguments', () => {
  const v = createVillage({ seed: 3 });
  v.decide('ep1', 'meeting'); v.saw('girdhari', 'fed_dog');
  let now;
  do now = v.step(); while (!now.over && !(now.possible.includes('crash') && now.who.mallika.place === 'lane'));
  assert.ok(now.possible.includes('crash'), 'the crash becomes possible');
  assert.equal(v.happen('crash'), true);
  const why = v.why('crash');
  assert.ok(why.length > 0 && why.every(f => typeof f === 'string'));
});

test('save() is plain JSON and a saved village carries on where it stopped', () => {
  const a = createVillage({ seed: 5 });
  for (let i = 0; i < 20; i++) a.step();
  const saved = a.save();
  assert.deepEqual(JSON.parse(JSON.stringify(saved)), saved);
  const b = createVillage({ saved: JSON.parse(JSON.stringify(saved)) });
  assert.deepEqual(b.step(), a.step());
});

test('the same seed gives the same game', () => {
  const a = createVillage({ seed: 11 }), b = createVillage({ seed: 11 });
  for (let i = 0; i < 60; i++) assert.deepEqual(a.step(), b.step());
});
