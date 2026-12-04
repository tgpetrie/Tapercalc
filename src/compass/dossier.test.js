import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanDossier, dossierStats } from './dossier.js';
import { calendarMonth, symptomMarkers } from './symptomCalendar.js';

test('dossier fields stay optional and totals count records without streak logic', () => {
  assert.equal(cleanDossier().includeCareTeam, false);
  assert.equal(cleanDossier().attempts, null);
  assert.deepEqual(cleanDossier({ alias: ' Traveler ', attempts: 0, triggers: [' Caffeine ', 'caffeine', 'wind'] }).triggers,
    ['Caffeine', 'wind']);
  const stats = dossierStats({
    events: [{ kind: 'hold', date: '2026-12-02' }],
    journal: { '2026-12-01': { weather: 'clear', note: 'A clear day' } },
    dailyLogs: { '2026-12-01': { window: true, note: 'Quiet evening' } },
    doseLog: [{ date: '2026-12-02', actual: 0 }, { date: '2026-12-03', planned: 4 }],
  }, '2026-12-04');
  assert.deepEqual(stats.map(([, count]) => count), [2, 1, 1, 2]);
});

test('the symptom legend includes only entries in the selected month and caps visible dots at four', () => {
  const february = calendarMonth('2028-02', {
    '2028-01-30': { symptomIds: ['fog'] },
    '2028-02-29': { symptomIds: ['sleep', 'panic'] },
    '2028-03-01': { symptomIds: ['vision'] },
  });
  assert.equal(february.dates.length, 29);
  assert.equal(february.dates.at(-1), '2028-02-29');
  assert.deepEqual([...february.symptomIds], ['sleep', 'panic']);
  const symptoms = ['sleep', 'panic', 'gut', 'vision', 'tension', 'fog'];
  assert.deepEqual(symptomMarkers(symptoms), { dots: symptoms.slice(0, 4), overflow: 2 });
});
