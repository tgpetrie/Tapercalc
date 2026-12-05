import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paceCaution, projectRoute, startingPercentToMg } from './route.js';
import { activeHold, addClinicQuestion, addDays, addRestPoint, commitStrategy, currentDose, delayedWaveRestPoint, freshState, paceSentence, projectFuture, saveDoseEntry,
  scheduleCsv, scheduleRows, resumeRoute, todayISO } from './model.js';
import { FORMULATION_REVIEW, formulationIssue, measureDose } from './measurement.js';
import { ASAM_EQUIVALENTS, convertEquivalent, dailyTier } from './equivalents.js';
import { CLINIC_QUESTIONS } from './clinicQuestions.js';

const start = '2026-11-30';
const linear = { shape: 'linear', amount: 0.5, intervalDays: 14, targetDose: 8 };
const calculator = { decimals: 3 };

test('a checklist click appends the selected question once without disturbing other notes', () => {
  const record = { ...freshState({ medication: 'Example', dose: 10 }), clinicNotes: [{ id: 'existing', content: 'Existing note' }] };
  const [question] = CLINIC_QUESTIONS;
  const updated = addClinicQuestion(record, question.id, 'question-note', start);
  assert.deepEqual(updated.clinicNotes, [...record.clinicNotes, {
    id: 'question-note', createdAt: start, source: 'manual', questionId: question.id, content: question.content,
  }]);
  assert.equal(addClinicQuestion(updated, question.id, 'duplicate', start), updated);
  assert.equal(addClinicQuestion(updated, 'unknown', 'unknown', start), updated);
});

test('delayed-wave reassurance uses the last recorded cut and includes days four through ten', () => {
  const record = freshState({ medication: 'Example', dose: 10, startDate: start, routePlanned: true, strategy: linear });
  const cutDate = addDays(start, 3);
  record.events.push({ kind: 'adjust', date: cutDate, dose: 9 });
  for (const days of [3, 4, 7, 10, 11]) {
    const restDate = addDays(cutDate, days);
    const rested = addRestPoint(record, { lengthDays: null }, restDate);
    assert.equal(rested.events.at(-1).daysSinceLastReduction, days);
    assert.equal(Boolean(delayedWaveRestPoint(rested, restDate)), days >= 4 && days <= 10);
  }
  const projectedOnly = freshState({ medication: 'Example', dose: 10, startDate: start, routePlanned: true, strategy: linear });
  const restDate = addDays(start, 20);
  const rested = addRestPoint(projectedOnly, { lengthDays: 7 }, restDate);
  assert.equal(delayedWaveRestPoint(rested, restDate), null);
});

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

test('distinguishes a missing proportional stopping rule from the four-year limit', () => {
  const small = projectRoute(0.01, {
    shape: 'percent', percent: 0.1, intervalDays: 14, targetDose: 0,
  }, start, null, calculator);
  assert.deepEqual(small.steps, []);
  assert.equal(small.arrivalISO, null);
  assert.match(small.issue, /nonzero target or a pharmacist-verified minimum/);
  assert.equal(small.horizonExceeded, false);

  const long = projectRoute(10, { ...linear, intervalDays: 1461 }, start, null, calculator);
  assert.deepEqual(long.steps, []);
  assert.equal(long.horizonExceeded, true);
  assert.equal(long.limitedByPrecision, false);
});

test('fixed mg and percent of starting dose produce the same linear schedule', () => {
  const fixed = projectRoute(10, linear, start, null, calculator);
  const percentage = projectRoute(10, { ...linear, amount: startingPercentToMg(10, 5) }, start, null, calculator);
  assert.deepEqual(fixed.steps, percentage.steps);
});

