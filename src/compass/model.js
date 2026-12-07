/**
 * Compass model — one object: the route through time.
 *
 * The past is an append-only list of events (ink).
 * The future is derived, every time, from the current dose + strategy (pencil).
 * The journal is the daily record: marks, weather, notes.
 *
 * Nothing in here ever says "failed", "missed", or "off track".
 */

import {
  projectRoute, normalizeStrategy, GENTLE_PACES, HORIZON_DAYS, routeIssue,
} from './route.js';
import { FORMULATION_REVIEW, isHybrid, isLiquid, measureDose, slotAmounts } from './measurement.js';
import { symptomLabels } from './safetyData.js';
import { CLINIC_QUESTIONS } from './clinicQuestions.js';
import { cleanDossier } from './dossier.js';
import { checkInCatalogs, checkInLabels } from './dailyCheckIn.js';
import { classify, isExcludedMedication, isExcludedTaperProfile, SCOPE_RECORD_ONLY, taperClassFor } from './drugClasses.js';
import { preferredTheme, THEMES } from './appearance.js';

export const DISCUSSION_DRAFT = 'PATIENT/CAREGIVER DISCUSSION DRAFT — NOT A PRESCRIPTION OR CLINICAL ORDER';

// ── Design dials ────────────────────────────────────────────────────────────
// The few numbers that define how Compass feels in the hand.
// Tune these before anything else.
export const DIALS = {
  WEATHER_WORDS: ['clear', 'unsettled', 'foggy', 'stormy'],
  STORMY_RUN_LENGTH: 3,          // consecutive stormy days before the one quiet sentence
  GAP_SENTENCE_AFTER_DAYS: 4,    // unmarked days before "Welcome back."
};

const STORAGE_KEY = 'compass.guest.v2';   // legacy guest record, read for migration
const MODE_KEY = 'compass.mode.v2';
const MS_DAY = 24 * 60 * 60 * 1000;

// ── Dates ───────────────────────────────────────────────────────────────────

export function toISO(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function todayISO() {
  return toISO(new Date());
}

export function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return toISO(new Date(y, m - 1, d + n));
}

export function daysBetween(isoA, isoB) {
  const [y1, m1, d1] = isoA.split('-').map(Number);
  const [y2, m2, d2] = isoB.split('-').map(Number);
  return Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / MS_DAY);
}

export function weekdayName(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long' });
}

export function prettyDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
}

/** Dates are seasons until they're close. */
export function seasonOf(iso) {
  const [y, m] = iso.split('-').map(Number);
  const season =
    m <= 2 || m === 12 ? 'winter'
    : m <= 5 ? 'spring'
    : m <= 8 ? 'summer'
    : 'autumn';
  const year = m === 12 ? y + 1 : y;
  return `${season} ${year}`;
}

export function fmtDose(mg) {
  if (mg == null) return '';
  const rounded = Math.round(mg * 1000) / 1000;
  return `${rounded} mg`;
}

// ── Seed: a lived-in demo route (214 days of ink) ──────────────────────────
// Replaced by the user's real record the moment they use the app.

function seedState() {
  const today = todayISO();
  const startDate = addDays(today, -213); // today is Day 214

  const events = [
    { day: 1,   dose: 10,  kind: 'start',  note: 'Set out at 10 mg.' },
    { day: 22,  dose: 9,   kind: 'step' },
    { day: 43,  dose: 8.1, kind: 'step' },
    { day: 62,  dose: 8.1, kind: 'hold', lengthDays: 21, note: 'Held three weeks to let things settle.' },
    { day: 83,  dose: 7.3, kind: 'step' },
    { day: 110, dose: 8,   kind: 'updose', note: 'Stepped back up to steady things.' },
    { day: 138, dose: 7.2, kind: 'step' },
    { day: 159, dose: 6.6, kind: 'step' },
    { day: 180, dose: 6,   kind: 'step' },
    { day: 207, dose: 6,   kind: 'hold', lengthDays: 14, note: 'Rest point before the next step.' },
  ].map(e => ({ ...e, date: addDays(startDate, e.day - 1) }));

  // Journal: most days marked, honest weather, one unremarked gap.
  const journal = {};
  for (let day = 1; day <= 213; day++) {
    if (day >= 96 && day <= 104) continue; // nine unmarked days. a gap, not a verdict.
    const date = addDays(startDate, day - 1);
    let weather = null;
    const r = ((day * 2654435761) % 97) / 97; // deterministic, no deps
    if (day >= 106 && day <= 118) {
      weather = r < 0.6 ? 'stormy' : 'foggy';          // the rough stretch after the updose
    } else if (day >= 84 && day <= 95) {
      weather = r < 0.5 ? 'foggy' : 'unsettled';
    } else if (r < 0.55) {
      weather = 'clear';
    } else if (r < 0.75) {
      weather = 'unsettled';
    }
    journal[date] = { marked: true, ...(weather ? { weather } : {}) };
  }
  journal[addDays(startDate, 104)] = { marked: true, note: 'Back. One day at a time.' };

  return {
    version: 1,
    medication: 'Diazepam',
    unit: 'mg',
    startDate,
    events,
    journal,
    strategy: { id: 'hyperbolic', percent: 9, intervalDays: 21, targetDose: 4 },
    reminderHour: 20,
    theme: 'light',
    routeHistory: [], // roads not taken, kept quietly
    sample: true,
  };
}

