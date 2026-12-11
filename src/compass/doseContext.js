/**
 * Plain-English context for a dose: how to measure it with the person's own
 * tablets and liquid, and where it sits on their route.
 * DESIGN_SYSTEM.md §5 "Translation": spell out counts one–five, then digits;
 * "and a half" / "half a 2 mg tablet" when halves are allowed; drop the liquid
 * part when it is zero; round mL to two decimals.
 */
import { incrementMg, isHybrid, isLiquid, measureDose, tidy } from './measurement.js';
import { mayNotSplit, releaseKind } from './pieces.js';
import { addDays, currentDose, openRestPoint, projectFuture, recordedReductionDates, todayISO } from './model.js';

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five'];
const count = n => WORDS[n] ?? String(n);
const num = value => String(Math.round(value * 100) / 100);

const ASK_BEFORE_SPLITTING = 'needs a split · ask first';

function tablets(mg, strength, blocked) {
  const n = Math.round((mg / strength) * 2) / 2;
  if (n <= 0) return '';
  const whole = Math.floor(n);
  const half = n - whole > 0;
  // Never describe half of a tablet that must not be split.
  if (half && blocked) return [whole && tablets(whole * strength, strength), ASK_BEFORE_SPLITTING].filter(Boolean).join(' · ');
  if (!whole) return `half a ${num(strength)} mg tablet`;
  if (half) return `${count(whole)} and a half ${num(strength)} mg tablets`;
  return `${count(whole)} ${num(strength)} mg tablet${whole > 1 ? 's' : ''}`;
}

/** "2 mg tablets + 1 mg/mL liquid", or null when nothing is set. */
export function formulationSummary(form, medication = '') {
  if (!form?.type) return null;
  const tab = (form.type === 'tablet' || isHybrid(form)) && form.strength > 0
    ? `${num(form.strength)} mg tablets${form.scoring === 0.5 && !mayNotSplit(releaseKind(form, medication)) ? ', halves are fine' : form.scoring === 1 ? ', whole only' : ''}` : null;
  const liquid = isLiquid(form) && form.concentration > 0
    ? `${num(form.concentration)} mg/mL ${form.type === 'compounded' ? 'compounded liquid' : 'liquid'}` : null;
  return [tab, liquid].filter(Boolean).join(' + ') || null;
}

/**
 * How to measure `dose` with this formulation, in words.
 * Returns { mg, text, review } or null when the formulation can't measure it.
 */
export function measureInWords(dose, strategy, baseline = dose, previousDose = dose, medication = '') {
  const form = strategy?.formulation;
  if (!Number.isFinite(dose) || !form?.type || !incrementMg(form)) return null;
  if (dose <= 0) return { mg: 0, text: 'nothing to measure', review: false };
  // The preceding dose lets measureDose flag a rounded cut that is larger than planned.
  const result = measureDose(dose, previousDose, strategy, baseline);
  if (result.rounded == null) return null;
  const blocked = mayNotSplit(releaseKind(form, medication));
  const words = (mg, tabletMg, ml) => {
    if (isHybrid(form)) return [tablets(tabletMg, form.strength, blocked), ml > 0 && `${num(ml)} mL liquid`].filter(Boolean).join(' + ');
    if (isLiquid(form)) return `${num(ml)} mL liquid`;
    return tablets(mg, form.strength, blocked);
  };
  let text;
  if (result.slots) {
    // Split days: one short phrase per dose time that has something in it.
    text = Object.entries(result.slots).filter(([, mg]) => mg > 0).map(([slot, mg]) =>
      `${slot.toLowerCase()} ${words(mg, result.slotsTabletMg?.[slot], result.slotsMl?.[slot])}`).join(' · ');
  } else {
    text = words(result.rounded, result.tabletMg, result.ml);
  }
  return { mg: tidy(result.rounded), text, review: needsReview(result, dose, previousDose, strategy, baseline) || text.includes(ASK_BEFORE_SPLITTING) };
}

/**
 * Flag what a person could actually get wrong: a syringe too small, a dose that measures as nothing,
 * a step that can't be measured, or a measured cut bigger than planned by more than 10% (or, with liquid,
 * half a syringe mark, whichever is larger). Whole tablets get no such slack. Rounding a
 * 0.428 mg cut to 0.43 mg is not a review; rounding 0.4 mg up to a whole 1 mg tablet is.
 */
function needsReview(result, dose, previousDose, strategy, baseline) {
  if (result.overCapacity || (dose > 0 && result.rounded <= 0)) return true;
  const cut = previousDose - dose;
  if (!(cut > 0)) return false;
  const before = measureDose(previousDose, previousDose, strategy, baseline).rounded;
  const measuredCut = before - result.rounded;
  const form = strategy?.formulation;
  const syringeStep = isLiquid(form) ? incrementMg(form) || 0 : 0;
  const slack = Math.max(cut * 0.1, syringeStep / 2);
  return measuredCut <= 1e-9 || measuredCut > cut + slack + 1e-9;
}

export const capitalize = text => text ? text[0].toUpperCase() + text.slice(1) : text;

/** "4.28 mg": trailing zeros dropped, but never coarser than 0.001 mg, so a small liquid step is never shown as 0. */
export const doseLabel = mg => `${Math.round(mg * 1000) / 1000} mg`;

/**
 * Where today sits on the route: the starting dose, which step this is,
 * how many there are in all, and the next planned change.
 */
export function routePosition(state, today = todayISO()) {
  if (!state?.routePlanned || state.pausedSince) return null;
  const future = projectFuture(state, today);
  if (future.issue || future.recording) return null;
  const start = state.events[0]?.dose;
  // Count each reduction date once, and nothing the route skipped while an open Rest Point holds it.
  const open = openRestPoint(state, today);
  const until = open && open.date < today ? open.date : today;
  const anchor = state.planAnchor?.date;
  const planned = anchor ? projectFuture(state, addDays(anchor, 1)).steps.filter(step => step.date <= until).map(step => step.date) : [];
  const done = new Set([...recordedReductionDates(state).filter(date => date <= today), ...planned]).size;
  const ahead = (future.steps || []).filter(step => step.date > today).length + (future.relativeSteps?.length || 0);
  const next = (future.steps || []).find(step => step.date > today) || null;
  return {
    start, current: currentDose(state, today), step: done, total: done + ahead, next,
    openEnded: Boolean(future.openEnded),
  };
}