test('proportional reductions compound, reach a nonzero target, and flag a floor-based final step', () => {
  const strategy = { shape: 'percent', percent: 2, intervalDays: 14, targetDose: 24 };
  const projection = projectRoute(28, strategy, start, null, calculator);
  assert.equal(projection.steps[3].dose.toFixed(2), '25.83');
  assert.equal(((1 - 0.98 ** 4) * 100).toFixed(2), '7.76');
  assert.equal(projection.steps.at(-1).dose, 24);

  const zero = projectRoute(10, { ...strategy, percent: 10, targetDose: 0, minStepFloor: 0.05 }, start, null, calculator);
  assert.equal(zero.steps.at(-1).dose, 0);
  assert.equal(zero.steps.at(-1).finalReview, true);
  assert.ok(zero.steps.at(-2).dose > 0);
  assert.ok(zero.arrivalISO);
});

test('blocks instant zero and checks the rolling fourteen-day cumulative reduction', () => {
  const zero = projectRoute(10, { ...linear, amount: 10, targetDose: 0 }, start);
  assert.match(zero.issue, /single step to zero/);
  assert.equal(zero.steps.length, 0);
  assert.equal(paceCaution(10, [{ date: '2026-12-01', dose: 9 }, { date: '2026-12-07', dose: 8 },
    { date: '2026-12-14', dose: 7.4 }]), true);
  assert.equal(paceCaution(10, [{ date: '2026-12-01', dose: 9 }, { date: '2026-12-15', dose: 8 }]), false);
});

test('rounds liquid volumes to 0.01 mL or 0.05 mL and flags tablet measurement jumps', () => {
  const liquid = { formulation: { type: 'liquid', concentration: 2, syringeSize: 1, graduation: 0.01 } };
  assert.equal(measureDose(0.53, 0.6, liquid, 0.6).ml, 0.27);
  liquid.formulation.graduation = 0.05;
  const rounded = measureDose(0.53, 0.6, liquid, 0.6);
  assert.equal(rounded.ml, 0.25);
  assert.equal(rounded.rounded, 0.5);
  const tablet = { formulation: { type: 'tablet', strength: 2, scoring: 0.5 } };
  assert.equal(measureDose(1.49, 1.51, tablet, 1.51).review, true);
  assert.match(formulationIssue({ ...tablet, distribution: 'micro', sliceEveryDays: 1 }, 2), /verified liquid/);
});

test('targeting one dose slot leaves the others intact and checks its available dose', () => {
  const strategy = { slots: { Morning: 2, Bedtime: 2 }, targetSlot: 'Morning', targetDose: 2 };
  assert.equal(formulationIssue(strategy, 4), '');
  assert.match(formulationIssue({ ...strategy, targetDose: 1 }, 4), /without changing the other slots/);
  assert.deepEqual(measureDose(3, 4, strategy, 4).slots, { Morning: 1, Midday: 0, Evening: 0, Bedtime: 2 });
});

test('hybrid formulations round the liquid remainder, preserve tablet portions and check syringe capacity per slot', () => {
  const formulation = { type: 'hybrid', strength: 0.5, scoring: 0.5, concentration: 0.1, syringeSize: 1, graduation: 0.05 };
  const strategy = { formulation, targetDose: 0.25 };
  assert.match(formulationIssue({ ...strategy, formulation: { ...formulation, scoring: null } }, 0.5), /Complete the formulation/);
  const draft = measureDose(0.328, 0.5, strategy, 0.5);
  assert.equal(draft.tabletMg, 0.25);
  assert.equal(draft.ml, 0.8);
  assert.equal(draft.rounded, 0.33);
  assert.equal(draft.review, false);
  const atTablet = measureDose(0.498, 0.6, strategy, 0.6);
  assert.equal(atTablet.tabletMg, 0.5);
  assert.equal(atTablet.ml, 0);
  const split = measureDose(0.62, 0.85, {
    ...strategy, slots: { Morning: 0.5, Bedtime: 0.35 }, targetSlot: 'Morning',
  }, 0.85);
  assert.equal(split.slotsTabletMg.Morning, 0.25);
  assert.equal(split.slotsMl.Morning, 0.2);
  assert.equal(split.slotsMl.Bedtime, 1);
  assert.equal(split.overCapacity, false);
  assert.equal(measureDose(0.42, 0.5, strategy, 0.5).overCapacity, true);
});

