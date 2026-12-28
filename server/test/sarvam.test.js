// Sarvam is stubbed here: no network, no credits.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { transcribe, decide, health } from '../sarvam.js';

let replies = [], calls = 0;
globalThis.fetch = async () => { calls++; const r = replies.shift(); if (r instanceof Error) throw r; return r; };
const reply = (status, body) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
const soon = () => Date.now() + 5000;
beforeEach(() => { replies = []; calls = 0; process.env.SARVAM_API_KEY = 'test-not-real'; });

test('health is all false without a key', () => {
  delete process.env.SARVAM_API_KEY;
  assert.deepEqual(health(), { hear: false, match: false, speak: false, tell: false });
});

test('a broken recording (400) does not mark hearing down for everyone', async () => {
  replies = [reply(400, { error: 'bad audio' })];
  await assert.rejects(transcribe(Buffer.from('x'), 'audio/webm', 'hi-IN', soon()), { code: 'upstream_failed' });
  assert.equal(health().hear, true);
});

test('a bad key (403) marks hearing down, and a success brings it back', async () => {
  replies = [reply(403, {})];
  await assert.rejects(transcribe(Buffer.from('x'), 'audio/webm', 'hi-IN', soon()));
  assert.equal(health().hear, false);
  replies = [reply(200, { transcript: ' रहने दो ' })];
  assert.equal(await transcribe(Buffer.from('x'), 'audio/webm', 'hi-IN', soon()), 'रहने दो');
  assert.equal(health().hear, true);
});

test('overloaded: one retry after 1 s, then the answer', async () => {
  replies = [reply(503, {}), reply(200, { transcript: 'ok' })];
  const t = Date.now();
  assert.equal(await transcribe(Buffer.from('x'), 'audio/webm', 'hi-IN', soon()), 'ok');
  assert.equal(calls, 2);
  assert.ok(Date.now() - t >= 1000);
});

test('no retry when the time limit would not allow it', async () => {
  replies = [reply(503, {}), reply(200, { transcript: 'ok' })];
  await assert.rejects(transcribe(Buffer.from('x'), 'audio/webm', 'hi-IN', Date.now() + 1200), { code: 'upstream_failed' });
  assert.equal(calls, 1);
});

test('only one retry, even if Sarvam stays overloaded', async () => {
  replies = [reply(503, {}), reply(503, {}), reply(200, { transcript: 'late' })];
  await assert.rejects(transcribe(Buffer.from('x'), 'audio/webm', 'hi-IN', soon()), { code: 'upstream_failed' });
  assert.equal(calls, 2);
});

test('network down and bad replies become clean errors', async () => {
  replies = [new TypeError('fetch failed')];
  await assert.rejects(decide({}, soon()), { code: 'unreachable', status: 502 });
  replies = [reply(200, 'not json')];
  await assert.rejects(decide({}, soon()), { code: 'bad_response' });
  replies = [reply(200, { answers: {} })];
  await assert.rejects(decide({}, soon()), { code: 'bad_response' });
  replies = [reply(200, { answers: { decision: { probabilities: { keep: 0.9 } } } })];
  assert.deepEqual(await decide({}, soon()), { keep: 0.9 });
});
