// Runs the real server and sends only requests that are refused before any Sarvam call.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { request } from 'node:http';
import { readFileSync } from 'node:fs';

const PORT = 20000 + Math.floor(Math.random() * 20000), base = `http://localhost:${PORT}`;
const own = { origin: base };
let server;

before(async () => {
  server = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: String(PORT), SARVAM_API_KEY: 'test-not-real', TRUST_PROXY: '', PUBLIC_ORIGIN: '' }, stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((ok, fail) => { server.stdout.on('data', d => String(d).includes('[server]') && ok()); server.on('exit', fail); });
});
after(() => server.kill());

// fetch would tidy up paths like //, so raw http is used for those.
const raw = path => new Promise((ok, fail) => request({ host: 'localhost', port: PORT, path }, r => { r.resume(); ok(r.statusCode); }).on('error', fail).end());
const post = (path, body, headers = {}) => fetch(base + path, { method: 'POST', headers: { ...own, ...headers }, body });

test('odd paths never stop the server', async () => {
  for (const p of ['//', '///api/health', '//evil.example/x', '/%E0%A4%A']) assert.ok([200, 400, 404].includes(await raw(p)), p); // 404: before npm run build there is no page to give
  assert.equal((await fetch(base + '/api/health')).status, 200);
});

test('paths cannot leave dist/', async () => {
  assert.equal(await raw('/..%2fpackage.json'), 403);
  assert.equal(await raw('/..%5cpackage.json'), 403);
});

test('an unchanged file is not sent twice', async t => {
  const first = await fetch(base + '/episodes/ep1.json');
  if (first.status === 404) return t.skip('needs npm run build');
  const etag = first.headers.get('etag'), again = await fetch(base + '/episodes/ep1.json', { headers: { 'if-none-match': etag } });
  assert.ok(etag); assert.equal(again.status, 304); assert.equal((await again.arrayBuffer()).byteLength, 0);
  assert.equal((await fetch(base + '/episodes/ep1.json', { headers: { 'if-none-match': '"old"' } })).status, 200);
});

test('unknown api paths are 404', async () => assert.equal((await fetch(base + '/api/nope')).status, 404));

test('POSTs from another site are refused', async () => {
  const r = await fetch(base + '/api/answer?episode=ep1', { method: 'POST', headers: { origin: 'https://evil.example', 'content-type': 'audio/webm' }, body: 'x' });
  assert.equal(r.status, 403);
  assert.equal((await fetch(base + '/api/speak', { method: 'POST', body: '{}' })).status, 403, 'no origin');
});

test('answer checks type, episode and size before calling Sarvam', async () => {
  assert.equal((await post('/api/answer?episode=ep1', 'x', { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await post('/api/answer?episode=../x', 'x', { 'content-type': 'audio/webm' })).status, 400);
  assert.equal((await post('/api/answer?episode=ep999', 'x', { 'content-type': 'audio/webm' })).status, 404);
  assert.equal((await post('/api/answer?episode=ep1', Buffer.alloc(2_000_001), { 'content-type': 'audio/webm' })).status, 413);
  const empty = await post('/api/answer?episode=ep1', '', { 'content-type': 'audio/webm' });
  assert.deepEqual(await empty.json(), { text: '', choice: null, maybe: null });
  assert.equal((await post('/api/answer?episode=ep1&confirm=admin', 'x', { 'content-type': 'audio/webm' })).status, 400, 'confirm must be a choice of the episode');
  assert.equal((await post('/api/answer?episode=ep1&confirm=meeting', '', { 'content-type': 'audio/webm' })).status, 200);
});

test('tell refuses anything but known ids before calling Sarvam', async () => {
  assert.equal((await fetch(base + '/api/tell')).status, 405);
  assert.equal((await post('/api/tell', '{')).status, 400);
  const bad = await post('/api/tell', JSON.stringify({ who: 'girdhari', kind: 'why', facts: ['he stole it'] }));
  assert.equal(bad.status, 400); assert.deepEqual(await bad.json(), { error: 'bad_facts' });
  assert.equal((await post('/api/tell', 'x'.repeat(4001))).status, 413);
});

test('direct accepts only allowed ids, and one option needs no 105B', async () => {
  assert.equal((await fetch(base + '/api/direct')).status, 405);
  assert.equal((await post('/api/direct', JSON.stringify({ possible: ['fire'], day: 1, hour: 8 }))).status, 400);
  const one = await post('/api/direct', JSON.stringify({ possible: ['crash'], day: 2, hour: 8 }));
  assert.deepEqual(await one.json(), { event: 'crash' });
});

test('speak voices only game lines in the game voices', async () => {
  const line = JSON.parse(readFileSync('public/episodes/ep1.json', 'utf8')).ask;
  assert.equal((await post('/api/speak', JSON.stringify({ text: line, speaker: 'sunny', pace: 1.3 }))).status, 400, 'new pace');
  assert.equal((await post('/api/speak', JSON.stringify({ text: line, speaker: 'rahul', pace: 1.1 }))).status, 400, 'new voice');
  assert.equal((await post('/api/speak', JSON.stringify({ text: 42, speaker: 'sunny', pace: 1.1 }))).status, 400);
  assert.equal((await post('/api/speak', JSON.stringify({ text: 'my own text', speaker: 'sunny', pace: 1.1 }))).status, 403);
  assert.equal((await post('/api/speak', 'not json')).status, 400);
});