/** A new, empty route: the person's own medication and dose, set out today. */
export function freshState({ medication, dose, startDate = todayISO(), doseSchedule = ['morning'],
  routePlanned = false, strategy = null, drugClass = null, baselineRecorded = true, concurrentMedications = [] }) {
  return migrate({
    doseSchedule,
    baselineRecorded,
    drugClass,
    concurrentMedications,
    routePlanned,
    version: 1,
    medication: medication || 'Medication',
    unit: 'mg',
    startDate,
    events: [{ day: 1, date: startDate, dose, kind: 'start',
      baselineRecorded, note: baselineRecorded ? `Set out at ${fmtDose(dose)}.` : 'Record started.' }],
    journal: {},
    strategy: strategy || { id: 'hyperbolic', percent: 9, intervalDays: 21 },
    reminderHour: 20,
    theme: preferredTheme(),
    routeHistory: [],
    celebrated: [],
  });
}

/** The old demo route, offered only when someone asks to look around. */
export function sampleState() {
  return migrate(seedState());
}

// ── Persistence ─────────────────────────────────────────────────────────────

/**
 * Older saved states predate the route builder. Fill in what's missing
 * without touching anything the user already wrote.
 */
export function migrate(state) {
  const s = { ...state };
  if (s.theme === 'paper') s.theme = 'light';
  if (!THEMES.some(option => option.id === s.theme)) s.theme = 'light';
  s.strategy = normalizeStrategy(s.strategy);
  if (!s.doseSchedule) s.doseSchedule = ['morning'];
  if (!s.routeHistory) s.routeHistory = [];
  if (!s.celebrated) s.celebrated = [];
  if (!s.medication) s.medication = 'Medication';
  if (s.drugClass === undefined) s.drugClass = classify(s.medication) || 'other';
  s.concurrentMedications = cleanConcurrentMedications(s.concurrentMedications);
  Object.assign(s, checkInCatalogs(s));
  if (s.dossier !== undefined) s.dossier = cleanDossier(s.dossier);
  if (s.baselineRecorded === undefined) s.baselineRecorded = s.events[0]?.baselineRecorded !== false;
  if (s.pausedSince === undefined) s.pausedSince = null;
  // older records were all drawn routes; only a new record-only start is false
  if (s.routePlanned === undefined) s.routePlanned = true;
  return s;
}

function cleanConcurrentMedications(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.flatMap(entry => {
    const name = typeof entry?.name === 'string' ? entry.name.trim() : '';
    return name ? [{ name, purposeOrNotes: typeof entry.purposeOrNotes === 'string' ? entry.purposeOrNotes.trim() : '',
      isDependenceForming: entry.isDependenceForming === true }] : [];
  });
}

export function setConcurrentMedications(state, entries) {
  return { ...state, concurrentMedications: cleanConcurrentMedications(entries) };
}

export function addClinicQuestion(state, questionId, id, createdAt) {
  const question = CLINIC_QUESTIONS.find(item => item.id === questionId);
  const notes = state.clinicNotes || [];
  if (!question || notes.some(note => note.questionId === questionId)) return state;
  return { ...state, clinicNotes: [...notes, { id, createdAt, source: 'manual', questionId, content: question.content }] };
}

/** Guest record on this device, or null if there isn't one. */
export function loadGuestState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch { /* storage unavailable or unreadable */ }
  return null;
}

export function getGuestMode() {
  try { return localStorage.getItem(MODE_KEY) === 'guest'; } catch { return false; }
}

export function setGuestMode(on) {
  try {
    if (on) localStorage.setItem(MODE_KEY, 'guest');
    else localStorage.removeItem(MODE_KEY);
  } catch { /* ignore */ }
}

export function eraseGuest() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(MODE_KEY);
  } catch { /* ignore */ }
}

// ── Derived: where am I? ────────────────────────────────────────────────────

export function currentDose(state, onISO = todayISO()) {
  let dose = state.events[0]?.dose ?? 0;
  for (const e of state.events) {
    if (daysBetween(e.date, onISO) >= 0) dose = e.dose;
  }
  return dose;
}

export function dayNumber(state, onISO = todayISO()) {
  return daysBetween(state.startDate, onISO) + 1;
}

/** The hold we are currently inside, if any. */
export function activeHold(state, onISO = todayISO()) {
  return openRestPoint(state, onISO) ||
    routeHolds(state).find(hold => hold.date <= onISO && onISO < hold.endsOn) || null;
}

export function openRestPoint(state, onISO = todayISO()) {
  return state.events.findLast(event => event.kind === 'hold' && event.isOpenEnded &&
    event.date <= onISO && (!event.endsOn || event.endsOn > onISO)) || null;
}

