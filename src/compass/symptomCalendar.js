import { toISO } from './model.js';

export const calendarDate = date => new Date(`${date}T12:00:00`);

export function calendarMonth(month, logs) {
  const [year, number] = month.split('-').map(Number);
  const first = new Date(year, number - 1, 1, 12);
  const length = new Date(year, number, 0, 12).getDate();
  const dates = Array.from({ length }, (_, day) => toISO(new Date(year, number - 1, day + 1, 12)));
  const symptomIds = new Set(dates.flatMap(date => logs[date]?.symptomIds || []));
  return { first, dates, symptomIds };
}

export function symptomMarkers(symptoms) {
  return { dots: symptoms.slice(0, 4), overflow: Math.max(0, symptoms.length - 4) };
}
