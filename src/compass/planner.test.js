import test from 'node:test';
import assert from 'node:assert/strict';
import { draftProjection, draftTerrain, validDraftEndpoint } from './planner.js';
import { MEASURABLE_FLOOR_REQUIRED, projectRoute } from './route.js';

const startDate = '2026-12-03';
const strategy = { shape: 'percent', percent: 5, intervalDays: 28, targetDose: 0 };

test('the default zero draft shows the first proportional step without forecasting zero', () => {
  const early = draftProjection(4, strategy, startDate);
  assert.equal(early.endpointPending, true);
  assert.deepEqual(early.steps[0], { date: '2026-12-31', dose: 3.8 });
  assert.ok(early.steps.every(step => step.dose > 0 && !step.finalReview));
  assert.equal(early.arrivalISO, null);
  assert.equal(projectRoute(4, strategy, startDate).issue, MEASURABLE_FLOOR_REQUIRED);
  assert.match(draftProjection(4, { ...strategy, percent: 100 }, startDate).issue, /single step to zero/);
});

test('a temporary preview Rest Point moves the first step exactly two weeks without changing the saved strategy', () => {
  const resting = draftProjection(4, strategy, startDate, true);
  assert.deepEqual(resting.steps[0], { date: '2027-01-14', dose: 3.8 });
  assert.deepEqual(draftProjection(4, strategy, startDate).steps[0], { date: '2026-12-31', dose: 3.8 });
  const points = draftTerrain(4, startDate, resting.steps);
  assert.equal(points.length, 53);
  assert.deepEqual(points[2], [14, 1]);
  assert.deepEqual(points[4], [28, 1]);
  assert.deepEqual(points[6], [42, 3.8 / 4]);
  assert.ok(points.flat().every(Number.isFinite));
});

test('draft endpoints distinguish the default zero from an empty or invalid lower dose', () => {
  for (const valid of [null, '0.001', '0.125', '3.8']) assert.equal(validDraftEndpoint(valid), true);
  for (const invalid of ['', '0', '-1', '0.0001', '0.1255', 'Infinity']) assert.equal(validDraftEndpoint(invalid), false);
  const lower = draftProjection(4, { ...strategy, targetDose: 3.8 }, startDate);
  assert.equal(lower.arrivalISO, '2026-12-31');
});