test('open-ended rest hides downstream calendars and exports symptom and relative step labels', () => {
  const record = freshState({ medication: 'Example', dose: 10, startDate: todayISO(), routePlanned: true,
    strategy: { ...linear, formulation: { type: 'tablet', strength: 2, scoring: 1 } } });
  const state = addRestPoint(record, { lengthDays: null, symptomTags: ['suicidal'], note: 'Test note' });
  const projection = projectFuture(state);
  assert.equal(projection.arrivalISO, null);
  assert.equal(projection.earliestISO, null);
  assert.equal(projection.plannedDose, 10);
  assert.equal(projection.steps.length, 0);
  assert.ok(projection.relativeSteps.every(step => !('date' in step)));
  assert.equal(projection.relativeSteps[0].relative, 'Step +1 after stabilization');
  assert.match(scheduleCsv(state), /UNREVIEWED_DRAFT/);
  assert.match(scheduleCsv(state), /Suicidal thoughts \/ chemical SI/);
  assert.match(scheduleCsv(state), /Step \+1 after stabilization/);
  assert.match(scheduleCsv(state), new RegExp(FORMULATION_REVIEW));
  assert.ok(projectFuture(resumeRoute(state)).steps[0].date);
});

test('ASAM explorer retains Ashton ranges and recomputes both diazepam tiers', () => {
  const drug = name => ASAM_EQUIVALENTS.find(entry => entry.id === name);
  const diazepam = drug('diazepam');
  assert.equal(ASAM_EQUIVALENTS.length, 12);
  assert.deepEqual(convertEquivalent(diazepam, drug('estazolam'), 10), { va: 1, ashtonMin: 1, ashtonMax: 2 });
  assert.deepEqual(convertEquivalent(diazepam, drug('flurazepam'), 10), { va: 15, ashtonMin: 15, ashtonMax: 30 });
  const tier = dose => Object.values(convertEquivalent(drug('alprazolam'), diazepam, dose)).map(dailyTier);
  assert.deepEqual(tier(0.5), ['Lower', 'Lower', 'Lower']);
  assert.deepEqual(tier(0.75), ['Lower', 'Moderate', 'Moderate']);
  assert.deepEqual(tier(1.6), ['Higher', 'Higher', 'Higher']);
});

test('a tracked calculator draft keeps its anchor through rollover and reload', () => {
  const record = freshState({ medication: 'Example', dose: 10, startDate: start });
  const strategy = { ...linear, targetDose: 8.005, anchor: { date: start, dose: 10 } };
  const saved = JSON.parse(JSON.stringify(commitStrategy(record, strategy, start)));
  const monday = projectFuture(saved, start);
  const tuesday = projectFuture(saved, '2026-12-01');
  assert.deepEqual(monday.steps, tuesday.steps);
  assert.equal(tuesday.steps.at(-1).dose, 8.005);
  assert.equal(projectFuture(saved, '2026-12-15').steps[0].date, '2026-12-28');
});

test('overlapping holds shift future dates by the union of both holds', () => {
  const tracked = freshState({ medication: 'Example', dose: 1, startDate: start,
    routePlanned: true, strategy: { ...linear, targetDose: 0 } });
  tracked.events.push(
    { kind: 'hold', date: '2026-12-01', lengthDays: 7, dose: 1 },
    { kind: 'hold', date: '2026-12-04', lengthDays: 10, dose: 1 },
  );
  assert.equal(activeHold(tracked, '2026-12-05').endsOn, '2026-12-14');
  const future = projectFuture(tracked, '2026-12-05');
  assert.deepEqual(future.steps[0], { date: '2026-12-27', dose: 0.5, routeIndex: 0 });
  assert.equal(future.steps.at(-1).dose, 0);
});

