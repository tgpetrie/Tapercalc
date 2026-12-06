import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import Dexie from 'dexie';
import { cleanDossier } from '../compass/dossier.js';
import { addRestPoint, freshState, saveDoseEntry, setNote } from '../compass/model.js';
import { CORE_SYMPTOMS, STARTER_ACTIVITIES, saveCheckInTag, toggleCheckInTag, toggleCheckInWindow, updateCheckIn } from '../compass/dailyCheckIn.js';
import { createCompassDb, LEGACY_TABLES } from './compassDb.js';
import { createRepository, needsCloudSync } from './repository.js';

test('a cloud pull and an older upload acknowledgment leave newer local edits queued', async t => {
  const db = createCompassDb('compass-sync-queue-test');
  t.after(() => db.delete());
  const repository = createRepository(db);
  const first = freshState({ medication: 'Diazepam', dose: 4 });
  await repository.save('account', 'profile', first, { cloudRevision: 'remote-1' });
  assert.equal(needsCloudSync((await repository.list('account'))[0]), false);

  await repository.save('account', 'profile', { ...first, timeFormat: '24h' });
  const [uploading] = await repository.list('account');
  const latest = { ...first, timeFormat: '24h', profileLabel: 'Latest' };
  await repository.save('account', 'profile', latest);
  await repository.markSynced('account', 'profile', uploading.revision, uploading.revision);
  await repository.save('account', 'profile', first, { cloudRevision: 'remote-2' });
  await repository.removeSyncedProfile('account', 'profile', 'remote-1');

  const [pending] = await repository.list('account');
  assert.equal(needsCloudSync(pending), true);
  assert.equal((await repository.load('account', 'profile')).profileLabel, 'Latest');
  const backup = await repository.exportBackup('account');
  assert.equal('syncedRevision' in backup.plans[0], false);
  await repository.markSynced('account', 'profile', pending.revision, pending.revision);
  assert.equal(needsCloudSync((await repository.list('account'))[0]), false);
});

test('upgrading an existing version-one database seeds check-in catalogs for saved profiles', async t => {
  const name = 'compass-v1-upgrade-test';
  const legacy = new Dexie(name);
  legacy.version(1).stores({
    plans: 'id, owner, label, updatedAt',
    routes: 'id, planId, [planId+status]',
    restPoints: 'id, planId, startDate',
    clinicNotes: 'id, planId, createdAt',
    revisionHistory: 'id, planId, timestamp',
  });
  await legacy.plans.put({ id: 'legacy-plan', owner: 'owner' });
  legacy.close();
  const upgraded = createCompassDb(name);
  t.after(() => upgraded.delete());
  assert.equal(await upgraded.symptomCatalog.where('planId').equals('legacy-plan').count(), CORE_SYMPTOMS.length);
  assert.equal(await upgraded.dailySupportCatalog.where('planId').equals('legacy-plan').count(), STARTER_ACTIVITIES.length);
  assert.equal(await upgraded.dailyLogs.count(), 0);
});

test('versioned backup round trip keeps plans, routes, rests, clinic notes and revisions', async t => {
  const sourceDb = createCompassDb('compass-test-source');
  const targetDb = createCompassDb('compass-test-target');
  t.after(async () => { await sourceDb.delete(); await targetDb.delete(); });
  const source = createRepository(sourceDb);
  const target = createRepository(targetDb);
  const formulation = { type: 'hybrid', strength: 2, scoring: 0.5, concentration: 1, syringeSize: 3, graduation: 0.1, verified: true };
  const original = addRestPoint(freshState({ medication: 'Example', dose: 10, routePlanned: true,
    concurrentMedications: [{ name: ' Example medicine ', purposeOrNotes: ' Evening only ', isDependenceForming: true }],
    strategy: { shape: 'linear', amount: 0.5, targetDose: 8, intervalDays: 14, formulation } }),
  { lengthDays: null, symptomTags: ['seizure'], note: 'Discuss at appointment' });
  original.clinicNotes = [{ id: 'note', source: 'manual', content: 'Can the pharmacy review the measurements?', createdAt: new Date().toISOString() }];
  await source.save('source', 'plan', original);
  const backup = JSON.parse(JSON.stringify(await source.exportBackup('source')));
  assert.equal(backup.schemaVersion, 2);
  for (const table of LEGACY_TABLES) assert.equal(backup[table].length, 1);
  assert.deepEqual(backup.plans[0].concurrentMedications,
    [{ name: 'Example medicine', purposeOrNotes: 'Evening only', isDependenceForming: true }]);
  const [planId] = await target.importBackup('target', backup);
  const restored = await target.load('target', planId);
  assert.equal(restored.medication, original.medication);
  assert.deepEqual(restored.strategy.formulation, formulation);
  assert.deepEqual(restored.concurrentMedications, original.concurrentMedications);
  assert.equal(restored.events[1].endsOn, null);
  assert.equal(restored.events[1].note, original.events[1].note);
  assert.deepEqual(restored.events[1].symptomTags, ['seizure']);
  assert.equal(restored.clinicNotes[0].content, original.clinicNotes[0].content);
  assert.equal(restored.revisionHistory[0].eventType, 'rest_point');
  assert.equal(await target.load('other-owner', planId), null);
  await assert.rejects(target.importBackup('target', { ...backup, schemaVersion: 3 }), /schemaVersion 1 or 2/);
  await assert.rejects(target.importBackup('target', { ...backup, clinicNotes: [{ ...backup.clinicNotes[0], planId: 'missing' }] }), /invalid clinicNotes/);
  const plan = backup.plans[0];
  await assert.rejects(target.importBackup('target', { ...backup, plans: [{ ...plan, concurrentMedications: ['invalid'] }] }),
    /invalid plans/);
  const { concurrentMedications, ...legacyPlan } = plan;
  const legacy = Object.fromEntries(LEGACY_TABLES.map(name => [name, backup[name]]));
  const [legacyId] = await target.importBackup('target', { ...legacy, schemaVersion: 1, plans: [legacyPlan] });
  const legacyLoaded = await target.load('target', legacyId);
  assert.deepEqual(legacyLoaded.concurrentMedications, []);
  assert.deepEqual(legacyLoaded.symptomCatalog, CORE_SYMPTOMS);
  assert.deepEqual(legacyLoaded.dailySupportCatalog, STARTER_ACTIVITIES);
  assert.equal((await target.list('target')).length, 2);
  await target.erase('target');
  assert.equal((await target.list('target')).length, 0);
});

