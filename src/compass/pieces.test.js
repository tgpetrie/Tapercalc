import test from 'node:test';
import assert from 'node:assert/strict';
import { breakdownDose, noteLabel, partLabel, releaseKind, tabletLabel, tabletPlain } from './pieces.js';

const strategy = formulation => ({ formulation });

test('whole tablets read as a count times the strength', () => {
  const result = breakdownDose(10, 10, strategy({ type: 'tablet', strength: 5, scoring: 1 }), 10);
  assert.equal(partLabel(result.parts[0]), '2 × 5 mg');
  assert.equal(result.split, false);
  assert.equal(noteLabel(result), '', 'whole tablets need no notes');
});

test('a scored half shows as ½ × strength and asks for pill notes', () => {
  const result = breakdownDose(7.5, 10, strategy({ type: 'tablet', strength: 5, scoring: 0.5 }), 10);
  assert.equal(partLabel(result.parts[0]), '1 × 5 mg + ½ × 5 mg');
  assert.equal(tabletPlain(result.parts[0].tablet), '1 whole 5 mg tablet and half of a 5 mg tablet');
  assert.equal(result.split, true);
  assert.equal(noteLabel(result), 'Pill notes');
});

test('a half tablet alone is ½ × strength', () => {
  const result = breakdownDose(1, 2, strategy({ type: 'tablet', strength: 2, scoring: 0.5 }), 2);
  assert.equal(tabletLabel(result.parts[0].tablet), '½ × 2 mg');
});

test('extended-release tablets are never presented as a split', () => {
  const form = { type: 'tablet', strength: 5, scoring: 0.5, release: 'modified' };
  const result = breakdownDose(7.5, 10, strategy(form), 10);
  assert.equal(result.blocked, true);
  assert.equal(partLabel(result.parts[0]), '1 × 5 mg', 'only the whole tablet is shown');
  assert.doesNotMatch(tabletPlain(result.parts[0].tablet), /half/);
  assert.equal(noteLabel(result), 'Pill notes');
});

test('capsules are never presented as a split', () => {
  const form = { type: 'tablet', strength: 10, scoring: 0.5, release: 'capsule' };
  const result = breakdownDose(5, 10, strategy(form), 10);
  assert.equal(result.blocked, true);
  assert.equal(partLabel(result.parts[0]), '');
});

test('release type is inferred from XR/ER style names unless chosen explicitly', () => {
  assert.equal(releaseKind({}, 'Venlafaxine XR'), 'modified');
  assert.equal(releaseKind({}, 'Metoprolol extended-release'), 'modified');
  assert.equal(releaseKind({}, 'Alprazolam'), 'unknown');
  assert.equal(releaseKind({ release: 'immediate' }, 'Bupropion SR'), 'immediate');
});

test('liquid doses report mL and flag small volumes', () => {
  const form = { type: 'liquid', concentration: 1, syringeSize: 1, graduation: 0.01 };
  const small = breakdownDose(0.3, 0.5, strategy(form), 0.5);
  assert.equal(partLabel(small.parts[0]), '0.3 mL liquid');
  assert.equal(small.smallVolume, 0.3);
  assert.equal(noteLabel(small), 'How to measure');
  const large = breakdownDose(2, 2.5, strategy({ ...form, syringeSize: 3, graduation: 0.1 }), 2.5);
  assert.equal(large.smallVolume, null);
});

test('hybrid doses combine tablet pieces and liquid', () => {
  const form = { type: 'hybrid', strength: 2, scoring: 0.5, concentration: 1, syringeSize: 3, graduation: 0.1 };
  const result = breakdownDose(2.5, 3, strategy(form), 3);
  assert.equal(partLabel(result.parts[0]), '1 × 2 mg + 0.5 mL liquid');
  assert.equal(result.liquid, true);
});

test('dose slots give one part per slot that has a dose', () => {
  const form = { type: 'tablet', strength: 1, scoring: 0.5 };
  const result = breakdownDose(2.5, 3, { formulation: form, slots: { Morning: 1.5, Evening: 1.5 }, targetSlot: 'Morning' }, 3);
  assert.deepEqual(result.parts.map(part => part.slot), ['Morning', 'Evening']);
  // The 0.5 mg reduction comes out of Morning (1.5 → 1.0); Evening is untouched.
  assert.equal(partLabel(result.parts[0]), '1 × 1 mg');
  assert.equal(partLabel(result.parts[1]), '1 × 1 mg + ½ × 1 mg');
});

test('no usable formulation gives no breakdown', () => {
  assert.equal(breakdownDose(5, 5, strategy({}), 5), null);
  assert.equal(breakdownDose(5, 5, {}, 5), null);
});
