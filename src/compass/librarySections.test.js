import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { CLINICAL_GUIDES } from './clinicalGuides.js';
import { FACT_CHECKS } from './mythBuster.js';
import { SYMPTOM_EXERCISES, SYMPTOM_GUIDE_CARDS } from './symptomExercises.js';
import { GUIDE_TOPICS, WAVE_TRIAGE, LIBRARY_REDIRECTS, PRINT_VIEWS, RELATED_ENTRY_IDS, SECTIONS, isLibraryRoute, libraryPage, libraryRoute }
  from './librarySections.js';

const here = new URL('./', import.meta.url);
const source = name => readFile(new URL(name, here), 'utf8');
const quoted = text => [...text.matchAll(/'([a-z0-9/-]+)'/g)].map(([, id]) => id);

test('every Library page has a unique id and the fields the page renders', () => {
  assert.equal(new Set(SECTIONS.map(section => section.id)).size, SECTIONS.length);
  for (const section of SECTIONS) {
    assert.ok(section.title && Array.isArray(section.categories), section.id);
    for (const action of (section.actions || []).flatMap(item => item.row || [item])) {
      assert.ok(action.label, `${section.id} action needs a label`);
      assert.ok(action.open || action.tab, `${section.id} action needs a destination`);
    }
  }
});

test('evidence labels name real topics on their page', () => {
  for (const section of SECTIONS.filter(page => page.evidenceLabels)) {
    const titles = section.topics.map(([title]) => title);
    assert.deepEqual(Object.keys(section.evidenceLabels).sort(), [...titles].sort(), section.id);
  }
});

test('related reading, actions, and index topics all open a Library route', () => {
  for (const section of SECTIONS) {
    for (const id of section.related || []) {
      assert.ok(RELATED_ENTRY_IDS.includes(id), `${section.id} lists ${id}, which has no related-reading card`);
    }
    const targets = [
      ...(section.afterRelated || []).map(guide => guide.id),
      ...(section.actions || []).flatMap(item => item.row || [item]).filter(item => item.open).map(item => item.open),
    ];
    for (const id of targets) assert.ok(isLibraryRoute(id), `${section.id} points to missing route ${id}`);
  }
  for (const id of Object.values(GUIDE_TOPICS).flat()) assert.ok(libraryPage(id), `index topic ${id}`);
});

test('unknown pages and videos are not routes', () => {
  assert.equal(isLibraryRoute('definitely-not-a-page'), false);
  assert.equal(isLibraryRoute('video/definitely-not-a-real-video'), false);
  assert.equal(isLibraryRoute('video/asam-faq/208'), true);
});

test('old ids redirect to pages that exist', () => {
  for (const [from, to] of Object.entries(LIBRARY_REDIRECTS)) {
    assert.ok(!SECTIONS.some(section => section.id === from), `${from} should only exist as a redirect`);
    assert.equal(libraryRoute(from), to);
    assert.ok(isLibraryRoute(from), `${from} should still open something`);
  }
});

test('symptom exercises, fact checks, and guideline summaries link to real pages', () => {
  for (const [page, symptoms] of Object.entries(SYMPTOM_GUIDE_CARDS)) {
    assert.ok(libraryPage(page), page);
    for (const symptom of symptoms) assert.ok(SYMPTOM_EXERCISES[symptom], symptom);
  }
  for (const [id, exercise] of Object.entries(SYMPTOM_EXERCISES)) {
    assert.ok(isLibraryRoute(exercise.guide[0]), `${id} guide ${exercise.guide[0]}`);
    assert.ok(isLibraryRoute(`video/${exercise.video[0]}`), `${id} video`);
  }
  for (const card of FACT_CHECKS) if (card.related) assert.ok(isLibraryRoute(card.related), card.related);
  for (const guide of CLINICAL_GUIDES) assert.ok(isLibraryRoute(guide.id), guide.id);
});

test('every Library destination named in the app code is a known route', async () => {
  const files = (await readdir(here)).filter(name => /\.(jsx|js)$/.test(name) && !name.endsWith('.test.js'));
  const calls = /(?:openLibrarySection|openLibrary|setLibrarySection|onOpenSection|onOpen|onOpenGuide)\('([a-z0-9/-]+)'\)/g;
  const ids = new Set();
  for (const name of files) for (const [, id] of (await source(name)).matchAll(calls)) ids.add(id);
  const library = await source('Library.jsx');
  quoted(library.match(/HOME_READING_IDS = \[([^\]]+)\]/)[1]).forEach(id => ids.add(id));
  const index = await source('LibraryIndex.jsx');
  for (const [, list] of index.match(/LIBRARY_GROUPS = \[([\s\S]+?)\n\];/)[1].matchAll(/ids: \[([^\]]+)\]/g)) {
    quoted(list).forEach(id => ids.add(id));
  }
  WAVE_TRIAGE.filter(block => block.open).forEach(block => ids.add(block.open));
  assert.ok(ids.size > 30, `found ${ids.size} destinations`);
  for (const id of ids) assert.ok(isLibraryRoute(id), `no Library route for ${id}`);
});

test('print views match the Print Studio tools', async () => {
  const printable = await source('PrintableTools.jsx');
  const tools = [...printable.match(/PRINTABLE_TOOLS = \[([\s\S]+?)\n\];/)[1].matchAll(/id: '([a-z-]+)'/g)].map(([, id]) => id);
  assert.deepEqual([...tools].sort(), [...PRINT_VIEWS].sort());
});
