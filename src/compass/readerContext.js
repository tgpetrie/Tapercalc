import { useEffect, useState } from 'react';
import { activeHold, currentDose, todayISO } from './model.js';

/**
 * Who is reading and where they are. A quiet, local-only preference: it orders
 * a few "For where you are" rows above the Library index and never hides a guide.
 */
export const READER_ROLES = [
  { id: 'self', label: 'Tapering myself', short: 'Myself' },
  { id: 'support', label: 'Supporting someone', short: 'Someone I support' },
  { id: 'clinician', label: 'Prescriber / clinician', short: 'Clinician' },
];
export const READER_STAGES = [
  { id: 'planning', label: 'Just planning', short: 'Just planning' },
  { id: 'tapering', label: 'Mid-taper', short: 'Active taper' },
  { id: 'holding', label: 'Rough patch / holding', short: 'Rough patch / holding' },
  { id: 'after', label: 'After zero', short: 'After zero' },
];
export const AUTO_STAGE = 'auto';
const ROLE_IDS = READER_ROLES.map(role => role.id);
const STAGE_IDS = [AUTO_STAGE, ...READER_STAGES.map(stage => stage.id)];
const KEY = 'compass.reader.v1';
const EVENT = 'compass-reader-change';
export const DEFAULT_READER = { role: 'self', stage: AUTO_STAGE };

export function loadReader() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    return {
      role: ROLE_IDS.includes(saved?.role) ? saved.role : DEFAULT_READER.role,
      stage: STAGE_IDS.includes(saved?.stage) ? saved.stage : DEFAULT_READER.stage,
    };
  } catch {
    return { ...DEFAULT_READER };
  }
}

export function saveReader(reader) {
  try { localStorage.setItem(KEY, JSON.stringify(reader)); } catch { /* private mode: keep it for this visit */ }
  window.dispatchEvent(new Event(EVENT));
}

/** True once the person has picked anything other than the defaults. */
export function readerChosen(reader) {
  return reader.role !== DEFAULT_READER.role || reader.stage !== DEFAULT_READER.stage;
}

/** The stage a local record suggests: planning, cutting, holding or after zero. */
export function routeStage(state, today = todayISO()) {
  if (!state?.events?.length) return 'planning';
  if (currentDose(state, today) <= 0) return 'after';
  if (activeHold(state, today) || state.journal?.[today]?.weather === 'stormy') return 'holding';
  const cutSoFar = state.events.some((event, index) => index > 0 && event.kind === 'cut' && event.date <= today);
  return cutSoFar || state.routePlanned ? 'tapering' : 'planning';
}

export function effectiveStage(reader, state, today) {
  return reader.stage === AUTO_STAGE ? routeStage(state, today) : reader.stage;
}

export function readerSummary(reader, state, today) {
  const role = READER_ROLES.find(option => option.id === reader.role) || READER_ROLES[0];
  const stage = READER_STAGES.find(option => option.id === effectiveStage(reader, state, today));
  return `${role.short} · ${stage.short}`;
}

// Three starting points per role and stage, in reading order.
const PICKS = {
  self: {
    planning: ['descent', 'prescriber', 'how-compass-calculates'],
    tapering: ['waves', 'liquid-supplies', 'behavioral-tools'],
    holding: ['symptom-exercises', 'waves', 'nervous-system'],
    after: ['persistent-symptoms', 'behavioral-tools', 'people'],
  },
  support: {
    planning: ['caregivers', 'descent', 'prescriber'],
    tapering: ['caregivers', 'waves', 'behavioral-tools'],
    holding: ['caregivers', 'symptom-exercises', 'nervous-system'],
    after: ['caregivers', 'persistent-symptoms', 'people'],
  },
  clinician: {
    planning: ['guide-nice-ng215', 'guide-asam-benzodiazepine', 'equivalents'],
    tapering: ['guide-maudsley-hyperbolic', 'how-compass-calculates', 'liquid-supplies'],
    holding: ['waves', 'guide-ashton-manual', 'interactions'],
    after: ['persistent-symptoms', 'guide-nice-ng215', 'people'],
  },
};
const FALLBACK = ['descent', 'waves', 'prescriber', 'behavioral-tools'];

/** Guide ids for the "For where you are" rows; `available` limits them to pages that exist here. */
export function readerPicks(reader, state, today, available = null, count = 3) {
  const stage = effectiveStage(reader, state, today);
  const wanted = [...(PICKS[reader.role] || PICKS.self)[stage], ...FALLBACK];
  const usable = available ? wanted.filter(id => available.includes(id)) : wanted;
  return [...new Set(usable)].slice(0, count);
}

export function useReader() {
  const [reader, setReader] = useState(loadReader);
  useEffect(() => {
    const sync = () => setReader(loadReader());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return [reader, next => { setReader(next); saveReader(next); }];
}