test('check-in catalogs and history round trip into independent imported profiles', async t => {
  const db = createCompassDb('compass-check-in-test');
  t.after(() => db.delete());
  const repo = createRepository(db);
  const date = '2026-12-03';
  const timestamp = '2026-12-03T17:00:00Z';
  let state = freshState({ medication: 'Example', dose: 10, startDate: date });
  for (const tag of [
    { id: 'personal', kind: 'symptom', label: 'Ear pressure', colorHex: '#8A7E72' },
    { id: 'migraine', kind: 'prn_med', type: 'prn_med', label: 'Migraine medication' },
    { id: 'reading', kind: 'activity', type: 'activity', label: 'Quiet reading' },
  ]) {
    state = saveCheckInTag(state, tag);
    state = toggleCheckInTag(state, date, tag.kind, tag.id, timestamp);
  }
  state = updateCheckIn(state, date, log => ({
    ...log, intensity: 'mild', note: 'Synthetic note',
    prnMedEntries: [{ ...log.prnMedEntries[0], doseNote: 'One logged dose' }],
  }), timestamp);
  await repo.save('owner', 'first', state);
  await repo.save('owner', 'second', state);
  const backup = JSON.parse(JSON.stringify(await repo.exportBackup('owner')));
  const [one, two] = await repo.importBackup('another owner', backup);
  for (const planId of [one, two]) {
    const restored = await repo.load('another owner', planId);
    assert.deepEqual(restored.symptomCatalog, state.symptomCatalog);
    assert.deepEqual(restored.dailySupportCatalog, state.dailySupportCatalog);
    assert.deepEqual(restored.dailyLogs, state.dailyLogs);
  }
  assert.equal(backup.dailyLogs.length, 2);
  await assert.rejects(repo.importBackup('invalid owner', { ...backup, symptomCatalog: [] }), /missing catalog entries/);
});

test('Window toggles persist in IndexedDB and survive JSON backup import', async t => {
  const db = createCompassDb('compass-window-test');
  t.after(() => db.delete());
  const repo = createRepository(db);
  const date = '2026-12-03';
  const timestamp = '2026-12-03T17:00:00Z';
  const state = freshState({ medication: 'Example', dose: 10, startDate: date });
  await repo.save('owner', 'plan', toggleCheckInWindow(state, date, timestamp));
  const saved = await repo.load('owner', 'plan');
  assert.equal(saved.dailyLogs[date].window, true);
  assert.equal((await db.dailyLogs.get(['plan', date])).window, true);

  const backup = JSON.parse(JSON.stringify(await repo.exportBackup('owner')));
  assert.equal(backup.dailyLogs[0].window, true);
  const [importedId] = await repo.importBackup('another owner', backup);
  const imported = await repo.load('another owner', importedId);
  assert.equal(imported.dailyLogs[date].window, true);
  await repo.save('another owner', importedId, toggleCheckInWindow(imported, date, timestamp));
  assert.equal((await repo.load('another owner', importedId)).dailyLogs[date].window, false);

  delete backup.dailyLogs[0].window;
  const [oldId] = await repo.importBackup('older backup', backup);
  assert.equal((await repo.load('older backup', oldId)).dailyLogs[date].window, undefined);
});

