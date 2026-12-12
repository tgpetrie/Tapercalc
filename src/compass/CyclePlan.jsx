import React, { useId, useMemo, useState } from 'react';
import { PaceSlider } from './PlannerPreview.jsx';
import { compareWords, cyclePlan, spanWords } from './cyclePlan.js';
import { HORIZON_DAYS, normalizeStrategy } from './route.js';
import './cycle-plan.css';

const doseNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });
const mg = value => `${doseNumber.format(value)} mg`;
const monthYear = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const fullDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const when = iso => monthYear.format(new Date(iso));
const range = (fromISO, toISO) => fromISO === toISO ? fullDate.format(new Date(toISO))
  : fromISO.slice(0, 4) === toISO.slice(0, 4)
    ? `${shortDate.format(new Date(fromISO))} to ${fullDate.format(new Date(toISO))}`
    : `${fullDate.format(new Date(fromISO))} to ${fullDate.format(new Date(toISO))}`;
const VISIBLE_ROWS = 4;

/**
 * The four dials of a rhythm: how much each cut takes, how far apart cuts
 * are, how many cuts make a cycle, and how long the hold between cycles is.
 * `values` is { cut, weeks, every, holdWeeks }; `onChange` gets one key.
 */
export function RhythmSliders({ values, onChange, cutLabel = 'Each cut', cutUnit = 'of current dose', showCut = true }) {
  return <div className="draft-sliders rhythm-sliders">
    {showCut && <PaceSlider label={cutLabel} min={1} max={20} step={0.5} value={values.cut} unit={cutUnit}
      display={`${values.cut}% ${cutUnit}`}
      onChange={cut => onChange({ cut })} />}
    <PaceSlider label="Time between cuts" min={1} max={8} value={values.weeks} unit={values.weeks === 1 ? 'week' : 'weeks'}
      onChange={weeks => onChange({ weeks })} />
    <PaceSlider label="Cuts before a hold" min={0} max={8} value={values.every}
      display={values.every ? undefined : 'No planned holds'} unit={values.every === 1 ? 'cut' : 'cuts'}
      onChange={every => onChange({ every })} />
    {values.every > 0 && <PaceSlider label="Hold length" min={1} max={12} value={values.holdWeeks}
      unit={values.holdWeeks === 1 ? 'week' : 'weeks'} onChange={holdWeeks => onChange({ holdWeeks })} />}
  </div>;
}

/** The headline of a plan: how long, to what, in how many cuts. */
function planHeadline(plan) {
  if (!plan || plan.issue || !plan.cuts) return '';
  const cycles = plan.cycles.length;
  const shape = plan.every ? `${plan.cuts} cuts in ${cycles} ${cycles === 1 ? 'cycle' : 'cycles'}` : `${plan.cuts} cuts`;
  if (plan.arrivalISO) return `About ${spanWords(plan.startISO, plan.arrivalISO)} to ${mg(plan.target)}: ${shape}.`;
  const years = Math.round(daysIn(plan) / 365);
  return `In ${years} ${years === 1 ? 'year' : 'years'} this rhythm reaches about ${mg(plan.endDose)}: ${shape}.`;
}
const daysIn = plan => (Date.parse(plan.endISO) - Date.parse(plan.startISO)) / 86400000;

/**
 * Where the rhythm leads: one plain headline, then a hairline row for each
 * cycle (or each year, when no holds are planned).
 */
export function CycleTimeline({ start, startISO, strategy, compare, compareLabel = 'your saved draft' }) {
  const [showAll, setShowAll] = useState(false);
  const title = useId();
  const plan = useMemo(() => cyclePlan(start, strategy, startISO), [start, strategy, startISO]);
  const other = useMemo(() => compare ? cyclePlan(compare.start ?? start, compare.strategy, compare.startISO ?? startISO) : null,
    [compare, start, startISO]);
  if (!plan || plan.issue || !plan.cuts) return null;
  const rows = plan.every
    ? plan.cycles.map(cycle => ({
      key: `cycle-${cycle.number}`,
      title: `Cycle ${cycle.number}`,
      dose: `${mg(cycle.from)} → ${mg(cycle.to)}`,
      meta: `${cycle.cuts} ${cycle.cuts === 1 ? 'cut' : 'cuts'}, ${range(cycle.firstISO, cycle.lastISO)}`
        + (cycle.holdUntilISO ? ` · then hold until ${fullDate.format(new Date(cycle.holdUntilISO))}` : ''),
    }))
    : plan.milestones.map(milestone => ({
      key: `year-${milestone.year}`,
      title: `After ${milestone.year} ${milestone.year === 1 ? 'year' : 'years'}`,
      dose: mg(milestone.dose),
      meta: fullDate.format(new Date(milestone.date)),
    }));
  const visible = showAll ? rows : rows.slice(0, VISIBLE_ROWS);
  const difference = other?.arrivalISO && plan.arrivalISO ? compareWords(other.arrivalISO, plan.arrivalISO) : '';
  const long = plan.endISO && daysIn(plan) > HORIZON_DAYS;
  return <section className="cycle-plan" aria-labelledby={title}>
    <h3 id={title} className="cycle-plan__title">Where this rhythm leads</h3>
    <p className="cycle-plan__lede num" aria-live="polite">{planHeadline(plan)}</p>
    <p className="cycle-plan__note num">
      {plan.arrivalISO ? `Reaches ${mg(plan.target)} around ${when(plan.arrivalISO)}` : `Last cut shown in ${when(plan.endISO)}`}
      {difference && `, ${difference} than ${compareLabel}`}.
      {plan.finalReview && ' The final step to 0 mg needs prescriber review.'}
    </p>
    {plan.endpointPending && <p className="cycle-plan__note">
      To see the last step to 0 mg, enter the smallest dose change you can measure, or choose a lower goal above 0 mg.
    </p>}
    {long && <p className="cycle-plan__note">Past four years this is a rough sketch. Real tapers are redrawn as they go.</p>}
    {rows.length > 0 && <ol className="cycle-plan__rows">
      {visible.map(row => <li key={row.key} className="cycle-plan__row">
        <span className="cycle-plan__row-title">{row.title}</span>
        <span className="cycle-plan__dose num">{row.dose}</span>
        <span className="cycle-plan__meta num">{row.meta}</span>
      </li>)}
    </ol>}
    {rows.length > VISIBLE_ROWS && <button type="button" className="margin-link cycle-plan__more" aria-expanded={showAll}
      onClick={() => setShowAll(value => !value)}>
      {showAll ? 'Show fewer' : `Show all ${rows.length} ${plan.every ? 'cycles' : 'years'}`}
    </button>}
  </section>;
}

