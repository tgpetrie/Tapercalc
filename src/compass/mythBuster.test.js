import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LIBRARY_GUIDES } from './libraryGuides.js';
import { SECTIONS } from './librarySections.js';
import { FACT_CHECKS, factChecksForVerdict, VERDICT_LABELS } from './mythBuster.js';

test('verdict filters keep vaccination first and show only matching fact-checks', () => {
  assert.deepEqual(Object.values(VERDICT_LABELS), ['All', 'Myth', 'Partly True', 'Actually True']);
  assert.deepEqual(factChecksForVerdict('all'), FACT_CHECKS);
  assert.equal(FACT_CHECKS[0].id, 'vaccination');
  assert.deepEqual(factChecksForVerdict('myth').map(card => card.id),
    ['vaccination', 'dependence', 'skipping', 'linear', 'holding', 'supplements', 'vitamins', 'protracted-withdrawal',
      'rapid-detox', 'alcohol', 'zero-mg', 'cold-turkey', 'psychedelic-washout']);
  assert.deepEqual(factChecksForVerdict('partly').map(card => card.id),
    ['flares', 'dental-numbing', 'grapefruit', 'diazepam-switch', 'caffeine']);
  assert.deepEqual(factChecksForVerdict('true').map(card => card.id), ['fluoroquinolones', 'steroids-and-decongestants']);
});

test('every fact-check supplies an evidence drawer and valid source and guide destinations', () => {
  const guideIds = new Set(SECTIONS.map(section => section.id));
  assert.equal(FACT_CHECKS.length, 20);
  assert.equal(new Set(FACT_CHECKS.map(card => card.id)).size, FACT_CHECKS.length);
  for (const card of FACT_CHECKS) {
    assert.ok(card.title && card.bottomLine && card.why && card.guidance.length && card.question);
    assert.ok(card.sources.length);
    for (const [label, url] of card.sources) {
      assert.ok(label);
      assert.equal(new URL(url).protocol, 'https:');
    }
    if (card.related) assert.ok(guideIds.has(card.related));
  }
});

test('the featured vaccination card and existing guide share clinical copy and sources', () => {
  const featured = FACT_CHECKS[0];
  const guide = LIBRARY_GUIDES.find(item => item.id === featured.related);
  assert.equal(guide.intro, featured.bottomLine);
  assert.equal(guide.topics.at(-1)[1], featured.why);
  assert.deepEqual(guide.topics.slice(0, -1).map(([, copy]) => copy).join(' '), featured.guidance.join(' '));
  assert.deepEqual(guide.topics.flatMap(([, , links]) => links), featured.sources);
});