function routeHolds(state) {
  const holds = state.events.filter(e => e.kind === 'hold' && (e.lengthDays > 0 || e.isOpenEnded && e.endsOn))
    .sort((a, b) => a.date.localeCompare(b.date));
  const merged = [];
  for (const hold of holds) {
    const end = hold.endsOn || addDays(hold.date, hold.lengthDays);
    const previous = merged.at(-1);
    if (previous && hold.date <= previous.endsOn) {
      if (end > previous.endsOn) previous.endsOn = end;
    } else {
      merged.push({ ...hold, endsOn: end });
    }
  }
  return merged;
}

function savedAnchor(state) {
  if (state.planAnchor) return state.planAnchor;
  const date = state.routeHistory?.at(-1)?.retiredOn || state.startDate;
  return { date, dose: currentDose(state, date), medication: state.medication };
}

/**
 * Single-step edits on the active route, keyed by the step's position in the
 * projection. Each can change that step's dose, shift it later (a longer
 * hold before it) or earlier (a shorter one), or add a Rest Point before it.
 * Later steps keep their doses and simply move with the shift.
 */
function applyStepEdits(steps, edits) {
  if (!edits || !Object.keys(edits).length) return steps.map((step, routeIndex) => ({ ...step, routeIndex }));
  let shift = 0;
  return steps.map((step, routeIndex) => {
    const edit = edits[routeIndex];
    if (!edit) return { ...step, routeIndex, date: addDays(step.date, shift) };
    shift += edit.restDays || 0;
    const date = addDays(step.date, shift);
    shift += edit.holdShift || 0;
    return {
      ...step, routeIndex, date, edited: true,
      ...(edit.dose != null ? { dose: edit.dose } : {}),
      ...(edit.restDays ? { restBefore: edit.restDays } : {}),
    };
  });
}

function datedRoute(state, strategy, anchor, asOf = todayISO(), edits = null) {
  const route = projectRoute(anchor.dose, strategy, anchor.date, null, { decimals: 3 });
  const open = openRestPoint(state, asOf);
  const holds = routeHolds(state).filter(hold => hold.endsOn > anchor.date);
  let delay = 0;
  let index = 0;
  const dated = applyStepEdits(route.steps, edits).map(step => {
    while (holds[index] && holds[index].date <= addDays(step.date, delay)) {
      const hold = holds[index++];
      delay += daysBetween(hold.date > anchor.date ? hold.date : anchor.date, hold.endsOn);
    }
    return { ...step, date: addDays(step.date, delay) };
  });
  const withinHorizon = dated.filter(step => daysBetween(anchor.date, step.date) <= HORIZON_DAYS);
  const delayedPastHorizon = withinHorizon.length !== dated.length;
  const steps = open ? withinHorizon.filter(step => step.date < open.date) : withinHorizon;
  const afterRest = open ? projectRoute(open.dose, strategy, open.date, null, { decimals: 3 }) : null;
  const relativeSteps = afterRest?.steps.map(({ date, ...step }, index) =>
    ({ ...step, relative: `Step +${index + 1} after stabilization` })) ?? [];
  return {
    ...route,
    steps,
    relativeSteps,
    horizonExceeded: afterRest?.horizonExceeded ?? (delayedPastHorizon || route.horizonExceeded),
    limitedByPrecision: afterRest?.limitedByPrecision ?? (!delayedPastHorizon && route.limitedByPrecision),
    arrivalISO: open ? null : route.arrivalISO && !delayedPastHorizon ? steps.at(-1)?.date
      : anchor.dose <= strategy.targetDose ? anchor.date : null,
  };
}

export function projectFuture(state, fromISO = todayISO(), strategyOverride = null) {
  if (isExcludedTaperProfile(state)) {
    return { steps: [], arrivalISO: null, projectionStart: fromISO, reductionsRemaining: 0,
      horizonExceeded: false, recording: true, issue: SCOPE_RECORD_ONLY };
  }
  const strat = normalizeStrategy(strategyOverride || state.strategy);
  const anchor = strategyOverride
    ? { date: fromISO, dose: currentDose(state, fromISO), ...strategyOverride.anchor }
    : savedAnchor(state);
  const projectionStart = fromISO;
  const open = openRestPoint(state, fromISO);

  // an unplanned pause: the road ahead waits, without judgment, until the
  // person resumes. drafts still project, so the map table can show what
  // resuming would look like.
  if (state.pausedSince && !open && !strategyOverride) {
    return {
      steps: [], arrivalISO: null, projectionStart,
      reductionsRemaining: 0, horizonExceeded: false, paused: true,
    };
  }

  // record-only: nothing is planned, so nothing is drawn. drafts still project.
  if (state.routePlanned === false && !strategyOverride) {
    return {
      steps: [], arrivalISO: null, projectionStart,
      reductionsRemaining: 0, horizonExceeded: false, recording: true,
    };
  }

  const r = datedRoute(state, strat, anchor, fromISO, strategyOverride ? null : state.stepEdits);
  const steps = r.steps.filter(step => step.date >= fromISO);
  return {
    steps,
    relativeSteps: r.relativeSteps,
    openEnded: Boolean(open),
    plannedDose: open?.dose ?? r.steps.findLast(step => step.date < fromISO)?.dose ?? anchor.dose,
    arrivalISO: r.arrivalISO,
    earliestISO: open ? null : strat.initialHoldDays || strat.restEvery || routeHolds(state).length
      ? projectRoute(anchor.dose, { ...strat, initialHoldDays: 0, restEvery: 0 }, anchor.date, null, { decimals: 3 }).arrivalISO
      : r.arrivalISO,
    projectionStart,
    reductionsRemaining: steps.length + r.relativeSteps.length,
    horizonExceeded: r.horizonExceeded,
    limitedByPrecision: r.limitedByPrecision,
    issue: r.issue,
  };
}