/** Strategy fields from the four dials, for a plain strategy object. */
export function applyRhythm(strategy, patch, start) {
  const next = { ...strategy };
  if ('cut' in patch) {
    if (next.shape === 'linear') next.amount = start * patch.cut / 100;
    else next.percent = patch.cut;
  }
  if ('weeks' in patch) next.intervalDays = patch.weeks * 7;
  if ('every' in patch) next.restEvery = patch.every;
  if ('holdWeeks' in patch) next.restLengthDays = patch.holdWeeks * 7;
  return next;
}

export function rhythmValues(strategy, start) {
  const cut = strategy.shape === 'linear' ? (start > 0 ? strategy.amount * 100 / start : 0) : strategy.percent;
  return {
    cut: Math.round((cut || 0) * 100) / 100,
    weeks: Math.round(strategy.intervalDays / 7 * 100) / 100,
    every: strategy.restEvery > 0 ? strategy.restEvery : 0,
    holdWeeks: Math.round((strategy.restLengthDays > 0 ? strategy.restLengthDays : 28) / 7 * 100) / 100,
  };
}

/** Why a projection stopped before its goal, in words. */
function unfinishedReason(plan) {
  if (plan.endpointPending) return 'the last step to 0 mg needs the smallest dose change you can measure.';
  if (plan.limitedByPrecision) return 'the next cut is too small to show at 0.001 mg.';
  if (plan.horizonExceeded) return 'the goal falls past the end of this view.';
  return 'the projection stops here.';
}

/**
 * Try other numbers against a route that is already being tracked. Every
 * change stays on this screen: nothing is saved and the route is untouched.
 */
export function WhatIf({ start, startISO, strategy: saved, firstCutISO, route, onAdjust }) {
  const [changes, setChanges] = useState({});
  const strategy = useMemo(() => normalizeStrategy(saved), [saved]);
  const title = useId();
  const tried = useMemo(() => applyRhythm(strategy, changes, start), [strategy, changes, start]);
  // The baseline is the tracked route itself (its holds and step edits included) when Path passes it in.
  const base = useMemo(() => route ?? cyclePlan(start, strategy, startISO, { firstCutISO }), [route, start, strategy, startISO, firstCutISO]);
  const next = useMemo(() => cyclePlan(start, tried, startISO, { firstCutISO }), [start, tried, startISO, firstCutISO]);
  if (!base || base.issue || !base.cuts) return null;
  const changed = Object.keys(changes).length > 0;
  const line = plan => !plan || plan.issue || !plan.cuts ? 'These numbers do not draw a route.'
    : plan.arrivalISO ? `About ${spanWords(startISO, plan.arrivalISO)}, reaching ${mg(plan.target)} around ${when(plan.arrivalISO)}.`
    : `About ${mg(plan.endDose)} by ${when(plan.endISO)}, not yet at ${mg(plan.target)}: ${unfinishedReason(plan)}`;
  const difference = base.arrivalISO && next?.arrivalISO ? compareWords(base.arrivalISO, next.arrivalISO) : '';
  return <details className="what-if">
    <summary aria-describedby={`${title}-note`}>Try other numbers</summary>
    <p className="what-if__note" id={`${title}-note`}>
      Move these to see how the timing would change. Nothing is saved, and your route stays as it is.
    </p>
    <RhythmSliders values={rhythmValues(tried, start)} showCut={strategy.shape !== 'gentle'}
      cutUnit={strategy.shape === 'linear' ? 'of today’s dose, each time' : 'of current dose'}
      onChange={patch => setChanges(previous => ({ ...previous, ...patch }))} />
    {strategy.shape === 'gentle' && <p className="what-if__note">This route follows a gentle curve, so its cut size stays as it is here.</p>}
    <dl className="what-if__compare num" aria-live="polite">
      <div><dt>Your route from today</dt><dd>{line(base)}</dd></div>
      <div><dt>With these numbers</dt><dd>{changed ? <>{line(next)}{difference && ` That is ${difference}.`}</> : 'Move a slider to compare.'}</dd></div>
    </dl>
    <p className="what-if__actions">
      {changed && <button type="button" className="margin-link" onClick={() => setChanges({})}>Back to my numbers</button>}
      {onAdjust && <button type="button" className="margin-link" onClick={onAdjust}>Change the route on the map table →</button>}
    </p>
  </details>;
}
