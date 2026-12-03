import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addRestPoint, freshState } from '../compass/model.js';
import { createCompassDb, TABLES } from './compassDb.js';
import { createRepository } from './repository.js';

test('versioned backup round trip keeps plans, routes, rests, clinic notes and revisions', async t => {
  const sourceDb = createCompassDb('compass-test-source');
  const targetDb = createCompassDb('compass-test-target');
  t.after(async () => { await sourceDb.delete(); await targetDb.delete(); });
  const source = createRepository(sourceDb);
  const target = createRepository(targetDb);
  const original = addRestPoint(freshState({ medication: 'Example', dose: 10, routePlanned: true,
    concurrentMedications: [{ name: ' Example medicine ', purposeOrNotes: ' Evening only ', isDependenceForming: true }],
    strategy: { shape: 'linear', amount: 0.5, targetDose: 8, intervalDays: 14 } }),
  { lengthDays: null, symptomTags: ['seizure'], note: 'Discuss at appointment' });
  original.clinicNotes = [{ id: 'note', source: 'manual', content: 'Can the pharmacy review the measurements?', createdAt: new Date().toISOString() }];
  await source.save('source', 'plan', original);
  const backup = JSON.parse(JSON.stringify(await source.exportBackup('source')));
  assert.equal(backup.schemaVersion, 1);
  for (const table of TABLES) assert.equal(backup[table].length, 1);
  assert.deepEqual(backup.plans[0].concurrentMedications,
    [{ name: 'Example medicine', purposeOrNotes: 'Evening only', isDependenceForming: true }]);
  const [planId] = await target.importBackup('target', backup);
  const restored = await target.load('target', planId);
  assert.equal(restored.medication, original.medication);
  assert.deepEqual(restored.concurrentMedications, original.concurrentMedications);
  assert.equal(restored.events[1].endsOn, null);
  assert.equal(restored.events[1].note, original.events[1].note);
  assert.deepEqual(restored.events[1].symptomTags, ['seizure']);
  assert.equal(restored.clinicNotes[0].content, original.clinicNotes[0].content);
  assert.equal(restored.revisionHistory[0].eventType, 'rest_point');
  assert.equal(await target.load('other-owner', planId), null);
  await assert.rejects(target.importBackup('target', { ...backup, schemaVersion: 2 }), /schemaVersion 1/);
  await assert.rejects(target.importBackup('target', { ...backup, clinicNotes: [{ ...backup.clinicNotes[0], planId: 'missing' }] }), /invalid clinicNotes/);
  const plan = backup.plans[0];
  await assert.rejects(target.importBackup('target', { ...backup, plans: [{ ...plan, concurrentMedications: ['invalid'] }] }),
    /invalid plans/);
  const { concurrentMedications, ...legacyPlan } = plan;
  const [legacyId] = await target.importBackup('target', { ...backup, plans: [legacyPlan] });
  assert.deepEqual((await target.load('target', legacyId)).concurrentMedications, []);
  assert.equal((await target.list('target')).length, 2);
  await target.erase('target');
  assert.equal((await target.list('target')).length, 0);
});