test('an actual dose, clock preference, and note survive IndexedDB and JSON backup', async t => {
  const db = createCompassDb('compass-today-saves-test');
  t.after(() => db.delete());
  const repo = createRepository(db);
  const date = '2026-12-04';
  const entry = { id: 'dose-1', date, medication: 'Diazepam', time: '14:30', actual: 1.25,
    planned: null, recordedAt: '2026-12-04T22:35:00.000Z' };
  const draft = freshState({ medication: entry.medication, dose: 2, startDate: date });
  const state = { ...setNote(saveDoseEntry(draft, entry), 'My record', date), timeFormat: '24h' };
  await repo.save('owner', 'plan', state);
  const saved = await repo.load('owner', 'plan');
  assert.deepEqual(saved.doseLog, [entry]);
  assert.equal(saved.journal[date].note, 'My record');
  assert.equal(saved.timeFormat, '24h');
  const backup = JSON.parse(JSON.stringify(await repo.exportBackup('owner')));
  const [copy] = await repo.importBackup('another owner', backup);
  const imported = await repo.load('another owner', copy);
  assert.deepEqual(imported.doseLog, [entry]);
  assert.equal(imported.timeFormat, '24h');
});

test('the optional Field Dossier round-trips through IndexedDB and JSON backup', async t => {
  const db = createCompassDb('compass-dossier-test');
  t.after(() => db.delete());
  const repo = createRepository(db);
  const original = { ...freshState({ medication: 'Diazepam', dose: 4 }), dossier: cleanDossier({
    alias: 'Walker', emblem: 'Fern Leaf', motto: 'One Day at a Time', duration: '1–3 years', attempts: 0,
    prescriber: 'Dr. Example', pharmacy: 'Test Pharmacy', support: 'A friend',
    includeCareTeam: true, triggers: ['Poor sleep', 'Too much noise'], earlyTells: 'Jaw tension', groundingKit: 'A quiet room',
  }) };
  await repo.save('owner', 'plan', original);
  assert.deepEqual((await repo.load('owner', 'plan')).dossier, original.dossier);
  const backup = JSON.parse(JSON.stringify(await repo.exportBackup('owner')));
  const [copy] = await repo.importBackup('another owner', backup);
  assert.deepEqual((await repo.load('another owner', copy)).dossier, original.dossier);
});

test('context triggers, split-dose check-offs, between-dose rises, and step edits survive IndexedDB and JSON backup', async t => {
  const { commitStrategy, editStep } = await import('../compass/model.js');
  const { toggleCheckInTrigger, toggleDoseTaken, addInterdoseSpike } = await import('../compass/dailyCheckIn.js');
  const db = createCompassDb('compass-slice-8-fields-test');
  t.after(() => db.delete());
  const repo = createRepository(db);
  const date = '2026-01-01';
  const stamp = '2026-01-01T12:00:00.000Z';
  let state = commitStrategy(freshState({ medication: 'Clonazepam', dose: 1, startDate: date, doseSchedule: ['morning', 'bedtime'] }),
    { shape: 'percent', percent: 10, intervalDays: 14, targetDose: 0.5 }, date);
  state = toggleCheckInTrigger(state, date, 'poor-sleep', stamp);
  state = toggleDoseTaken(state, date, 'morning', '08:15', stamp);
  state = addInterdoseSpike(state, date, { time: '14:40', after: 'morning' }, stamp);
  const step = editStep(state, 2, { holdDays: 28 }, date);
  assert.equal(step.error, '');
  state = step.state;
  await repo.save('owner', 'plan', state);
  const check = saved => {
    assert.deepEqual(saved.dailyLogs[date].triggerIds, ['poor-sleep']);
    assert.deepEqual(saved.dailyLogs[date].dosesTaken, { morning: '08:15' });
    assert.deepEqual(saved.dailyLogs[date].interdose, [{ time: '14:40', after: 'morning' }]);
    assert.deepEqual(saved.stepEdits, state.stepEdits);
    assert.equal(saved.revisionHistory.at(-1).eventType, 'step_edit', JSON.stringify(saved.revisionHistory));
  };
  check(await repo.load('owner', 'plan'));
  const backup = JSON.parse(JSON.stringify(await repo.exportBackup('owner')));
  const [copy] = await repo.importBackup('another owner', backup);
  check(await repo.load('another owner', copy));
});

test('revision entries written in the same millisecond keep their order through save, backup and import', async t => {
  const db = createCompassDb('compass-revision-order-test');
  t.after(() => db.delete());
  const repo = createRepository(db);
  const timestamp = '2026-01-01T12:00:00.000Z';
  const kinds = ['route_edit', 'step_edit', 'rest_point', 'route_restoration', 'step_edit', 'route_edit', 'step_edit',
    'rest_point', 'route_edit', 'step_edit', 'route_restoration', 'step_edit'];
  const state = { ...freshState({ medication: 'Clonazepam', dose: 1, startDate: '2026-01-01' }),
    revisionHistory: kinds.map((eventType, index) => ({ eventType, timestamp, summary: `entry ${index}` })) };
  await repo.save('owner', 'plan', state);
  const order = saved => saved.revisionHistory.map(entry => entry.summary);
  const expected = kinds.map((_, index) => `entry ${index}`);
  assert.deepEqual(order(await repo.load('owner', 'plan')), expected);
  const [copy] = await repo.importBackup('another owner', JSON.parse(JSON.stringify(await repo.exportBackup('owner'))));
  assert.deepEqual(order(await repo.load('another owner', copy)), expected);
});
