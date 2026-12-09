/**
 * Plain-English context for a dose: how to measure it with the person's own
 * tablets and liquid, and where it sits on their route.
 * DESIGN_SYSTEM.md §5 "Translation": spell out counts one–five, then digits;
 * "and a half" / "half a 2 mg tablet" when halves are allowed; drop the liquid
 * part when it is zero; round mL to two decimals.
 */
import { incrementMg, isHybrid, isLiquid, measureDose, tidy } from './measurement.js';
import { addDays, currentDose, projectFuture, recordedReductionDates, todayISO } from './model.js';

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five'];
const count = n => WORDS[n] ?? String(n);
const num = value => String(Math.round(value * 100) / 100);

function tablets(mg, strength) {
  const n = Math.round((mg / strength) * 2) / 2;
  if (n <= 0) return '';
  const whole = Math.floor(n);
  const half = n - whole > 0;
  if (!whole) return `half a ${num(strength)} mg tablet`;
  if (half) return `${count(whole)} and a half ${num(strength)} mg tablets`;
  return `${count(whole)} ${num(strength)} mg tablet${whole > 1 ? 's' : ''}`;
}

/** "2 mg tablets + 1 mg/mL liquid", or null when nothing is set. */
export function formulationSummary(form) {
  if (!form?.type) return null;
  const tab = (form.type === 'tablet' || isHybrid(form)) && form.strength > 0
    ? `${num(form.strength)} mg tablets${form.scoring === 0.5 ? ', halves are fine' : form.scoring === 1 ? ', whole only' : ''}` : null;
  const liquid = isLiquid(form) && form.concentration > 0
    ? `${num(form.concentration)} mg/mL ${form.type === 'compounded' ? 'compounded liquid' : 'liquid'}` : null;
  return [tab, liquid].filter(Boolean).join(' + ') || null;
}

/**
 * How to measure `dose` with this formulation, in words.
 * Returns { mg, text, review } or null when the formulation can't measure it.
 */
export function measureInWords(dose, strategy, baseline = dose) {
  const form = strategy?.formulation;
  if (!Number.isFinite(dose) || !form?.type || !incrementMg(form) || strategy.slots) return null;
  if (dose <= 0) return { mg: 0, text: 'nothing to measure', review: false };
  const result = measureDose(dose, dose, strategy, baseline);
  if (result.rounded == null) return null;
  let text;
  if (isHybrid(form)) {
    const parts = [tablets(result.tabletMg, form.strength), result.ml > 0 && `${num(result.ml)} mL liquid`].filter(Boolean);
    text = parts.join(' + ');
  } else if (isLiquid(form)) {
    text = `${num(result.ml)} mL liquid`;
  } else {
    text = tablets(result.rounded, form.strength);
  }
  return { mg: tidy(result.rounded), text, review: result.review };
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
  const recorded = recordedReductionDates(state).filter(date => date <= today).length;
  const anchor = state.planAnchor?.date;
  const planned = anchor ? projectFuture(state, addDays(anchor, 1)).steps.filter(step => step.date <= today).length : 0;
  const done = recorded + planned;
  const ahead = (future.steps || []).filter(step => step.date > today).length + (future.relativeSteps?.length || 0);
  const next = (future.steps || []).find(step => step.date > today) || null;
  return {
    start, current: currentDose(state, today), step: done, total: done + ahead, next,
    openEnded: Boolean(future.openEnded),
  };
}