/** The next thing that changes, as a plain fact. */
export function nextChange(state, onISO = todayISO()) {
  const hold = activeHold(state, onISO);
  const future = projectFuture(state, onISO);
  if (hold?.isOpenEnded) return null;
  if (hold) {
    const first = future.steps[0];
    return {
      kind: 'stepAfterHold',
      date: first?.date || hold.endsOn,
      dose: first ? first.dose : currentDose(state, onISO),
    };
  }
  const first = future.steps[0];
  if (!first) return null;
  return { kind: 'step', date: first.date, dose: first.dose };
}

// ── Derived: continuity & weather ───────────────────────────────────────────

export function daysWalked(state) {
  return Object.values(state.journal).filter(j => j.marked).length;
}

export function lastMarkedISO(state) {
  const dates = Object.keys(state.journal).filter(d => state.journal[d].marked).sort();
  return dates[dates.length - 1] || null;
}

/** Unmarked days between the last mark and today (today excluded). */
export function gapLength(state, onISO = todayISO()) {
  const last = lastMarkedISO(state);
  if (!last) return 0;
  return Math.max(0, daysBetween(last, onISO) - 1);
}

export function stormyRun(state, onISO = todayISO()) {
  let run = 0;
  for (let i = 1; i <= 14; i++) {
    const j = state.journal[addDays(onISO, -i)];
    if (j?.weather === 'stormy') run++;
    else if (j?.marked) break;
  }
  const today = state.journal[onISO];
  if (today?.weather === 'stormy') run++;
  return run;
}

/**
 * Retell a stretch of days as one plain sentence, for the Path caption.
 * The past retold as language, not data points.
 */
export function weatherSentence(state, aroundISO) {
  const words = [];
  for (let i = -3; i <= 3; i++) {
    const j = state.journal[addDays(aroundISO, i)];
    if (j?.weather) words.push(j.weather);
  }
  if (words.length === 0) return '';
  const count = w => words.filter(x => x === w).length;
  const stormy = count('stormy'), foggy = count('foggy'), clear = count('clear');
  if (stormy >= 3) return 'A stormy stretch.';
  if (stormy > 0) return 'Some storms in the mix.';
  if (foggy >= 3) return words[words.length - 1] === 'clear' ? 'A foggy week, then it cleared.' : 'A foggy week.';
  if (foggy > 0) return 'A little fog, mostly steady.';
  if (clear >= 4) return 'A clear stretch.';
  return 'Mostly steady.';
}

// ── Actions ─────────────────────────────────────────────────────────────────

export function markDay(state, iso = todayISO()) {
  const journal = { ...state.journal, [iso]: { ...(state.journal[iso] || {}), marked: true } };
  return { ...state, journal };
}

export function setWeather(state, weather, iso = todayISO()) {
  const prev = state.journal[iso] || {};
  const journal = { ...state.journal, [iso]: { ...prev, weather } };
  return { ...state, journal };
}

export function setNote(state, note, iso = todayISO()) {
  const prev = state.journal[iso] || {};
  const journal = { ...state.journal, [iso]: { ...prev, note } };
  return { ...state, journal };
}

/** Commit a redrawn route. The old pencil is kept, quietly. */
export function commitStrategy(state, strategy, iso = todayISO()) {
  if (isExcludedTaperProfile(state)) return state;
  const { anchor, ...savedStrategy } = strategy;
  if (routeIssue(anchor?.dose ?? currentDose(state, iso), normalizeStrategy(savedStrategy))) return state;
  return {
    ...state,
    routeHistory: [
      ...(state.routeHistory || []),
      { retiredOn: state.pausedSince || iso, strategy: state.strategy,
        effectiveOn: state.planEffectiveOn, anchor: state.routePlanned ? savedAnchor(state) : null },
    ],
    strategy: savedStrategy,
    planAnchor: { ...(anchor || { date: iso, dose: currentDose(state, iso) }), medication: state.medication },
    planEffectiveOn: iso,
    pausedSince: null,
    routePlanned: true,
    stepEdits: {},
    revisionHistory: [...(state.revisionHistory || []), { eventType: 'route_edit', timestamp: new Date().toISOString(),
      summary: `Target ${fmtDose(state.strategy.targetDose)} → ${fmtDose(savedStrategy.targetDose)}. ${paceSentence(state, savedStrategy)}` }],
  };
}

