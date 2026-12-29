import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { EVENTS } from '../events/index.js';
import { RULES, DECISIONS } from '../rules.js';
import { sentence } from '../../server/tell.js';

const FIRST = ['crash', 'rain_chairs', 'rain_no_seats', 'pump_dry', 'mallika_missing', 'powercut', 'gupta_bill', 'shivnath_stops', 'goats_office', 'dog_adopts'];
const PLACES = ['panchayat', 'stall', 'tent_house', 'shed', 'pump', 'pond', 'peepal', 'lane', 'fields', 'mandir', 'home_shivnath']; // the wedding is in front of Shivnath's house
const SHOW = ['cycle_down', 'glasses_broken', 'puddles', 'chairs_wet', 'pots_queue', 'shed_open', 'bulbs_off', 'door_shut', 'crowd_stall', 'files_chewed'];
const IDS = ['pintu', 'shivnath', 'girdhari', 'gupta', 'savitri', 'raju', 'mallika', 'dog', 'goats', 'hens'];

const BIG = ['wedding', 'mla_visit', 'verdict'];
const CALENDAR = ['camps', 'bill', 'defend', 'poles', 'pen', 'no', 'chairs_twice', 'pakora', 'ghost'];
const LATER = ['campaign', 'no_seat', 'register', 'two_thanks', 'no_credit', 'lenders', 'truth_out', 'committee', 'queue', 'coin_found', 'sore_loser', 'two_orders'];

test('the ten first events, the three big days, what the choices bring back and the ordinary days, one file each, all listed', () => {
  assert.deepEqual(Object.values(EVENTS).filter(e => !e.day && !e.days).map(e => e.id).sort(), [...FIRST].sort());
  assert.deepEqual(Object.values(EVENTS).filter(e => e.big).map(e => [e.id, e.day]), [['wedding', 3], ['mla_visit', 6], ['verdict', 9]]);
  assert.deepEqual(Object.values(EVENTS).filter(e => e.day && !e.big && !e.calendar).map(e => e.id), LATER);
  assert.deepEqual(Object.values(EVENTS).filter(e => e.calendar).map(e => e.id), CALENDAR);
  const files = readdirSync(new URL('../events/', import.meta.url)).filter(f => f.endsWith('.json')).map(f => f.replace('.json', ''));
  assert.deepEqual(files.sort(), [...FIRST, ...BIG, ...LATER, ...CALENDAR].sort());
});

test('every event has the agreed fields with known values', () => {
  for (const e of Object.values(EVENTS)) {
    for (const k of ['context', 'problem', 'needs', 'chance', 'sets', 'place', 'who', 'show', 'tell']) assert.ok(k in e, `${e.id}.${k}`);
    assert.ok(PLACES.includes(e.place), `${e.id} place`);
    assert.ok(e.who.every(id => IDS.includes(id)), `${e.id} who`);
    assert.ok(e.show.every(s => SHOW.includes(s)), `${e.id} show`);
    // Written lines are ours, so the name check (which guards 105B) does not apply; script, length and no questions do.
    for (const l of [e.tell, ...e.problem]) assert.ok(/^[\u0900-\u097F\s.,!'"\-–—…:;।॥0-9]+$/u.test(l) && l.length <= 160, `${e.id}: ${l}`);
  }
  const shown = new Set(Object.values(EVENTS).flatMap(e => e.show));
  assert.deepEqual([...shown].sort(), [...SHOW].sort(), 'every show value is used');
});

test('every fact the village can make true has a sentence for /api/tell', () => {
  const facts = new Set([
    ...Object.values(DECISIONS).flatMap(d => Object.values(d)),
    ...RULES.flatMap(r => Object.entries(r.set || {}).filter(([, v]) => v === true).map(([k]) => k)),
    ...Object.values(EVENTS).flatMap(e => [e.id, ...Object.entries(e.sets).filter(([, v]) => v === true).map(([k]) => k)]),
    'fed_dog', 'rain',
  ]);
  for (const f of facts) assert.ok(sentence(f), `no sentence for ${f}`);
});

test('words.json holds no line the checks would refuse', () => {
  const w = JSON.parse(readFileSync(new URL('../words.json', import.meta.url), 'utf8'));
  for (const s of [...Object.values(w.facts), ...Object.values(w.events), ...Object.values(w.choices)]) assert.ok(s.length <= 160 && /^[\u0900-\u097F\s.,!'"\-–—…:;।॥]+$/u.test(s), s);
});

test('every choice of every chapter has a sentence, and no two chapters share a choice name', () => {
  const w = JSON.parse(readFileSync(new URL('../words.json', import.meta.url), 'utf8')), all = Object.values(DECISIONS).flatMap(d => Object.keys(d));
  assert.equal(new Set(all).size, all.length); // /api/tell gets the bare choice name
  assert.deepEqual(Object.keys(w.choices).sort(), [...all].sort());
});