test('daily microsteps reach the exact target and a log keeps planned and actual doses separate', () => {
  const record = freshState({ medication: 'Example', dose: 0.01, startDate: start });
  const tracked = commitStrategy(record, {
    shape: 'linear', targetDose: 0.006, amount: 0.004, intervalDays: 4,
    distribution: 'micro', sliceEveryDays: 1,
  }, start);
  assert.deepEqual(projectFuture(tracked, start).steps.map(step => step.dose), [0.009, 0.008, 0.007, 0.006]);
  assert.match(paceSentence(tracked, tracked.strategy), /small daily steps/);
  const entry = { id: 'second-med', date: start, medication: 'Example B', time: '18:00', planned: 0.003, actual: 0 };
  const logged = saveDoseEntry(tracked, entry);
  assert.equal(currentDose(logged, start), 0.01);
  assert.deepEqual(scheduleRows(logged).find(row => row.id === entry.id), entry);
});

test('formulation rounding never measures out less than a nonzero target', async () => {
  const { measureDose } = await import('./measurement.js');
  const strategy = { targetDose: 0.3, formulation: { type: 'tablet', strength: 0.5, scoring: 0.5 } };
  const last = measureDose(0.3, 0.6, strategy, 3);
  assert.equal(last.rounded, 0.5);
  assert.equal(last.review, true);
  const liquid = { targetDose: 0.25, formulation: { type: 'liquid', concentration: 1, syringeSize: 5, graduation: 0.1 } };
  const step = measureDose(0.25, 0.5, liquid, 2);
  assert.ok(step.rounded >= 0.25);
  assert.equal(step.review, true);
});

test('single-step edits change one step and shift later dates without redrawing doses', async () => {
  const { editStep, clearStepEdit } = await import('./model.js');
  const today = '2026-01-01';
  let state = commitStrategy(freshState({ medication: 'Clonazepam', dose: 1, startDate: today }),
    { shape: 'percent', percent: 10, intervalDays: 14, distribution: 'step', targetDose: 0.5 }, today);
  const before = projectFuture(state, today).steps;
  const third = before[2];

  const longer = editStep(state, third.routeIndex, { holdDays: 28 }, today);
  assert.equal(longer.error, '');
  const afterHold = projectFuture(longer.state, today).steps;
  assert.deepEqual(afterHold.map(step => step.dose), before.map(step => step.dose));
  assert.equal(afterHold[2].date, third.date);
  assert.equal(afterHold[3].date, addDays(third.date, 28));
  assert.equal(afterHold.at(-1).date, addDays(before.at(-1).date, 14));

  const rest = editStep(longer.state, third.routeIndex, { restDays: 7 }, today);
  const afterRest = projectFuture(rest.state, today).steps;
  assert.equal(afterRest[2].date, addDays(third.date, 7));
  assert.equal(afterRest[2].restBefore, 7);
  assert.equal(afterRest[1].date, before[1].date);

  const dose = editStep(state, third.routeIndex, { dose: 0.75 }, today);
  assert.equal(dose.error, '');
  const afterDose = projectFuture(dose.state, today).steps;
  assert.equal(afterDose[2].dose, 0.75);
  assert.equal(afterDose[3].dose, before[3].dose);

  const tooLow = editStep(state, third.routeIndex, { dose: before[3].dose }, today);
  assert.match(tooLow.error, /Enter a dose between/);
  assert.equal(tooLow.state, state);
  const endpoint = editStep(state, before.at(-1).routeIndex, { dose: 0.51 }, today);
  assert.match(endpoint.error, /endpoint/);

  assert.deepEqual(clearStepEdit(dose.state, third.routeIndex).stepEdits, {});
  const recommitted = commitStrategy(dose.state, { shape: 'percent', percent: 5, intervalDays: 28, targetDose: 0.5 }, today);
  assert.deepEqual(recommitted.stepEdits, {});
});