export function setMedication(state, medication) {
  if (isExcludedMedication(medication) || isExcludedTaperProfile(state)) return state;
  const currentClass = taperClassFor(state.medication, state.drugClass);
  const nextClass = taperClassFor(medication, currentClass);
  if (!nextClass || (currentClass && nextClass !== currentClass)) return state;
  return { ...state, medication, drugClass: nextClass };
}

export function setDoseSchedule(state, doseSchedule) {
  return { ...state, doseSchedule };
}

/** Rewrite where the route began. Ink correction, not a new route. */
export function editOrigin(state, { dose, date }) {
  // the origin can't move past the next event — the line must stay a line
  const limit = state.events[1]?.date ?? todayISO();
  const safeDate = date && daysBetween(date, limit) >= 0 ? date : null;
  const events = state.events.map((e, i) =>
    i === 0 ? { ...e, dose: dose ?? e.dose, date: safeDate ?? e.date,
      ...(dose != null ? { baselineRecorded: true, note: `Set out at ${fmtDose(dose)}.` } : {}) } : e
  );
  return { ...state, events, startDate: safeDate ?? state.startDate,
    baselineRecorded: dose != null || state.baselineRecorded !== false };
}

/**
 * Today's actual dose differs from the record — set it right.
 * An adjustment is a fact, never a verdict; the pencil redraws from here.
 */
export function adjustDoseToday(state, mg, note = '') {
  const iso = todayISO();
  const events = state.events.filter(e => !(e.kind === 'adjust' && e.date === iso));
  return {
    ...state,
    events: [...events, {
      kind: 'adjust', dose: mg, date: iso,
      day: dayNumber(state), ...(note ? { note } : {}),
    }],
  };
}

export const STEP_EDIT_LIMIT_DAYS = 365;

/**
 * Edit one upcoming step of the active route without redrawing the rest.
 * `dose` changes this step's amount (it must stay between its neighbors),
 * `holdDays` sets how long this dose is held before the next step, and
 * `restDays` adds a Rest Point just before this step. Returns the state
 * unchanged, with no edit applied, when the change would break the line.
 */
export function editStep(state, routeIndex, { dose, holdDays, restDays } = {}, iso = todayISO()) {
  if (!state.routePlanned || state.pausedSince || openRestPoint(state, iso)) return { state, error: 'Steps can be edited while a route is active.' };
  const route = projectFuture(state, iso);
  const steps = route.steps;
  const position = steps.findIndex(step => step.routeIndex === routeIndex);
  const step = steps[position];
  if (!step || step.date <= iso) return { state, error: 'Only upcoming steps can be edited.' };
  const previous = position > 0 ? steps[position - 1] : { dose: route.plannedDose, date: iso };
  const next = steps[position + 1];
  const edits = { ...(state.stepEdits || {}) };
  const current = { ...(edits[routeIndex] || {}) };
  const summary = [];

  if (dose != null && Math.abs(dose - step.dose) > 1e-9) {
    if (!next) return { state, error: 'The final step is the route’s endpoint. Change the target in the map table.' };
    if (!Number.isFinite(dose) || dose >= previous.dose - 1e-9 || dose <= next.dose + 1e-9) {
      return { state, error: `Enter a dose between ${fmtDose(next.dose)} and ${fmtDose(previous.dose)}.` };
    }
    current.dose = Math.round(dose * 1000) / 1000;
    summary.push(`dose ${fmtDose(step.dose)} → ${fmtDose(current.dose)}`);
  }
  if (restDays != null && restDays !== (current.restDays || 0)) {
    if (!Number.isInteger(restDays) || restDays < 0 || restDays > STEP_EDIT_LIMIT_DAYS) {
      return { state, error: `Enter a Rest Point of 0 to ${STEP_EDIT_LIMIT_DAYS} days.` };
    }
    summary.push(restDays ? `Rest Point of ${restDays} days before ${prettyDate(step.date)}` : 'Rest Point removed');
    if (restDays) current.restDays = restDays; else delete current.restDays;
  }
  if (holdDays != null) {
    if (!next) return { state, error: 'The final step has no next step to hold before.' };
    const gap = daysBetween(step.date, next.date);
    if (!Number.isInteger(holdDays) || holdDays < 1 || holdDays > STEP_EDIT_LIMIT_DAYS) {
      return { state, error: `Enter a hold of 1 to ${STEP_EDIT_LIMIT_DAYS} days.` };
    }
    if (holdDays !== gap) {
      current.holdShift = (current.holdShift || 0) + holdDays - gap;
      if (!current.holdShift) delete current.holdShift;
      summary.push(`hold ${gap} → ${holdDays} days at ${fmtDose(current.dose ?? step.dose)}`);
    }
  }
  if (Object.keys(current).length) edits[routeIndex] = current; else delete edits[routeIndex];
  if (!summary.length) return { state, error: '' };
  return {
    state: {
      ...state,
      stepEdits: edits,
      revisionHistory: [...(state.revisionHistory || []), { eventType: 'step_edit', timestamp: new Date().toISOString(),
        summary: `Step on ${prettyDate(step.date)}: ${summary.join('; ')}.` }],
    },
    error: '',
  };
}

