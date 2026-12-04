import { addDays, currentDose, fmtDose, paceSentence, prettyDate, recordedReductionDates } from './model.js';
import { checkInLabels, CONTEXT_TRIGGERS } from './dailyCheckIn.js';
import { formatClockTime } from './journalDisplay.js';

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function doseWindow(state, from, to) {
  const taken = (state.doseLog || []).filter(entry => entry.actual != null && entry.date >= from && entry.date <= to);
  if (!taken.length) return null;
  const byDay = {};
  for (const entry of taken) byDay[entry.date] = (byDay[entry.date] || 0) + entry.actual;
  const totals = Object.values(byDay);
  return { days: totals.length, low: Math.min(...totals), high: Math.max(...totals) };
}

const describeDoses = window => !window ? null
  : `${plural(window.days, 'day')} logged · daily total ${window.low === window.high
    ? fmtDose(window.low) : `${fmtDose(window.low)}–${fmtDose(window.high)}`}`;

/**
 * Everything the Prescriber Discussion Worksheet can fill in from this
 * device's record. Every field is null when nothing was logged, so the
 * sheet falls back to a blank line instead of inventing a value.
 */
export function visitReport(state, today) {
  if (!state) return null;
  const from30 = addDays(today, -29);
  const from90 = addDays(today, -89);
  const logs = Object.values(state.dailyLogs || {}).filter(log => log.date >= from30 && log.date <= today);

  const symptomCounts = new Map();
  const triggerCounts = new Map();
  let interdose = 0;
  for (const log of logs) {
    for (const tag of checkInLabels(state, log).symptoms) symptomCounts.set(tag.label, (symptomCounts.get(tag.label) || 0) + 1);
    for (const id of log.triggerIds || []) triggerCounts.set(id, (triggerCounts.get(id) || 0) + 1);
    interdose += (log.interdose || []).length;
  }
  const topSymptoms = [...symptomCounts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3)
    .map(([label, count]) => `${label} (${plural(count, 'day')})`);
  const triggers = CONTEXT_TRIGGERS.filter(trigger => triggerCounts.has(trigger.id))
    .map(trigger => `${trigger.label} (${plural(triggerCounts.get(trigger.id), 'day')})`);

  const restPoints = state.events.filter(event => event.kind === 'hold' && event.date >= from90 && event.date <= today)
    .map(event => `${prettyDate(event.date)} · ${event.isOpenEnded ? 'open-ended' : plural(event.lengthDays, 'day')}`);
  const lastCut = recordedReductionDates({ ...state, events: state.events.filter(event => event.date <= today) }).at(-1);
  const rough = Object.entries(state.journal || {}).filter(([date, entry]) =>
    date >= from30 && date <= today && entry.weather === 'stormy').length;
  const windows = logs.filter(log => log.window === true).length;
  const sleepNotes = logs.filter(log => (log.triggerIds || []).includes('poor-sleep') && log.note).slice(-3)
    .map(log => `${prettyDate(log.date)}: ${log.note}`);
  const lastSpike = logs.flatMap(log => (log.interdose || []).map(spike => ({ ...spike, date: log.date }))).at(-1);

  return {
    medication: state.medication,
    dose: state.baselineRecorded === false || state.doseSchedule?.includes('as needed') ? null : fmtDose(currentDose(state, today)),
    pace: state.routePlanned && !state.pausedSince ? paceSentence(state, state.strategy) : null,
    lastChange: lastCut ? prettyDate(lastCut) : null,
    doses30: describeDoses(doseWindow(state, from30, today)),
    doses90: describeDoses(doseWindow(state, from90, today)),
    restPoints: restPoints.length ? restPoints : null,
    topSymptoms: topSymptoms.length ? topSymptoms : null,
    triggers: triggers.length ? triggers : null,
    sleepNotes: sleepNotes.length ? sleepNotes : null,
    interdose: interdose ? `${plural(interdose, 'between-dose rise')} logged${lastSpike
      ? `, most recently ${prettyDate(lastSpike.date)} at ${formatClockTime(lastSpike.time, state.timeFormat)}` : ''}` : null,
    days: logs.length || rough || windows ? `${plural(logs.length, 'check-in')} · ${plural(rough, 'stormy day')} · ${plural(windows, 'steadier window')}` : null,
  };
}
