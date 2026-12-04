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
  return log.symptomIds.length + log.prnMedEntries.length + log.activityIds.length + Number(Boolean(log.note)) + Number(log.window === true);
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
