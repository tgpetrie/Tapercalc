import assert from 'node:assert/strict';
import test from 'node:test';
import { CLINICAL_GUIDES, CLINICAL_GUIDE_BY_ID, NATIVE_RESOURCE_GUIDES } from './clinicalGuides.js';

test('the four core clinical references satisfy the native guide contract', () => {
  assert.equal(CLINICAL_GUIDES.length, 4);
  assert.deepEqual(CLINICAL_GUIDES.map(guide => guide.id), [
    'guide-nice-ng215', 'guide-asam-benzodiazepine', 'guide-maudsley-hyperbolic', 'guide-ashton-manual',
  ]);
  for (const guide of CLINICAL_GUIDES) {
    assert.ok(guide.kicker);
    assert.ok(guide.title);
    assert.ok(guide.summary);
    assert.ok(guide.badges.length >= 3);
    assert.ok(guide.takeaways.length >= 3 && guide.takeaways.length <= 4);
    assert.ok(guide.talkingPoints.length >= 2 && guide.talkingPoints.length <= 3);
    assert.match(guide.source.url, /^https:\/\//);
    assert.ok(guide.source.name && guide.source.organization && guide.source.year);
    assert.equal(CLINICAL_GUIDE_BY_ID[guide.id], guide);
  }
});

test('major guideline resource cards route to a native guide first', () => {
  for (const id of ['nice-ng215-pdf', 'asam-guideline-pdf', 'asam-benzodiazepine-tapering',
    'maudsley-guidelines', 'ashton-manual', 'ashton-historical']) {
    assert.match(NATIVE_RESOURCE_GUIDES[id], /^guide-/);
  }
});
