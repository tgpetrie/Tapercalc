import test from 'node:test';
import assert from 'node:assert/strict';
import { doseLabel, measureInWords, formulationSummary, routePosition } from './doseContext.js';
import { buildSample } from './samples.js';
import { migrate, projectFuture } from './model.js';

const hybrid = { formulation: { type: 'hybrid', strength: 2, scoring: 0.5, concentration: 1, syringeSize: 1, graduation: 0.01, verified: true } };

test('measurements read in plain words', () => {
  assert.equal(measureInWords(4.28, hybrid).text, 'two 2 mg tablets + 0.28 mL liquid');
  assert.equal(measureInWords(3.85, hybrid).text, 'one and a half 2 mg tablets + 0.85 mL liquid');
  assert.equal(measureInWords(7, hybrid).text, 'three and a half 2 mg tablets');
  assert.equal(measureInWords(0.5, hybrid).text, '0.5 mL liquid');
  assert.equal(formulationSummary(hybrid.formulation), '2 mg tablets, halves are fine + 1 mg/mL liquid');
});

test('dose labels never round a small measurable step away', () => {
  assert.equal(doseLabel(0.001), '0.001 mg');
  assert.equal(doseLabel(0.005), '0.005 mg');
  assert.equal(doseLabel(4.28), '4.28 mg');
  const fine = { formulation: { type: 'liquid', concentration: 0.1, syringeSize: 1, graduation: 0.01 } };
  assert.equal(measureInWords(0.005, fine).text, '0.05 mL liquid');
});

test('the benzo sample sits mid-taper with its next step ahead', () => {
  const today = '2026-12-09';
  const position = routePosition(migrate(buildSample('benzo', today)), today);
  assert.equal(position.start, 20);
  assert.equal(position.step, 15);
  assert.equal(position.total, 30);
  assert.ok(position.next.date > today);
});

test('split days read one phrase per dose time', () => {
  const strategy = { formulation: { type: 'liquid', concentration: 10, syringeSize: 1, graduation: 0.01, verified: true },
    slots: { Morning: 5, Midday: 0, Evening: 0, Bedtime: 5 }, targetSlot: 'Bedtime' };
  assert.equal(measureInWords(9, strategy, 10).text, 'morning 0.5 mL liquid · bedtime 0.4 mL liquid');
});

test('a rounded cut larger than planned is flagged for review', () => {
  const whole = { formulation: { type: 'tablet', strength: 1, scoring: 1 } };
  assert.equal(measureInWords(9.4, whole, 10, 10).review, true);
});

test('progress does not count steps skipped during an open Rest Point', async () => {
  const { freshState } = await import('./model.js');
  const state = migrate(freshState({ medication: 'Diazepam', dose: 10, startDate: '2026-11-01', routePlanned: true,
    strategy: { shape: 'linear', amount: 1, intervalDays: 14, targetDose: 5 } }));
  state.planAnchor = { date: '2026-11-01', dose: 10 };
  state.events.push({ kind: 'hold', date: '2026-11-05', dose: 10, isOpenEnded: true, lengthDays: null });
  assert.equal(routePosition(state, '2026-11-29').step, 0);
});

test('sample steps ahead only flag a step the syringe cannot measure', () => {
  for (const id of ['benzo', 'ssri']) {
    const state = migrate(buildSample(id, '2026-12-09'));
    let previous = state.planAnchor.dose;
    for (const step of projectFuture(state, '2026-12-09').steps.filter(step => step.dose > 0)) {
      // With 0.1 mL marks on 1 mg/mL, the SSRI's last sub-1 mg step measures as a doubled cut: that one should ask for review.
      const expected = id === 'ssri' && step.dose < 1;
      assert.equal(measureInWords(step.dose, state.strategy, state.planAnchor.dose, previous).review, expected, `${id} ${step.dose}`);
      previous = step.dose;
    }
  }
});

test('never words a half tablet for a medicine that must not be split', () => {
  const strategy = { formulation: { type: 'tablet', strength: 75, scoring: 0.5 } };
  const result = measureInWords(112.5, strategy, 150, 150, 'Venlafaxine XR');
  assert.equal(result.text, 'one 75 mg tablet · needs a split · ask first');
  assert.equal(result.review, true);
  assert.equal(measureInWords(37.5, strategy, 150, 75, 'Venlafaxine XR').text, 'needs a split · ask first');
  assert.equal(formulationSummary(strategy.formulation, 'Venlafaxine XR'), '75 mg tablets');
});

