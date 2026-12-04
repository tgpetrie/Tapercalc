export const SYMPTOM_SWATCHES = [
  ['Terracotta', '#B5653A'], ['Sage', '#5E7A61'], ['Denim', '#4E677D'],
  ['Ochre', '#8C6226'], ['Plum', '#7A6A82'], ['Taupe', '#8A7E72'],
];

export const SENSORY_STARTERS = [
  { id: 'vision', label: 'Vision / light sensitivity', colorHex: '#4E677D', isUrgent: false, isCustom: false },
  { id: 'agoraphobia', label: 'Agoraphobia / overwhelm leaving home', colorHex: '#7A6A82', isUrgent: false, isCustom: false },
];

export const CORE_SYMPTOMS = [
  ['si', 'Suicidal thoughts (SI)', '#8F322C', true],
  ['panic', 'Extreme anxiety / panic', '#B5653A'],
  ['gut', 'Nausea / gut flare', '#5E7A61'],
  ['sleep', 'Insomnia / poor sleep', '#4E677D'],
  ['sensory', 'Dizziness / sensory overload', '#8C6226'],
  ['fog', 'Brain fog / detachment', '#7A6A82'],
  ['tension', 'Headache / muscle tension', '#8A7E72'],
].map(([id, label, colorHex, isUrgent = false]) => ({ id, label, colorHex, isUrgent, isCustom: false })).concat(SENSORY_STARTERS);

export const STARTER_ACTIVITIES = [
  ['walk', 'Short walk'], ['quiet', 'Quiet / low stimulation'], ['good-sleep', 'Good sleep'],
  ['grounding', 'Breathing / grounding'], ['therapy', 'Therapy / CBT'],
].map(([id, label]) => ({ id, label, type: 'activity', isCustom: false }));

export const WINDOW_LABEL = 'Window (steadier day)';

/** Optional context that can make a day harder for reasons other than the taper. */
export const CONTEXT_TRIGGERS = [
  ['poor-sleep', 'Poor Sleep'], ['caffeine', 'Caffeine'], ['high-stress', 'High Stress'],
  ['alcohol', 'Alcohol'], ['new-med', 'New Med / Supplement'], ['illness', 'Illness'],
].map(([id, label]) => ({ id, label }));

export const DOSE_SLOT_LABELS = { morning: 'Morning', midday: 'Afternoon', evening: 'Evening', bedtime: 'Bedtime' };

export function triggerLabels(log) {
  const ids = log?.triggerIds || [];
  return CONTEXT_TRIGGERS.filter(trigger => ids.includes(trigger.id)).map(trigger => trigger.label);
}

export function toggleCheckInTrigger(state, date, id, updatedAt) {
  if (!CONTEXT_TRIGGERS.some(trigger => trigger.id === id)) return state;
  return updateCheckIn(state, date, log => {
    const ids = log.triggerIds || [];
    return { ...log, triggerIds: ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id] };
  }, updatedAt);
}

/** Check off (or un-check) one of the day's scheduled doses, keeping the time it was marked. */
export function toggleDoseTaken(state, date, slot, time, updatedAt) {
  if (!DOSE_SLOT_LABELS[slot]) return state;
  return updateCheckIn(state, date, log => {
    const taken = { ...(log.dosesTaken || {}) };
    if (taken[slot]) delete taken[slot];
    else taken[slot] = time;
    return { ...log, dosesTaken: taken };
  }, updatedAt);
}

/** Record that symptoms rose between doses, and which dose it followed. */
export function addInterdoseSpike(state, date, { time, after }, updatedAt) {
  return updateCheckIn(state, date, log => ({ ...log, interdose: [...(log.interdose || []), { time, after: after || '' }] }), updatedAt);
}

export function removeInterdoseSpike(state, date, index, updatedAt) {
  return updateCheckIn(state, date, log => ({ ...log, interdose: (log.interdose || []).filter((_, item) => item !== index) }), updatedAt);
}

export const INTENSITIES = ['mild', 'moderate', 'severe'];

export function checkInCatalogs(state) {
  const existing = state.symptomCatalog;
  const missing = existing ? SENSORY_STARTERS.filter(starter => !existing.some(tag => tag.id === starter.id)) : [];
  return {
    symptomCatalog: existing ? missing.length ? [...existing, ...missing] : existing : CORE_SYMPTOMS,
    dailySupportCatalog: state.dailySupportCatalog ?? STARTER_ACTIVITIES,
    dailyLogs: state.dailyLogs ?? {},
  };
}

export function checkInFor(state, date) {
  return state.dailyLogs?.[date] || { date, symptomIds: [], prnMedEntries: [], activityIds: [], note: '', intensity: '' };
}

export function checkInCount(log) {
  return log.symptomIds.length + log.prnMedEntries.length + log.activityIds.length + Number(Boolean(log.note)) + Number(log.window === true) +
    (log.triggerIds?.length || 0);
}

export function updateCheckIn(state, date, change, updatedAt) {
  const logs = state.dailyLogs || {};
  return { ...state, dailyLogs: { ...logs, [date]: { ...change(checkInFor(state, date)), date, updatedAt } } };
}

