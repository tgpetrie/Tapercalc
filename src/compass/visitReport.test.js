import test from 'node:test';
import assert from 'node:assert/strict';
import { addRestPoint, freshState } from './model.js';
import { addInterdoseSpike, toggleCheckInTag, toggleCheckInTrigger, updateCheckIn } from './dailyCheckIn.js';
import { visitReport } from './visitReport.js';

const TODAY = '2026-12-03';
const NOW = '2026-12-03T12:00:00Z';

test('a record with nothing logged leaves every worksheet line blank', () => {
  const report = visitReport(freshState({ medication: 'Lorazepam', dose: 2, startDate: '2026-11-01' }), TODAY);
  for (const key of ['restPoints', 'topSymptoms', 'triggers', 'sleepNotes', 'interdose', 'days', 'doses30', 'doses90']) {
    assert.equal(report[key], null, key);
  }
  assert.equal(visitReport(null, TODAY), null);
});

test('the worksheet fills symptoms, context, Rest Points and between-dose rises from the last 30 and 90 days', () => {
  let state = freshState({ medication: 'Clonazepam', dose: 0.5, startDate: '2026-08-01' });
  state = toggleCheckInTag(state, '2026-12-01', 'symptom', 'panic', NOW);
  state = toggleCheckInTag(state, '2026-12-02', 'symptom', 'panic', NOW);
  state = toggleCheckInTag(state, '2026-10-01', 'symptom', 'panic', NOW); // outside 30 days
  state = toggleCheckInTrigger(state, '2026-12-02', 'poor-sleep', NOW);
  state = updateCheckIn(state, '2026-12-02', log => ({ ...log, note: 'Up at 3' }), NOW);
  state = addInterdoseSpike(state, '2026-12-02', { time: '15:30', after: 'morning' }, NOW);
  state = addRestPoint(state, { lengthDays: 7 }, '2026-11-20');
  const report = visitReport(state, TODAY);
  assert.equal(report.medication, 'Clonazepam');
  assert.match(report.topSymptoms[0], /\(2 days\)$/);
  assert.deepEqual(report.triggers, ['Poor Sleep (1 day)']);
  assert.equal(report.sleepNotes.length, 1);
  assert.match(report.sleepNotes[0], /Up at 3/);
  assert.match(report.interdose, /^1 between-dose rise logged, most recently/);
  assert.equal(report.restPoints.length, 1);
  assert.match(report.restPoints[0], /7 days/);
  assert.match(report.days, /^2 check-ins/);
});
