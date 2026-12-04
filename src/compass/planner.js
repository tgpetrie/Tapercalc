import { projectRoute } from './route.js';

export const PREVIEW_DAYS = 364;
export const PREVIEW_REST_DAYS = 14;
export const PACE_EXAMPLES = [
  { label: 'Gentler (5% / 4 wks)', percent: 5, days: 28 },
  { label: 'Steady (10% / 2 wks)', percent: 10, days: 14 },
];

export function validDraftEndpoint(value) {
  if (value === null) return true;
  const units = Number(value) * 1000;
  return units >= 1 && Math.abs(units - Math.round(units)) < 1e-7;
}

export function draftProjection(start, strategy, date, previewRest = false) {
  if (!(start > strategy.targetDose) || strategy.targetDose < 0 || !Number.isFinite(start)
    || !date || !Number.isFinite(Date.parse(date))) return null;
  const draft = previewRest ? { ...strategy, initialHoldDays: (strategy.initialHoldDays || 0) + PREVIEW_REST_DAYS } : strategy;
  return projectRoute(start, draft, date, null, { decimals: 3, allowUnresolvedEndpoint: true });
}

/** Stable weekly coordinates let the SVG interpolate without rescaling the time axis. */
export function draftTerrain(start, startDate, steps) {
  const startTime = Date.parse(startDate);
  const scaled = steps.map(step => ({ day: (Date.parse(step.date) - startTime) / 86400000, dose: step.dose }));
  let index = 0;
  let dose = start;
  const points = [];
  for (let week = 0; week <= PREVIEW_DAYS / 7; week++) {
    while (index < scaled.length && scaled[index].day <= week * 7) dose = scaled[index++].dose;
    points.push([week * 7, dose / start]);
  }
  return points;
}
