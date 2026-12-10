import test from 'node:test';
import assert from 'node:assert/strict';
import { LONG_ACTING, SHORT_ACTING, compassProjection, crossoverSwitch, swing, wavePattern } from './libraryFigures.js';

test('the long-acting level swings less than the short-acting one around the same average', () => {
  const average = points => points.reduce((sum, [, level]) => sum + level, 0) / points.length;
  assert.ok(Math.abs(average(SHORT_ACTING) - 50) < 0.01);
  assert.ok(Math.abs(average(LONG_ACTING) - 50) < 0.01);
  const short = swing(SHORT_ACTING);
  const long = swing(LONG_ACTING);
  assert.ok(short.high - short.low > 2 * (long.high - long.low));
});

test('a crossover keeps the total level while the medicines swap', () => {
  const { original, incoming, together } = crossoverSwitch();
  assert.equal(original[0][1], 100);
  assert.equal(original.at(-1)[1], 0);
  assert.equal(incoming.at(-1)[1], 100);
  together.forEach(([, total]) => assert.equal(total, 100));
});

test('the wave pattern rises after each cut and eases during the hold', () => {
  const { dose, symptoms } = wavePattern();
  assert.equal(dose.length, 5);
  assert.ok(symptoms[40][1] > symptoms[27][1]);
  assert.ok(symptoms[110][1] < symptoms[0][1]);
  symptoms.forEach(([, value]) => assert.ok(value >= 0 && value <= 100));
});

test('the projection splits at today and includes rest points', () => {
  const { walked, ahead, rests, todayWeek } = compassProjection();
  assert.equal(walked.at(-1)[0], todayWeek);
  assert.deepEqual(ahead[0], walked.at(-1));
  assert.deepEqual(rests[0], [8, 14]);
  for (let i = 1; i < ahead.length; i += 1) assert.ok(ahead[i][1] <= ahead[i - 1][1]);
});
