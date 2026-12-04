import { addDays, daysBetween } from './model.js';

export const ELEVATION_WIDTH = 360;
export const ELEVATION_HEIGHT = 86;
const LEFT = 12;
const RIGHT = ELEVATION_WIDTH - 12;
const SEAM = 236;
const GROUND = 66;
const RELIEF = 47;

const restEnd = hold => hold.endsOn ||
  (hold.isOpenEnded ? null : addDays(hold.date, hold.lengthDays || 0));

export function settledRestDays(events, today) {
  const settled = new Set();
  events.forEach((event, index) => {
    if (event.kind !== 'hold') return;
    const date = addDays(event.date, 1);
    const end = restEnd(event);
    if (date > today || (end && end < date)) return;
    const doseChanged = events.slice(index + 1).some(next =>
      next.kind !== 'hold' && next.date >= event.date && next.date <= date && next.dose !== event.dose);
    if (!doseChanged) settled.add(date);
  });
  return settled;
}

function routeLine(points) {
  return points.reduce((path, [x, y], index) => `${path}${index ? ' H' : 'M'}${x}${index ? ' V' : ' '}${y}`, '');
}

export function buildElevation({ startDate, today, events = [], steps = [], openEnded = false, baselineRecorded = true }) {
  const recorded = baselineRecorded ? events.filter(event =>
    event.date >= startDate && event.date <= today && Number.isFinite(event.dose)) : [];
  const changes = recorded.filter(event => event.kind !== 'hold').sort((a, b) => a.date.localeCompare(b.date));
  const projected = !openEnded && changes.length ? steps.filter(step =>
    step.date >= today && Number.isFinite(step.dose)).sort((a, b) => a.date.localeCompare(b.date)) : [];
  const holds = events.filter(event => event.kind === 'hold' && event.date >= startDate && event.date <= today);
  const maxDose = Math.max(1e-9, ...changes.map(event => event.dose));
  const yFor = dose => changes.length ? GROUND - RELIEF * Math.min(1, Math.max(0, dose) / maxDose) : 43;
  const todayX = projected.length || openEnded ? SEAM : RIGHT;
  const pastDays = Math.max(1, daysBetween(startDate, today));
  const pastX = date => LEFT + (todayX - LEFT) * Math.min(1, Math.max(0, daysBetween(startDate, date) / pastDays));
  const duration = projected.length ? Math.max(1, daysBetween(today, projected.at(-1).date)) : 1;
  const futureX = date => todayX + (RIGHT - todayX) * Math.min(1, Math.max(0, daysBetween(today, date) / duration));
  const todayY = yFor(changes.at(-1)?.dose);
  const sameDay = startDate >= today;
  const pastPoints = [
    [LEFT, sameDay ? todayY : yFor(changes[0]?.dose)],
    ...(sameDay ? [] : changes.slice(1).map(event => [pastX(event.date), yFor(event.dose)])),
    [todayX, todayY],
  ];
  const futurePoints = [
    [todayX, todayY],
    ...projected.map(step => [futureX(step.date), yFor(step.dose)]),
  ];
  const fadeEnd = Math.min(RIGHT, todayX + 56);
  const future = openEnded ? `M${todayX} ${todayY} H${fadeEnd}`
    : projected.length ? routeLine([...futurePoints, [RIGHT, futurePoints.at(-1)[1]]]) : '';
  const rests = holds.map(hold => {
    const x = pastX(hold.date);
    const end = restEnd(hold);
    const endX = end && end < today ? pastX(end)
      : end && projected.length ? futureX(end) : todayX;
    const y = yFor(Math.min(maxDose, Number.isFinite(hold.dose) ? hold.dose : changes.at(-1)?.dose));
    return { x, y, width: Math.max(4, endX - x) };
  });
  const firstDate = startDate < today ? startDate : today;
  const todayOffset = daysBetween(firstDate, today);
  const lastOffset = projected.length ? daysBetween(firstDate, projected.at(-1).date) : todayOffset;
  const referenceDose = changes[0]?.dose;

  function offsetAtX(x) {
    const offset = x <= todayX
      ? (x - LEFT) / (todayX - LEFT) * todayOffset
      : todayOffset + (x - todayX) / Math.max(1, RIGHT - todayX) * (lastOffset - todayOffset);
    return Math.round(Math.min(lastOffset, Math.max(0, offset)));
  }

  function pointAtOffset(offset) {
    const date = addDays(firstDate, offset);
    const projectedPoint = offset > todayOffset;
    let dose = projectedPoint ? changes.at(-1)?.dose : undefined;
    for (const step of projectedPoint ? projected : changes) {
      if (step.date > date) break;
      dose = step.dose;
    }
    const x = projectedPoint ? futureX(date) : date === today ? todayX : pastX(date);
    return { date, dose, projected: projectedPoint, x, y: dose === undefined ? todayY : yFor(dose) };
  }

  const xForDate = date => date >= today ? (date === today ? todayX : futureX(date)) : pastX(date);

  return {
    past: routeLine(pastPoints), future, todayX, todayY, fadeEnd, rests, xForDate,
    todayOffset, lastOffset, referenceDose, offsetAtX, pointAtOffset,
  };
}
