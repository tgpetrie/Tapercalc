/**
 * Sample routes for "Look around". Each one is a realistic, mid-taper record
 * built relative to today, so the route always reads as lived-in: past steps
 * in ink, a past Rest Point, and the road ahead in pencil.
 *
 * These are illustrations, not recommendations. The paces sit inside the
 * published ranges Compass already cites (about 10% of the current dose every
 * 3–4 weeks), and every sample says plainly that it is a sample.
 */

import { addDays } from './model.js';

const DIAZEPAM_FORM = { type: 'hybrid', strength: 2, scoring: 0.5, concentration: 1, syringeSize: 1, graduation: 0.01, verified: true };
const ESCITALOPRAM_FORM = { type: 'hybrid', strength: 5, scoring: 1, concentration: 1, syringeSize: 5, graduation: 0.1, verified: true };

/**
 * Doses walked so far. `gap` is the days since the previous change;
 * `rest` adds a planned Rest Point of that many days after the step.
 */
const DIAZEPAM_STEPS = [
  { dose: 18.73, gap: 21 }, { dose: 16.86, gap: 21 }, { dose: 15.17, gap: 21 }, { dose: 13.65, gap: 21, rest: 28 },
  { dose: 12.29, gap: 49 }, { dose: 11.06, gap: 21 }, { dose: 9.95, gap: 21 }, { dose: 8.96, gap: 21 },
  { dose: 8.06, gap: 28 }, { dose: 7.26, gap: 28 }, { dose: 6.53, gap: 28 }, { dose: 5.88, gap: 28 },
  { dose: 5.29, gap: 28 }, { dose: 4.76, gap: 28 }, { dose: 4.28, gap: 28 },
];

const ESCITALOPRAM_STEPS = [
  { dose: 18, gap: 28 }, { dose: 16.2, gap: 28 }, { dose: 14.6, gap: 28, rest: 28 }, { dose: 13.1, gap: 56 },
  { dose: 11.8, gap: 28 }, { dose: 10.6, gap: 28 }, { dose: 9.6, gap: 28 }, { dose: 8.6, gap: 28 },
  { dose: 7.8, gap: 28 }, { dose: 7, gap: 28 },
];

export const SAMPLE_ROUTES = [
  {
    id: 'ssri',
    label: 'SSRI tablet + liquid',
    summary: 'Escitalopram, 20 mg down to 7 mg with 5 mg tablets and a 1 mg/mL liquid.',
    medication: 'Escitalopram', drugClass: 'antidepressant', start: 20, steps: ESCITALOPRAM_STEPS, sinceLastStep: 11,
    strategy: { shape: 'percent', percent: 10, intervalDays: 28, targetDose: 0, minStepFloor: 0.1, formulation: ESCITALOPRAM_FORM },
  },
  {
    id: 'benzo',
    label: 'Benzo hyperbolic',
    summary: 'Diazepam, 20 mg down to 4.28 mg, about 10% of the current dose at each step.',
    medication: 'Diazepam', drugClass: 'benzodiazepine', start: 20, steps: DIAZEPAM_STEPS, sinceLastStep: 9,
    strategy: { shape: 'percent', percent: 10, intervalDays: 28, targetDose: 0, minStepFloor: 0.1, formulation: DIAZEPAM_FORM },
  },
  {
    id: 'hold',
    label: 'Rough-week hold',
    summary: 'Diazepam at 4.28 mg, holding for two weeks after a rough stretch.',
    medication: 'Diazepam', drugClass: 'benzodiazepine', start: 20, steps: DIAZEPAM_STEPS, sinceLastStep: 12,
    hold: { daysAgo: 4, lengthDays: 14, note: 'Rough week. Holding at 4.28 mg until things settle.' },
    strategy: { shape: 'percent', percent: 10, intervalDays: 28, targetDose: 0, minStepFloor: 0.1, formulation: DIAZEPAM_FORM },
  },
];

export const DEFAULT_SAMPLE = 'benzo';
export const sampleRoute = id => SAMPLE_ROUTES.find(route => route.id === id) || SAMPLE_ROUTES.find(route => route.id === DEFAULT_SAMPLE);

/** Deterministic 0–1 value for a day, so samples look the same on every visit. */
const noise = day => ((day * 2654435761) % 97) / 97;

export function buildSample(id, today) {
  const route = sampleRoute(id);
  const walked = route.steps.reduce((days, step) => days + step.gap, 0) + route.sinceLastStep;
  const startDate = addDays(today, -walked);
  const events = [{ day: 1, date: startDate, dose: route.start, kind: 'start', note: `Set out at ${route.start} mg.` }];
  let day = 1;
  for (const step of route.steps) {
    day += step.gap;
    events.push({ day, date: addDays(startDate, day - 1), dose: step.dose, kind: 'step' });
    if (step.rest) {
      events.push({ day: day + 21, date: addDays(startDate, day + 20), dose: step.dose, kind: 'hold', lengthDays: step.rest,
        note: 'A planned Rest Point to let things settle.' });
    }
  }
  const last = events.findLast(event => event.kind === 'step');
  const roughFrom = route.hold ? walked - route.hold.daysAgo - 2 : Infinity;
  if (route.hold) {
    const date = addDays(today, -route.hold.daysAgo);
    events.push({ day: walked - route.hold.daysAgo + 1, date, dose: last.dose, kind: 'hold',
      lengthDays: route.hold.lengthDays, note: route.hold.note, daysSinceLastReduction: route.sinceLastStep - route.hold.daysAgo });
  }

  // Journal: most days marked, honest weather, one quiet gap. A gap is not a verdict.
  const journal = {};
  for (let d = 1; d < walked + 1; d++) {
    if (d >= 96 && d <= 101) continue;
    const r = noise(d);
    const sinceCut = events.filter(event => event.kind === 'step' && event.day <= d).map(event => d - event.day).at(-1) ?? 99;
    let weather = null;
    if (d >= roughFrom) weather = r < 0.5 ? 'stormy' : 'foggy';
    else if (sinceCut >= 4 && sinceCut <= 9) weather = r < 0.45 ? 'unsettled' : r < 0.6 ? 'foggy' : 'clear';
    else if (r < 0.55) weather = 'clear';
    else if (r < 0.75) weather = 'unsettled';
    journal[addDays(startDate, d - 1)] = { marked: true, ...(weather ? { weather } : {}) };
  }
  journal[addDays(startDate, 102)] = { marked: true, note: 'Back. One day at a time.' };

  return {
    version: 1,
    medication: route.medication,
    drugClass: route.drugClass,
    unit: 'mg',
    startDate,
    events,
    journal,
    strategy: route.strategy,
    planAnchor: { date: last.date, dose: last.dose, medication: route.medication },
    routePlanned: true,
    doseSchedule: ['morning'],
    reminderHour: 20,
    theme: 'light',
    routeHistory: [],
    sample: true,
    sampleId: route.id,
  };
}
