import test from 'node:test';
import assert from 'node:assert/strict';
import { effectAt, effectRoute, hyperbolicRoute, linearRoute, proportionalRoute, shareRemoved } from './taperShapes.js';

const close = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 0.05, `${message}: ${actual} vs ${expected}`);

test('linear route takes the same amount each step and reaches zero', () => {
  const route = linearRoute(10);
  assert.equal(route.length, 11);
  assert.equal(route[0], 100);
  assert.equal(route[10], 0);
  route.slice(1).forEach((dose, i) => close(route[i] - dose, 10, `step ${i + 1}`));
});

test('hyperbolic route changes the effect by the same amount each step', () => {
  const effects = effectRoute(hyperbolicRoute(10));
  close(effects[0], 80, 'start');
  assert.equal(effects[10], 0);
  effects.slice(1).forEach((effect, i) => close(effects[i] - effect, 8, `step ${i + 1}`));
});

test('proportional route keeps every step the same share of the current dose', () => {
  shareRemoved(proportionalRoute(10, 20)).forEach((share, i) => close(share, 10, `step ${i + 1}`));
});

test('the last linear step removes everything left and moves the effect most', () => {
  const route = linearRoute(10);
  const shares = shareRemoved(route);
  assert.equal(shares.at(-1), 100);
  close(effectAt(100) - effectAt(90), 1.7, 'first step effect');
  close(effectAt(10) - effectAt(0), 28.6, 'last step effect');
});
