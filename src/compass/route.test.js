import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectRoute } from './route.js';

const start = '2026-11-30';
const linear = { shape: 'linear', amount: 0.5, intervalDays: 14, targetDose: 8 };
const calculator = { decimals: 3 };

test('uses the selected start date and reaches the exact target', () => {
  const route = projectRoute(10, { ...linear, targetDose: 8.005 }, start, null, calculator);
  assert.deepEqual(route.steps, [
    { date: '2026-12-14', dose: 9.5 },
    { date: '2026-12-28', dose: 9 },
    { date: '2027-01-11', dose: 8.5 },
    { date: '2027-01-25', dose: 8.005 },
  ]);
  assert.equal(route.arrivalISO, '2027-01-25');
});

test('supports a zero target and the recorded route floor', () => {
  const strategy = { ...linear, targetDose: 0 };
  assert.equal(projectRoute(1, strategy, start, null, calculator).steps.at(-1).dose, 0);
  assert.equal(projectRoute(1, strategy, start, 0.15).steps.at(-1).dose, 0.15);
});

test('preserves the whole reduction across small slices and omits unchanged doses', () => {
  const route = projectRoute(0.006, {
    ...linear, amount: 0.002, intervalDays: 21, distribution: 'micro', targetDose: 0.002,
  }, start, null, calculator);
  assert.deepEqual(route.steps, [
    { date: '2026-12-14', dose: 0.005 },
    { date: '2026-12-21', dose: 0.004 },
    { date: '2027-01-04', dose: 0.003 },
    { date: '2027-01-11', dose: 0.002 },
  ]);
  assert.equal(route.reductions, 2);
});

test('adds the requested hold after a full reduction', () => {
  const route = projectRoute(10, { ...linear, restEvery: 2, restLengthDays: 7 }, start, null, calculator);
  assert.equal(route.steps[1].date, '2026-12-28');
  assert.deepEqual(route.steps[2], { date: '2027-01-18', dose: 8.5 });
});

test('distinguishes insufficient precision from the four-year limit', () => {
  const small = projectRoute(0.01, {
    shape: 'percent', percent: 0.1, intervalDays: 14, targetDose: 0,
  }, start, null, calculator);
  assert.deepEqual(small.steps, []);
  assert.equal(small.arrivalISO, null);
  assert.equal(small.limitedByPrecision, true);
  assert.equal(small.horizonExceeded, false);

  const long = projectRoute(10, { ...linear, intervalDays: 1461 }, start, null, calculator);
  assert.deepEqual(long.steps, []);
  assert.equal(long.horizonExceeded, true);
  assert.equal(long.limitedByPrecision, false);
});
