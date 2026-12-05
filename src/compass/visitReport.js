import { addDays, currentDose, fmtDose, paceSentence, prettyDate, recordedReductionDates } from './model.js';
import { checkInLabels, CONTEXT_TRIGGERS } from './dailyCheckIn.js';
import { formatClockTime } from './journalDisplay.js';

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function doseHistory(state, from, to) {
  const key = name => name?.trim().toLowerCase();
  const byDay = new Map();
  for (const entry of state.doseLog || []) {
    if (entry.actual == null || entry.date < from || entry.date > to || key(entry.medication) !== key(state.medication)) continue;
    const day = byDay.get(entry.date) ?? { date: entry.date, total: 0, entries: 0 };
    day.total += entry.actual;
    day.entries++;
    byDay.set(entry.date, day);
  }
  return [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function describeDoses(history) {
  if (!history.length) return null;
  const amounts = history.map(day => day.total);
  const low = fmtDose(Math.min(...amounts));
  const high = fmtDose(Math.max(...amounts));
  return `${plural(history.length, 'day')} logged · recorded daily total ${low === high ? low : `${low}–${high}`}`;
}

/**
 * Everything the Prescriber Discussion Worksheet can fill in from this
 * device's record. Every field is null when nothing was logged, so the
 * sheet falls back to a blank line instead of inventing a value.
 */
export function visitReport(state, today) {
  if (!state) return null;
  const from30 = addDays(today, -29);
  const from90 = addDays(today, -89);
  const logs = Object.values(state.dailyLogs || {}).filter(log => log.date >= from30 && log.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const doses90 = doseHistory(state, from90, today);
  const doses30 = doses90.filter(day => day.date >= from30);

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
  const lastSpike = logs.flatMap(log => [...(log.interdose || [])].sort((a, b) => a.time.localeCompare(b.time))
    .map(spike => ({ ...spike, date: log.date }))).at(-1);

  return {
    medication: state.medication,
    dose: state.baselineRecorded === false || state.doseSchedule?.includes('as needed') ? null : fmtDose(currentDose(state, today)),
    pace: state.routePlanned && !state.pausedSince ? paceSentence(state, state.strategy) : null,
    lastChange: lastCut ? prettyDate(lastCut) : null,
    doses30: describeDoses(doses30),
    doses90: describeDoses(doses90),
    doseHistory: { 30: doses30, 90: doses90 },
    restPoints: restPoints.length ? restPoints : null,
    topSymptoms: topSymptoms.length ? topSymptoms : null,
    triggers: triggers.length ? triggers : null,
    sleepNotes: sleepNotes.length ? sleepNotes : null,
    interdose: interdose ? `${plural(interdose, 'between-dose rise')} logged${lastSpike
      ? `, most recently ${prettyDate(lastSpike.date)} at ${formatClockTime(lastSpike.time, state.timeFormat)}` : ''}` : null,
    days: logs.length || rough || windows ? `${plural(logs.length, 'check-in')} · ${plural(rough, 'stormy day')} · ${plural(windows, 'steadier window')}` : null,
  };
}
