import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { addDays, freshState } from './model.js';
import { READER_ROLES, READER_STAGES, readerPicks, readerSummary, routeStage } from './readerContext.js';

const today = '2026-12-07';

test('the route suggests a stage: planning, cutting, holding, or after zero', () => {
  assert.equal(routeStage(null, today), 'planning');
  const planned = freshState({ medication: 'Diazepam', dose: 10, startDate: addDays(today, -30), routePlanned: true });
  assert.equal(routeStage(planned, today), 'tapering');
  const holding = freshState({ medication: 'Diazepam', dose: 10, startDate: addDays(today, -30), routePlanned: true });
  holding.events.push({ kind: 'hold', date: addDays(today, -2), dose: 10, isOpenEnded: true });
  assert.equal(routeStage(holding, today), 'holding');
  const done = freshState({ medication: 'Diazepam', dose: 10, startDate: addDays(today, -300), routePlanned: true });
  done.events.push({ kind: 'cut', date: addDays(today, -5), dose: 0 });
  assert.equal(routeStage(done, today), 'after');
});

test('every role and stage lists three real Library pages and a manual stage wins over the route', async () => {
  const source = await readFile(new URL('./LibraryIndex.jsx', import.meta.url), 'utf8');
  const indexed = [...source.matchAll(/'([a-z0-9-]+)'/g)].map(match => match[1]);
  for (const role of READER_ROLES) {
    for (const stage of READER_STAGES) {
      const picks = readerPicks({ role: role.id, stage: stage.id }, null, today);
      assert.equal(picks.length, 3, `${role.id}/${stage.id}`);
      for (const id of picks) assert.ok(indexed.includes(id), `${id} is in the Library index`);
    }
  }
  assert.equal(readerSummary({ role: 'self', stage: 'tapering' }, null, today), 'Myself · Active taper');
  assert.equal(readerSummary({ role: 'support', stage: 'auto' }, null, today), 'Someone I support · Just planning');
  assert.deepEqual(readerPicks({ role: 'clinician', stage: 'planning' }, null, today, ['descent', 'waves', 'guide-nice-ng215'], 3),
    ['guide-nice-ng215', 'descent', 'waves']);
});
