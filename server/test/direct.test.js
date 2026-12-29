import { test } from 'node:test';
import assert from 'node:assert/strict';
import { badDirect, directRequest, pickDirected } from '../direct.js';

const ok = { possible: ['crash', 'powercut'], facts: ['chairs_outside', 'shivnath_insulted'], day: 2, hour: 8 };

test('direct takes only known event and fact ids and a real clock', () => {
  assert.equal(badDirect(ok), null);
  assert.equal(badDirect({ ...ok, facts: undefined }), null);
  assert.equal(badDirect({ ...ok, possible: [] }), 'bad_possible');
  assert.equal(badDirect({ ...ok, possible: ['fire'] }), 'bad_possible');
  assert.equal(badDirect({ ...ok, facts: ['Shivnath stole it'] }), 'bad_facts');
  assert.equal(badDirect({ ...ok, facts: ['crash'] }), null, 'an event can be a cause');
  assert.equal(badDirect({ ...ok, possible: ['coin_found', 'powercut'], facts: ['pond_searched'], day: 8 }), null, 'the later chapters too');
  assert.equal(badDirect({ ...ok, day: 9 }), null, 'the letter comes on day 9');
  assert.equal(badDirect({ ...ok, day: 10 }), 'bad_day');
  assert.equal(badDirect({ ...ok, hour: 22 }), 'bad_hour');
  assert.equal(badDirect({ ...ok, hour: '8' }), 'bad_hour');
});

test('the request lists only the allowed options', () => {
  const r = directRequest(ok, 'sarvam-105b-conversations');
  const user = r.messages[1].content;
  assert.ok(user.includes('crash:') && user.includes('powercut:'));
  assert.ok(!user.includes('goats_office'));
  assert.ok(r.max_tokens > 0);
});

test('only an id from possible is accepted', () => {
  assert.equal(pickDirected('crash', ok.possible), 'crash');
  assert.equal(pickDirected(' "powercut". ', ok.possible), 'powercut');
  assert.equal(pickDirected('goats_office', ok.possible), null);
  assert.equal(pickDirected('crash: राजू की साइकिल', ok.possible), 'crash', 'the id first, then the option text');
  assert.equal(pickDirected('I think crash', ok.possible), null);
  assert.equal(pickDirected('crashes', ok.possible), null);
  assert.equal(pickDirected(undefined, ok.possible), null);
});