export function clearStepEdit(state, routeIndex) {
  const edits = { ...(state.stepEdits || {}) };
  delete edits[routeIndex];
  return { ...state, stepEdits: edits };
}

/** A rest point beginning today, at today's dose. Part of the route. */
export function addRestPoint(state, values, iso = todayISO()) {
  const { lengthDays, symptomTags = [], note = '' } = typeof values === 'number' ? { lengthDays: values } : values;
  const isOpenEnded = lengthDays == null;
  if (isOpenEnded ? openRestPoint(state, iso) : !Number.isInteger(lengthDays) || lengthDays < 1) return state;
  const summary = isOpenEnded ? 'Open-ended Rest Point.' : `Scheduled Pause for ${lengthDays} days.`;
  return {
    ...state,
    events: [...state.events, {
      kind: 'hold', dose: currentDose(state, iso), date: iso,
      day: dayNumber(state, iso), lengthDays, isOpenEnded, symptomTags, note,
      daysSinceLastReduction: daysSinceRecordedReduction(state, iso),
    }],
    revisionHistory: [...(state.revisionHistory || []), { eventType: 'rest_point',
      timestamp: new Date().toISOString(), summary }],
  };
}

export function recordedReductionDates(state) {
  let lastDose = null;
  const cuts = new Set();
  for (const event of state.events) {
    if (event.kind === 'hold') continue;
    if (lastDose != null && event.dose < lastDose) cuts.add(event.date);
    lastDose = event.dose;
  }
  return [...cuts];
}

export function daysSinceRecordedReduction(state, iso = todayISO()) {
  const lastCut = recordedReductionDates(state).findLast(date => date <= iso);
  return lastCut ? daysBetween(lastCut, iso) : null;
}

export function delayedWaveRestPoint(state, iso = todayISO()) {
  const rest = state.events.findLast(event => event.kind === 'hold' && event.date <= iso &&
    (event.date === iso || (event.isOpenEnded ? !event.endsOn || event.endsOn > iso : daysBetween(event.date, iso) < event.lengthDays)));
  const days = rest?.daysSinceLastReduction;
  return Number.isInteger(days) && days >= 4 && days <= 10 ? rest : null;
}

export function restorationOptions(state) {
  const dose = currentDose(state);
  return [...new Set(state.events.filter(event => event.kind !== 'hold' && event.date <= todayISO() &&
    event.dose > dose).map(event => event.dose))].sort((a, b) => a - b);
}

export function restoreRoute(state, dose, iso = todayISO()) {
  if (!restorationOptions(state).includes(dose)) return state;
  const previous = currentDose(state, iso);
  return { ...state,
    events: [...state.events, { kind: 'updose', date: iso, day: dayNumber(state, iso), dose,
      note: `Route Restoration from ${fmtDose(previous)} to ${fmtDose(dose)}.` }],
    revisionHistory: [...(state.revisionHistory || []), { eventType: 'route_restoration',
      timestamp: new Date().toISOString(), summary: `${fmtDose(previous)} → ${fmtDose(dose)}` }],
    routePlanned: false,
    routeHistory: state.routePlanned ? [...(state.routeHistory || []), { retiredOn: iso, strategy: state.strategy,
      effectiveOn: state.planEffectiveOn, anchor: savedAnchor(state) }] : state.routeHistory,
  };
}

// ── Journal reading ─────────────────────────────────────────────────────────

/** Every day with something in it, newest first — for the Journal shelf. */
export function journalEntries(state) {
  return Object.keys(state.journal)
    .sort()
    .reverse()
    .map(iso => ({ iso, ...state.journal[iso] }))
    .filter(e => e.marked || e.weather || e.note);
}

export function saveDoseEntry(state, entry) {
  const doseLog = (state.doseLog || []).filter(saved => saved.id !== entry.id);
  return { ...state, doseLog: [...doseLog, entry] };
}

export function removeDoseEntry(state, id) {
  return { ...state, doseLog: (state.doseLog || []).filter(entry => entry.id !== id) };
}

export function scheduleRows(state) {
  const versions = (state.routeHistory || []).filter(version => version.anchor);
  if (state.routePlanned && !isExcludedTaperProfile(state)) versions.push({ anchor: savedAnchor(state), strategy: state.strategy,
    effectiveOn: state.planEffectiveOn, retiredOn: state.pausedSince, current: true });
  const rows = [...(state.doseLog || [])];
  for (const version of versions) {
    const start = version.anchor.date;
    const cutoff = version.retiredOn;
    const route = datedRoute(state, normalizeStrategy(version.strategy), version.anchor, todayISO(),
      version.current ? state.stepEdits : null);
    let previous = version.anchor.dose;
    let inRelative = false;
    for (const step of [{ date: start, dose: previous }, ...route.steps, ...(!cutoff ? route.relativeSteps : [])]) {
      if (step.relative && !inRelative) {
        previous = openRestPoint(state).dose;
        inRelative = true;
      }
      const measurement = measureDose(step.dose, previous, version.strategy, version.anchor.dose);
      previous = step.dose;
      if (step.date && version.effectiveOn && step.date < version.effectiveOn) continue;
      if (step.date && cutoff && step.date >= cutoff) continue;
      if (step.date === start && openRestPoint(state)?.date <= start) continue;
      rows.push({ date: step.date, relative: step.relative, medication: version.anchor.medication || state.medication, time: '',
        planned: step.dose, actual: null, kind: 'Route total', strategy: version.strategy, measurement,
        finalReview: step.finalReview });
    }
  }
  return rows.sort((a, b) => (a.date || '9999-12-31').localeCompare(b.date || '9999-12-31') || a.time.localeCompare(b.time));
}

