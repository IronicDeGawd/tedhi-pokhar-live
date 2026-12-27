// node tools/speedtest.mjs  -> checks how src/speed.js picks a picture level, on pretend machines. No browser needed.
import assert from 'node:assert/strict'; import { createSpeed } from '../src/speed.js';
const machine = (cost, level = 2) => { // cost: milliseconds per frame at each level
  const m = { cost, level, top: 4, clock: 0, moves: [], setLevel(i) { m.level = i; m.moves.push(i); }, renderer: { getContext: () => ({ readPixels() {} }) } };
  m.speed = createSpeed(m); m.pick = () => m.speed.pick(() => { m.clock += m.cost[m.level]; }, () => m.clock); m.run = s => { const end = m.clock + s * 1000; while (m.clock < end) { m.clock += Math.max(1000 / 60, m.cost[m.level]); m.speed.frame(m.clock); } }; return m;
};
const test = (what, f) => { f(); console.log('  ok  ', what); };

test('a fast machine opens at the sharpest level', () => { const m = machine([1, 2, 3, 4, 5]); m.pick(); assert.equal(m.level, 4); });
test('a MacBook Air M2 opens at 1.25x and stays there', () => { const m = machine([8.8, 11.7, 15.6, 20.6, 30.4]); m.pick(); m.moves = []; m.run(120); assert.equal(m.level, 2); assert.deepEqual(m.moves, []); });
test('a slow machine opens at the lightest level', () => { const m = machine([30, 40, 60, 80, 120]); m.pick(); assert.equal(m.level, 0); });
test('it steps down when the game gets heavier, and back up when it is light again', () => { const m = machine([5, 9, 15, 20, 30]); m.pick(); m.cost = [9, 16, 26, 30, 40]; m.run(10); assert.equal(m.level, 1); m.cost = [5, 9, 15, 20, 30]; m.run(60); assert.equal(m.level, 2); });
test('it does not keep swinging between two levels', () => { const m = machine([5, 9, 15, 20, 30]); m.pick(); m.cost = [9, 16, 26, 30, 40]; m.moves = []; m.run(300); assert.ok(m.moves.length <= 9, `${m.moves.length} changes`); });
test('a browser capped at 30 keeps its sharp picture', () => { const m = machine([5, 9, 15, 20, 30]); m.pick(); m.cost = [33, 33, 33, 33, 33]; m.run(20); assert.equal(m.level, 2); });
test('a hidden tab changes nothing', () => { const m = machine([5, 9, 15, 20, 30]); m.pick(); m.moves = []; for (let i = 0; i < 500; i++) m.speed.frame(m.clock += 1000); assert.deepEqual(m.moves, []); });
test('a level chosen by hand is left alone', () => { const m = machine([5, 9, 15, 20, 30]); m.speed.set(4); m.run(20); assert.equal(m.level, 4); });
