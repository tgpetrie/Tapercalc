export const EMBLEMS = ['Compass Rose', 'Mountain Ridge', 'Fern Leaf', 'Teacup', 'Crescent Moon', 'Paper Boat'];
export const MOTTOS = ['Slow & Steady Cartographer', 'Professional Rest-Point Enthusiast', 'Micro-Cut Alchemist', 'One Day at a Time'];
export const DURATIONS = ['< 3 months', '3–12 months', '1–3 years', '3+ years'];
export const TRIGGERS = ['Caffeine', 'Poor sleep', 'Alcohol', 'Bright light / screens', 'High stress', 'Missed meals'];
export const CARE_TEAM = [
  ['prescriber', 'Prescriber'], ['pharmacy', 'Pharmacy / Compounding Pharmacy'], ['support', 'Trusted Support Person'],
];
export const DOSSIER_LIMITS = {
  alias: 80, motto: 120, prescriber: 120, pharmacy: 120, support: 120, earlyTells: 1600, groundingKit: 1600,
};
export const TRIGGER_LIMIT = 60;

export function cleanDossier(value = {}) {
  const fields = Object.fromEntries(Object.entries(DOSSIER_LIMITS).map(([key, limit]) =>
    [key, typeof value?.[key] === 'string' ? value[key].trim().slice(0, limit) : '']));
  const triggers = new Map();
  if (Array.isArray(value?.triggers)) {
    for (const trigger of value.triggers) {
      if (typeof trigger !== 'string') continue;
      const label = trigger.trim().slice(0, TRIGGER_LIMIT);
      const key = label.toLocaleLowerCase();
      if (label && !triggers.has(key)) triggers.set(key, label);
    }
  }
  const attempts = value?.attempts;
  return {
    ...fields,
    emblem: EMBLEMS.includes(value?.emblem) ? value.emblem : '',
    duration: DURATIONS.includes(value?.duration) ? value.duration : '',
    attempts: Number.isSafeInteger(attempts) && attempts >= 0 ? attempts : null,
    triggers: [...triggers.values()],
    includeCareTeam: value?.includeCareTeam === true,
  };
}

export function dossierStats(state, today) {
  const journal = Object.entries(state.journal || {}).filter(([date]) => date <= today);
  const checkIns = Object.entries(state.dailyLogs || {}).filter(([date]) => date <= today);
  const days = new Set([
    ...journal.filter(([, entry]) => entry.marked || entry.weather || entry.note).map(([date]) => date),
    ...checkIns.map(([date]) => date),
    ...(state.doseLog || []).filter(entry => entry.date <= today && entry.actual != null).map(entry => entry.date),
  ]);
  const hasNote = ([, entry]) => typeof entry.note === 'string' && entry.note.trim().length > 0;
  return [
    ['Days Logged', days.size],
    ['Rest Points', (state.events || []).filter(event => event.date <= today && event.kind === 'hold').length],
    ['Steady Windows', checkIns.filter(([, entry]) => entry.window === true).length],
    ['Notes Kept', journal.filter(hasNote).length + checkIns.filter(hasNote).length],
  ];
}
