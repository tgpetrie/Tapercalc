import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, addRestPoint, daysSinceRecordedReduction, freshState, scheduleCsv } from './model.js';
import { checkInCatalogs, CORE_SYMPTOMS, SENSORY_STARTERS, changeCheckInTag, saveCheckInTag,
  symptomSeverityByDate, toggleCheckInTag, toggleCheckInTrigger, updateCheckIn, urgentCheckInSymptoms } from './dailyCheckIn.js';
import { summarizeCheckIns, timingBucket } from './patternStats.js';

const CUT = '2026-11-03';
const NOW = '2026-12-03T12:00:00Z';

test('Path keeps reported intensity even on a steadier day and never invents an intensity from context', () => {
  let state = freshState({ medication: 'Diazepam', dose: 10, startDate: CUT });
  state = updateCheckIn(state, CUT, log => ({ ...log, intensity: 'severe', window: true }), NOW);
  const contextDay = addDays(CUT, 1);
  state = toggleCheckInTrigger(state, contextDay, 'poor-sleep', NOW);
  const tagDay = addDays(CUT, 2);
  state = toggleCheckInTag(state, tagDay, 'symptom', 'panic', NOW);
  assert.deepEqual(symptomSeverityByDate(state, CUT, tagDay), {
    [CUT]: { score: 3, intensity: 3, triggers: [] },
    [contextDay]: { score: 0, intensity: 0, triggers: ['Poor Sleep'] },
    [tagDay]: { score: 1, intensity: 0, triggers: [] },
  });
});

test('existing symptom catalogs gain both starter tags without losing custom tags or logs', () => {
  const custom = { id: 'existing-custom', label: 'My custom tag', colorHex: '#5E7A61', isCustom: true };
  const previous = CORE_SYMPTOMS.filter(tag => !SENSORY_STARTERS.includes(tag));
  let record = { ...freshState({ medication: 'Diazepam', dose: 10, startDate: CUT }), symptomCatalog: [...previous, custom] };
  record = toggleCheckInTag(record, CUT, 'symptom', custom.id, NOW);
  const migrated = checkInCatalogs(record);
  assert.deepEqual(migrated.symptomCatalog, [...previous, custom, ...SENSORY_STARTERS]);
  assert.deepEqual(migrated.dailyLogs[CUT].symptomIds, [custom.id]);
  assert.equal(checkInCatalogs(migrated).symptomCatalog, migrated.symptomCatalog);
});

test('cut timing spans the cut day and scheduled and open-ended Rest Points', () => {
  let state = freshState({ medication: 'Example', dose: 10, startDate: addDays(CUT, -10) });
  state.events.push({ kind: 'step', date: CUT, dose: 9 });
  state = addRestPoint(state, { lengthDays: 4 }, addDays(CUT, 3));
  state = addRestPoint(state, { lengthDays: null }, addDays(CUT, 15));
  assert.deepEqual([0, 2, 3, 7, 8, 14, 15].map(day => timingBucket(daysSinceRecordedReduction(state, addDays(CUT, day)))),
    [0, 0, 1, 1, 2, 2, 3]);
  assert.equal(timingBucket(daysSinceRecordedReduction(state, addDays(CUT, -1))), 3);
  for (const day of [0, 2, 3, 4, 7, 8, 15]) {
    state = toggleCheckInTag(state, addDays(CUT, day), 'symptom', 'panic', NOW);
  }
  state = updateCheckIn(state, addDays(CUT, 16), log => log, NOW);
  const stats = summarizeCheckIns(state, 90, '2026-12-03');
  assert.equal(stats.trackedDays, 8);
  assert.deepEqual(stats.symptoms[0].timing, [2, 3, 1, 1]);
  assert.equal(stats.symptoms[0].percent, 88);
  assert.deepEqual(stats.phases, { cutting: { days: 4, symptomDays: 4 }, resting: { days: 4, symptomDays: 3 } });
  assert.equal(summarizeCheckIns(state, 30, '2026-12-03').trackedDays, 7);
});

test('the urgent selection is available immediately, removable, and included in the daily CSV', () => {
  let state = freshState({ medication: 'Example', dose: 10, startDate: CUT });
  state = toggleCheckInTag(state, CUT, 'symptom', 'si', NOW);
  assert.equal(urgentCheckInSymptoms(state, state.dailyLogs[CUT])[0].label, 'Suicidal thoughts (SI)');
  assert.deepEqual(summarizeCheckIns(state, 90, '2026-12-03').urgent, [{ date: CUT, label: 'Suicidal thoughts (SI)' }]);
  const csv = scheduleCsv(state);
  assert.match(csv, /"logged_symptoms","prn_medications","daily_activities"/);
  assert.match(csv, /"Daily check-in","","Suicidal thoughts \(SI\)"/);
  state = toggleCheckInTag(state, CUT, 'symptom', 'si', NOW);
  assert.equal(urgentCheckInSymptoms(state, state.dailyLogs[CUT]).length, 0);
});

test('archiving a used custom symptom keeps its history, while an unused custom tag can be deleted', () => {
  let state = freshState({ medication: 'Example', dose: 10, startDate: CUT });
  state = saveCheckInTag(state, { kind: 'symptom', id: 'custom', label: 'Ear pressure', colorHex: '#8A7E72' });
  state = toggleCheckInTag(state, CUT, 'symptom', 'custom', NOW);
  assert.equal(changeCheckInTag(state, 'symptom', 'custom', 'delete'), state);
  state = changeCheckInTag(state, 'symptom', 'custom', 'archive');
  assert.equal(state.symptomCatalog.find(tag => tag.id === 'custom').archived, true);
  assert.equal(summarizeCheckIns(state, 0, '2026-12-03').symptoms[0].label, 'Ear pressure');
  state = toggleCheckInTag(state, CUT, 'symptom', 'custom', NOW);
  state = changeCheckInTag(state, 'symptom', 'custom', 'delete');
  assert.ok(!state.symptomCatalog.some(tag => tag.id === 'custom'));
});
