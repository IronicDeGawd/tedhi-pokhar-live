import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { fromGame, playerOf, limiter } from '../guard.js';

const req = (headers, ip = '1.2.3.4') => ({ headers: { host: 'localhost:8787', ...headers }, socket: { remoteAddress: ip } });
afterEach(() => { delete process.env.TRUST_PROXY; delete process.env.PUBLIC_ORIGIN; });

test('only the game page itself may call', () => {
  assert.equal(fromGame(req({ origin: 'http://localhost:8787' })), true);
  assert.equal(fromGame(req({ referer: 'http://localhost:8787/index.html' })), true);
  assert.equal(fromGame(req({ origin: 'https://evil.example' })), false);
  assert.equal(fromGame(req({ origin: 'http://localhost:8787.evil.example' })), false);
  assert.equal(fromGame(req({})), false, 'no origin, no referer');
  assert.equal(fromGame(req({ referer: 'not a url' })), false);
});

test('behind a proxy the https address counts only when trusted', () => {
  const r = req({ origin: 'https://game.example', host: 'game.example', 'x-forwarded-proto': 'https' });
  assert.equal(fromGame(r), false);
  process.env.TRUST_PROXY = '1';
  assert.equal(fromGame(r), true);
  process.env.PUBLIC_ORIGIN = 'https://other.example';
  assert.equal(fromGame(r), false);
});

test('the player is the address the proxy added, only when trusted', () => {
  const r = req({ 'x-forwarded-for': '6.6.6.6, 9.9.9.9' }); // 6.6.6.6 was sent by the player, 9.9.9.9 added by the proxy
  assert.equal(playerOf(r), '1.2.3.4');
  process.env.TRUST_PROXY = '1';
  assert.equal(playerOf(r), '9.9.9.9');
});

test('20 answers per player per 10 minutes', () => {
  let t = 0; const allow = limiter(20, 600_000, () => t);
  for (let i = 0; i < 20; i++) assert.equal(allow('a'), true);
  assert.equal(allow('a'), false);
  assert.equal(allow('b'), true, 'other players are not affected');
  t = 600_001;
  assert.equal(allow('a'), true, 'the window moves on');
});
