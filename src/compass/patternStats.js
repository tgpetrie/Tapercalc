import { activeHold, addDays, daysBetween, recordedReductionDates, todayISO } from './model.js';
import { checkInLabels } from './dailyCheckIn.js';

export const TIMING_BUCKETS = [
  { label: 'Days 0–2', phrase: '0–2 days after a recorded cut' },
  { label: 'Days 3–7', phrase: '3–7 days after a recorded cut' },
  { label: 'Days 8–14', phrase: '8–14 days after a recorded cut' },
  { label: 'Day 15+ / Stable', phrase: '15 or more days after a cut or without a prior recorded cut' },
];

export function timingBucket(days) {
  if (days == null || days >= 15) return 3;
  if (days <= 2) return 0;
  if (days <= 7) return 1;
  return 2;
}

const rank = map => [...map.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
const tally = (map, id, label) => {
  map.set(id, { label, count: (map.get(id)?.count || 0) + 1 });
};

export function summarizeCheckIns(state, windowDays = 30, today = todayISO()) {
  const start = windowDays ? addDays(today, 1 - windowDays) : '';
  const logs = Object.values(state.dailyLogs || {}).filter(log => log.date >= start && log.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const cuts = recordedReductionDates(state);
  const symptomCounts = new Map();
  const medications = new Map();
  const steadyActivities = new Map();
  const urgent = [];
  const phases = { cutting: { days: 0, symptomDays: 0 }, resting: { days: 0, symptomDays: 0 } };
  const prnTiming = { near: { days: 0, logged: 0 }, other: { days: 0, logged: 0 } };
  let prnDays = 0;

  for (const log of logs) {
    const lastCut = cuts.findLast(date => date <= log.date);
    const days = lastCut ? daysBetween(lastCut, log.date) : null;
    const bucket = timingBucket(days);
    const rest = Boolean(activeHold(state, log.date));
    const phase = rest ? phases.resting : bucket < 3 ? phases.cutting : null;
    const labels = checkInLabels(state, log);
    if (phase) {
      phase.days++;
      if (labels.symptoms.length) phase.symptomDays++;
    }

    for (const tag of labels.symptoms) {
      const counts = symptomCounts.get(tag.id) || { label: tag.label, count: 0, timing: [0, 0, 0, 0] };
      counts.count++;
      counts.timing[bucket]++;
      symptomCounts.set(tag.id, counts);
      if (tag.isUrgent) urgent.push({ date: log.date, label: tag.label });
    }

    const timing = days != null && days <= 7 ? prnTiming.near : prnTiming.other;
    timing.days++;
    if (labels.medications.length) {
      prnDays++;
      timing.logged++;
      for (const med of labels.medications) tally(medications, med.catalogId, med.label);
    }
    if (rest || bucket === 3) {
      for (const activity of labels.activities) tally(steadyActivities, activity.id, activity.label);
    }
  }

  const symptoms = rank(symptomCounts).map(symptom => ({
    ...symptom, percent: Math.round(symptom.count * 100 / logs.length),
    peaks: TIMING_BUCKETS.filter((_, index) => symptom.timing[index] === Math.max(...symptom.timing)),
  }));
  return { trackedDays: logs.length, symptoms, urgent, phases, prnDays, prnTiming,
    medications: rank(medications), steadyActivities: rank(steadyActivities) };
}

export function peakTiming(symptom) {
  return symptom.peaks.length === 1 ? symptom.peaks[0].phrase
    : `Tie across ${symptom.peaks.map(bucket => bucket.label).join(', ')}`;
}
