import test from 'node:test';
import assert from 'node:assert/strict';
import { compareWords, cyclePlan, rhythmSentence, spanWords } from './cyclePlan.js';
import { projectRoute } from './route.js';

const startISO = '2027-01-04';
const cycles = { shape: 'percent', percent: 2, intervalDays: 7, restEvery: 3, restLengthDays: 28, targetDose: 0.5 };

test('three 2% cuts then a four-week hold, repeated, reaches a low goal in cycles that match the engine', () => {
  const plan = cyclePlan(10, cycles, startISO);
  const engine = projectRoute(10, cycles, startISO, null, { decimals: 3, horizonDays: 365 * 25 });
  assert.equal(plan.arrivalISO, engine.arrivalISO);
  assert.equal(plan.cuts, engine.steps.length);
  assert.equal(plan.endDose, 0.5);
  assert.equal(plan.cycles[0].cuts, 3);
  assert.equal(plan.cycles[0].from, 10);
  assert.equal(plan.cycles[0].to, 9.412);
  assert.equal(plan.cycles[0].lastISO, '2027-01-25');
  assert.equal(plan.cycles[0].holdUntilISO, '2027-02-22');
  assert.equal(plan.cycles[1].firstISO, '2027-03-01');
  assert.equal(plan.cycles.at(-1).holdUntilISO, null);
  // A plan this slow runs past the usual four-year window, and the long view still finds the goal.
  assert.equal(projectRoute(10, cycles, startISO, null, { decimals: 3 }).horizonExceeded, true);
  assert.ok(plan.arrivalISO > '2031-01-04');
  assert.ok(plan.milestones.length >= 4);
});

test('more per cut, or shorter holds, arrive sooner', () => {
  const base = cyclePlan(10, cycles, startISO);
  const bigger = cyclePlan(10, { ...cycles, percent: 3 }, startISO);
  const shorter = cyclePlan(10, { ...cycles, restLengthDays: 14 }, startISO);
  assert.ok(bigger.arrivalISO < base.arrivalISO);
  assert.ok(shorter.arrivalISO < base.arrivalISO);
  assert.match(compareWords(base.arrivalISO, bigger.arrivalISO), /sooner$/);
  assert.equal(compareWords(base.arrivalISO, base.arrivalISO), 'about the same time');
});

test('no holds gives milestones and no cycles; a zero goal without a measurable step stays pending', () => {
  const plain = cyclePlan(10, { ...cycles, restEvery: 0, intervalDays: 28 }, startISO);
  assert.deepEqual(plain.cycles, []);
  assert.equal(plain.milestones[0].year, 1);
  const pending = cyclePlan(10, { ...cycles, targetDose: 0 }, startISO);
  assert.equal(pending.endpointPending, true);
  assert.equal(pending.arrivalISO, null);
  assert.equal(cyclePlan(10, { ...cycles, targetDose: 12 }, startISO), null);
});

test('time and rhythm read as plain words', () => {
  assert.equal(spanWords('2027-01-01', '2027-01-29'), '4 weeks');
  assert.equal(spanWords('2027-01-01', '2027-06-01'), '5 months');
  assert.equal(spanWords('2027-01-01', '2029-04-01'), '2 years 3 months');
  assert.equal(rhythmSentence(cycles), 'Take 2% of the current dose off every week. After 3 cuts, hold for 4 weeks, then start the next cycle.');
  assert.equal(rhythmSentence({ ...cycles, restEvery: 0, intervalDays: 28 }), 'Take 2% of the current dose off every 4 weeks, with no planned holds.');
});

test('cuts too small to show at 0.001 mg still count toward cycles and holds', () => {
  const tiny = { shape: 'percent', percent: 2, intervalDays: 7, restEvery: 3, restLengthDays: 28, targetDose: 0.005 };
  const plan = cyclePlan(0.02, tiny, startISO);
  const engine = projectRoute(0.02, tiny, startISO, null, { decimals: 3, horizonDays: 365 * 25 });
  assert.equal(plan.cuts, engine.reductions);
  assert.equal(plan.cycles.length, Math.ceil(engine.reductions / 3));
  assert.ok(plan.cycles.slice(0, -1).every(cycle => cycle.cuts === 3));
});

test('a tracked route keeps its next cut date in the what-if', () => {
  const linear = { shape: 'linear', amount: 0.5, intervalDays: 14, targetDose: 8 };
  // Opened on January 11, a week into a two-week interval: the next cut is still January 18.
  const plan = cyclePlan(10, linear, '2027-01-11', { firstCutISO: '2027-01-18' });
  assert.equal(plan.arrivalISO, '2027-03-01');
  assert.equal(cyclePlan(10, linear, '2027-01-11').arrivalISO, '2027-03-08');
});

test('yearly milestones count smaller steps taken partway through a cut', () => {
  const micro = { shape: 'percent', percent: 10, intervalDays: 56, distribution: 'micro', sliceEveryDays: 7, targetDose: 1 };
  const plan = cyclePlan(10, micro, startISO);
  const steps = projectRoute(10, micro, startISO, null, { decimals: 3 }).steps;
  const yearOne = plan.milestones[0];
  assert.equal(yearOne.dose, steps.findLast(step => step.date <= yearOne.date).dose);
});
