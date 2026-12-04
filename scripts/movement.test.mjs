import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advance, createMovement, impulse, defaults } from '../lib/movement/engine.mjs';
const run = (hz, seconds = 6) => {
  const s = createMovement();
  impulse(s, 180);
  for (let i = 0; i < hz * seconds; i++) advance(s, 1 / hz);
  return s;
};
test('momentum settles exactly with no gallery drift', () => {
  const s = run(60, 12);
  assert.equal(s.velocity, 0);
  const p = s.position;
  advance(s, 0.016);
  assert.equal(s.position, p);
  assert.equal(s.state, 'idle');
});
test('movement remains similar at different refresh rates', () => {
  const a = run(60),
    b = run(120);
  assert.ok(Math.abs(a.position - b.position) / a.position < 0.035);
});
test('reverse input changes direction smoothly, through zero', () => {
  const s = createMovement();
  s.velocity = 600;
  s.target = 600;
  impulse(s, -200);
  advance(s, 1 / 60);
  assert.ok(s.velocity > 0);
  for (let i = 0; i < 40; i++) advance(s, 1 / 60);
  assert.equal(s.direction, -1);
});
test('all locomotion velocity bands are reachable', () => {
  for (const [v, state] of [
    [0, 'idle'],
    [200, 'walk'],
    [700, 'jog'],
    [1600, 'run'],
  ]) {
    const s = createMovement();
    s.velocity = v;
    s.target = v;
    s.held = v / defaults.maxSpeed / 0.55;
    advance(s, 1 / 60);
    assert.equal(s.state, state);
  }
});
test('reduced motion holds skeletal state at idle while gallery stays navigable', () => {
  const s = createMovement();
  impulse(s, 200);
  advance(s, 1 / 60, defaults, true);
  assert.equal(s.state, 'idle');
  assert.ok(s.position > 0);
});
