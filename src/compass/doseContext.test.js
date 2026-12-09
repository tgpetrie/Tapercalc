import test from 'node:test';
import assert from 'node:assert/strict';
import { doseLabel, measureInWords, formulationSummary, routePosition } from './doseContext.js';
import { buildSample } from './samples.js';
import { migrate } from './model.js';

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
