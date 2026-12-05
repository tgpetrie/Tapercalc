import assert from 'node:assert/strict';
import test from 'node:test';
import { CLINICAL_GUIDES, CLINICAL_GUIDE_BY_ID, NATIVE_RESOURCE_GUIDES } from './clinicalGuides.js';
import { STARTER_RESOURCES } from '../data/resources.js';

test('the four core clinical references satisfy the native guide contract', () => {
  assert.equal(CLINICAL_GUIDES.length, 4);
  assert.deepEqual(CLINICAL_GUIDES.map(guide => guide.id), [
    'guide-nice-ng215', 'guide-asam-benzodiazepine', 'guide-maudsley-hyperbolic', 'guide-ashton-manual',
  ]);
  for (const guide of CLINICAL_GUIDES) {
    assert.ok(guide.kicker);
    assert.ok(guide.title);
    assert.ok(guide.heading);
    assert.ok(guide.intro);
    assert.ok(guide.scope.length >= 2);
    assert.ok(guide.figures.length);
    assert.ok(guide.takeaways.length >= 3 && guide.takeaways.length <= 4);
    assert.ok(guide.questions.length >= 2 && guide.questions.length <= 3);
    assert.match(guide.source.url, /^https:\/\//);
    assert.ok(guide.source.title && guide.source.by && guide.source.year);
    assert.equal(CLINICAL_GUIDE_BY_ID[guide.id], guide);
  }
});

test('medication education and coping resource cards route to in-app guides first', () => {
  for (const { id, category } of STARTER_RESOURCES) {
    if (['Medication / Taper Education', 'Daily Coping Tools'].includes(category)) {
      assert.ok(NATIVE_RESOURCE_GUIDES.has(id), id);
    }
  }
  for (const id of ['nice-ng215-pdf', 'asam-guideline-pdf', 'asam-benzodiazepine-tapering',
    'maudsley-guidelines', 'ashton-manual', 'ashton-historical']) {
    assert.ok(CLINICAL_GUIDE_BY_ID[NATIVE_RESOURCE_GUIDES.get(id)], id);
  }
});