export function toggleCheckInWindow(state, date, updatedAt) {
  return updateCheckIn(state, date, log => ({ ...log, window: log.window !== true }), updatedAt);
}

export function saveCheckInTag(state, { kind, id, label, colorHex, type }) {
  const name = label.trim();
  if (!name) return state;
  const catalogs = checkInCatalogs(state);
  const key = kind === 'symptom' ? 'symptomCatalog' : 'dailySupportCatalog';
  const catalog = catalogs[key];
  const previous = catalog.find(entry => entry.id === id);
  if (previous && kind === 'symptom') return state;
  if (kind !== 'symptom' && !['activity', 'prn_med'].includes(type)) return state;
  if (kind === 'symptom' && !SYMPTOM_SWATCHES.some(([, color]) => color === colorHex)) return state;
  if (catalog.some(entry => entry.id !== id && entry.type === type && entry.label.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    return state;
  }
  const next = kind === 'symptom'
    ? { id, label: name, colorHex, isUrgent: false, isCustom: true }
    : { ...previous, id, label: name, type, isCustom: previous?.isCustom ?? true };
  return { ...state, [key]: previous ? catalog.map(entry => entry.id === id ? next : entry) : [...catalog, next] };
}

export function changeCheckInTag(state, kind, id, action) {
  const { symptomCatalog, dailySupportCatalog, dailyLogs } = checkInCatalogs(state);
  const key = kind === 'symptom' ? 'symptomCatalog' : 'dailySupportCatalog';
  const catalog = kind === 'symptom' ? symptomCatalog : dailySupportCatalog;
  const entry = catalog.find(tag => tag.id === id);
  if (!entry || (kind === 'symptom' && !entry.isCustom)) return state;
  if (action === 'delete') {
    if (!entry.isCustom || Object.values(dailyLogs).some(log => log.symptomIds.includes(id) ||
      log.activityIds.includes(id) || log.prnMedEntries.some(med => med.catalogId === id))) return state;
    return { ...state, [key]: catalog.filter(tag => tag.id !== id) };
  }
  return { ...state, [key]: catalog.map(tag => tag.id === id ? { ...tag, archived: action === 'archive' } : tag) };
}

export function toggleCheckInTag(state, date, kind, id, updatedAt) {
  const catalogs = checkInCatalogs(state);
  const isSymptom = kind === 'symptom';
  const tag = (isSymptom ? catalogs.symptomCatalog : catalogs.dailySupportCatalog)
    .find(item => item.id === id && (isSymptom || item.type === kind));
  if (!tag) return state;
  return updateCheckIn(state, date, log => {
    if (kind === 'prn_med') {
      const saved = log.prnMedEntries.some(item => item.catalogId === id);
      return { ...log, prnMedEntries: saved ? log.prnMedEntries.filter(item => item.catalogId !== id)
        : [...log.prnMedEntries, { catalogId: id, label: tag.label }] };
    }
    const field = isSymptom ? 'symptomIds' : 'activityIds';
    const ids = log[field].includes(id) ? log[field].filter(item => item !== id) : [...log[field], id];
    return { ...log, [field]: ids, ...(isSymptom && !ids.length ? { intensity: '' } : {}) };
  }, updatedAt);
}

export function checkInLabels(state, log) {
  const { symptomCatalog, dailySupportCatalog } = checkInCatalogs(state);
  const symptoms = new Set(log.symptomIds);
  const activities = new Set(log.activityIds);
  return {
    symptoms: symptomCatalog.filter(tag => symptoms.has(tag.id)),
    activities: dailySupportCatalog.filter(tag => activities.has(tag.id)),
    medications: log.prnMedEntries,
  };
}

export function urgentCheckInSymptoms(state, log) {
  return checkInLabels(state, log).symptoms.filter(tag => tag.isUrgent);
}

const INTENSITY_SCORE = { mild: 1, moderate: 2, severe: 3 };
const WEATHER_SCORE = { clear: 0, unsettled: 1, foggy: 2, stormy: 3 };
export const SEVERITY_WORDS = ['steady', 'mild', 'moderate', 'severe'];

/**
 * A 0–3 symptom score for each recorded day: the logged intensity (or mild
 * when symptoms were tagged without one), raised by a harder day's weather.
 * Used only to draw the overlay that shows lag between a cut and a wave.
 */
export function symptomSeverityByDate(state, from, to) {
  const dates = new Set([...Object.keys(state.dailyLogs || {}), ...Object.keys(state.journal || {})]);
  const days = {};
  for (const date of dates) {
    if (date < from || date > to) continue;
    const log = state.dailyLogs?.[date];
    const symptomScore = log?.symptomIds?.length ? INTENSITY_SCORE[log.intensity] || 1 : 0;
    const weatherScore = WEATHER_SCORE[state.journal?.[date]?.weather] || 0;
    const score = log?.window === true ? 0 : Math.max(symptomScore, weatherScore);
    if (!log && !state.journal?.[date]?.weather) continue;
    days[date] = { score, triggers: triggerLabels(log) };
  }
  return days;
}