function csvCell(value) {
  const text = String(value ?? '');
  const safe = typeof value === 'string' && /^\s*[=+\-@]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function scheduleCsv(state) {
  const header = [DISCUSSION_DRAFT, 'plan_status', 'drug_name', 'formulation_unit', 'math_mode',
    'step_date_or_relative', 'nominal_mg', 'rounded_measurable_dose', 'syringe_ml', 'slot_breakdown',
    'is_open_ended_pause', 'symptom_trigger', 'patient_note', 'time', 'actual_mg', 'record_type', 'review_flag',
    'logged_symptoms', 'prn_medications', 'daily_activities', 'tablet_component_mg', 'hybrid_slot_breakdown'];
  const rests = state.events.filter(event => event.kind === 'hold').map(event => ({
    date: event.date, medication: state.medication, kind: 'Rest Point', planned: event.dose, event,
  }));
  const checkIns = Object.values(state.dailyLogs || {}).sort((a, b) => a.date.localeCompare(b.date)).map(log => ({
    date: log.date, medication: state.medication, kind: 'Daily check-in', log, note: log.note,
  }));
  const rows = [...scheduleRows(state), ...rests, ...checkIns].map(row => {
    const { measurement, strategy, event } = row;
    const labels = row.log ? checkInLabels(state, row.log) : null;
    const form = strategy?.formulation;
    const mathMode = strategy?.distribution === 'micro' ? 'microtaper' : strategy?.shape === 'percent' ? 'proportional' : strategy?.shape || '';
    const hybridSlots = measurement?.slotsTabletMg && Object.fromEntries(Object.entries(measurement.slotsTabletMg)
      .map(([slot, tabletMg]) => [slot, { tabletMg, liquidMl: measurement.slotsMl[slot] }]));
    return [DISCUSSION_DRAFT, 'UNREVIEWED_DRAFT', row.medication, isHybrid(form) ? 'mg + mL' : isLiquid(form) ? 'mL' : 'mg', mathMode, row.date || row.relative,
      row.planned, measurement?.rounded, measurement?.ml, measurement?.slots ? JSON.stringify(measurement.slots) : '',
      Boolean(row.relative || event?.isOpenEnded),
      [...symptomLabels(event?.symptomTags), ...(labels?.symptoms.filter(tag => tag.isUrgent).map(tag => tag.label) || [])].join(' · '),
      event?.note || row.note || '',
      row.time, row.actual, row.kind || 'Dose entry',
      [measurement?.review && FORMULATION_REVIEW, row.finalReview && 'Final step to zero requires prescriber review.'].filter(Boolean).join(' · '),
      labels?.symptoms.map(tag => tag.label).join(' · '),
      labels?.medications.map(med => med.doseNote ? `${med.label} (${med.doseNote})` : med.label).join(' · '),
      labels?.activities.map(tag => tag.label).join(' · '), measurement?.tabletMg, hybridSlots ? JSON.stringify(hybridSlots) : ''];
  });
  if (!rows.length) rows.push([DISCUSSION_DRAFT, 'UNREVIEWED_DRAFT', state.medication, ...Array(header.length - 3).fill('')]);
  return [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
}

export function exportSchedule(state) {
  downloadRecord(scheduleCsv(state),
    'text/csv;charset=utf-8', `compass-schedule-${todayISO()}.csv`);
}

// ── The route helper: plain words in, draft routes out ─────────────────────
// Reads a sentence like "I'm at 28 mg and want to reduce about 2% per month
// with holds when things get hard" and sketches three drafts. No advice —
// drafts to look at, and to bring to a prescriber.

export function parseRouteWish(text) {
  const t = (text || '').toLowerCase();
  const wish = {};

  const pct = t.match(/(\d+(?:\.\d+)?)\s*(?:%|percent)/);
  if (pct) wish.percent = parseFloat(pct[1]);

  const amt = t.match(/(?:by|reduce|drop|cut)[^.\d]*(\d+(?:\.\d+)?)\s*mg/);
  if (amt && !pct) wish.amount = parseFloat(amt[1]);

  const every = t.match(/every\s+(\d+(?:\.\d+)?)\s*(day|week|month)/);
  if (every) {
    const n = parseFloat(every[1]);
    wish.intervalDays = Math.round(every[2] === 'day' ? n : every[2] === 'week' ? n * 7 : n * 30);
  } else if (/per\s+month|a\s+month|monthly/.test(t)) {
    wish.intervalDays = 30;
  } else if (/per\s+week|a\s+week|weekly/.test(t)) {
    wish.intervalDays = 7;
  } else if (/fortnight/.test(t)) {
    wish.intervalDays = 14;
  }

  wish.wantsHolds = /hold|rest|pause|break|when things get hard/.test(t);
  wish.wantsGentle = /slow|gentle|careful|cautious|easy|conservative/.test(t);
  return wish;
}

const round2 = n => Math.round(n * 100) / 100;

/**
 * Draft route shapes from a wish. Always drafts, never advice — options
 * to look at and to bring to a prescriber or care team.
 */
export function draftRoutes(state, text) {
  const wish = parseRouteWish(text);
  const dose = currentDose(state);
  const base = normalizeStrategy(state.strategy);
  const basePct = wish.percent
    ?? (wish.amount && dose > 0 ? round2((wish.amount / dose) * 100) : null)
    ?? base.percent ?? 9;
  const baseInterval = wish.intervalDays ?? base.intervalDays ?? 21;

  const drafts = [
    {
      id: 'steady',
      label: 'Steady percentage draft',
      strategy: {
        ...base, shape: 'percent', percent: basePct, intervalDays: baseInterval,
        distribution: 'step', initialHoldDays: 0,
        restEvery: wish.wantsHolds ? 3 : 0, restLengthDays: 28,
      },
      why: wish.wantsHolds
        ? 'Each cut a share of the current dose, so the cuts shrink as you descend — with a planned rest point every three cuts.'
        : 'Each cut a share of the current dose, so the cuts shrink as you descend.',
    },
    {
      id: 'micro',
      label: 'Smaller-step draft',
      strategy: {
        ...base, shape: 'percent', percent: basePct, intervalDays: baseInterval,
        distribution: 'micro', initialHoldDays: 0, restEvery: 0,
      },
      why: 'The same overall pace, spread into small weekly slices. The stairs become a ramp; the destination doesn’t change.',
    },
    {
      id: 'holdFirst',
      label: 'Hold-first draft',
      strategy: {
        ...base, shape: 'percent',
        percent: Math.max(1, round2(basePct / 2)),
        intervalDays: 14, distribution: 'step',
        initialHoldDays: 28, restEvery: 0,
      },
      why: 'Stays level for four weeks first, then begins smaller, more frequent steps. Room to settle before anything moves.',
    },
  ];

  // a wish for gentleness adds a fourth shape: the soft curve
  if (wish.wantsGentle) {
    drafts.push({
      id: 'gentle',
      label: 'Gentle curve draft',
      strategy: {
        ...base, shape: 'gentle', pace: 'verySlow',
        intervalDays: Math.max(baseInterval, 28), distribution: 'step',
        initialHoldDays: 0, restEvery: 0, minCut: 0.05,
      },
      why: 'The lower the dose gets, the smaller the steps become. The slowest shape Compass draws.',
    });
  }
  return { wish, drafts };
}

// ── Pause & resume — the route can wait ─────────────────────────────────────

/** An unplanned pause: reductions stop until the person resumes.
 *  The route waits; nothing about the past changes. */
export function pauseRoute(state) {
  return { ...state, pausedSince: todayISO() };
}

/** Resuming redraws the road ahead from today's actual dose. */
export function resumeRoute(state) {
  const open = openRestPoint(state);
  const iso = todayISO();
  if (!open) return commitStrategy(state, state.strategy, iso);
  const resumed = { ...state, events: state.events.map(event => event === open
    ? { ...event, endsOn: iso } : event) };
  if (!state.routePlanned) return resumed;
  const prior = savedAnchor(state);
  const dose = currentDose(state, iso);
  const slots = slotAmounts(state.strategy, prior.dose, dose);
  const next = commitStrategy(resumed, { ...state.strategy, ...(slots ? { slots } : {}) }, iso);
  return next === resumed ? { ...resumed, routePlanned: false } : next;
}

/** The first cut a strategy would take from here, in mg. */
export function firstCutOf(state, strategy) {
  const s = normalizeStrategy(strategy);
  const dose = currentDose(state);
  if (s.shape === 'linear') return s.amount;
  const pct = s.shape === 'gentle' ? (GENTLE_PACES[s.pace]?.percent ?? 5) : s.percent;
  return round2(dose * (pct / 100));
}

/** One plain sentence describing a strategy's pace. */
export function paceSentence(state, strategy) {
  const s = normalizeStrategy(strategy);
  const d = s.intervalDays;
  const rhythm =
    d % 30 === 0 ? (d === 30 ? 'month' : `${d / 30} months`)
    : d % 7 === 0 ? (d === 7 ? 'week' : `${d / 7} weeks`)
    : `${d} days`;
  const micro = s.distribution === 'micro'
    ? s.sliceEveryDays === 1 ? ', spread into small daily steps'
      : s.sliceEveryDays === 3 ? ', spread into small steps about twice a week'
        : ', spread into small weekly steps' : '';
  if (s.shape === 'linear') {
    return `Reduce by ${fmtDose(s.amount)} every ${rhythm}${micro}.`;
  }
  return `Reduce by about ${fmtDose(firstCutOf(state, s))} every ${rhythm} at first, then smaller${micro}.`;
}

export function downloadRecord(content, type, filename) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
