import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  projectFuture, fmtDose, currentDose, prettyDate,
  paceSentence, firstCutOf, todayISO, nextChange, activeHold, openRestPoint, restorationOptions,
} from './model.js';
import { FINAL_STEP_REVIEW, HORIZON_LABEL, normalizeStrategy, GENTLE_PACES, restSentence, ROUTE_SHAPES,
  shapeSentence, startingPercentToMg, paceCaution, routeIssue } from './route.js';
import { DayStepper } from './NotebookFields.jsx';
import { formulationIssue, FORMULATION_REVIEW, measureDose, tidy } from './measurement.js';
import { validDraftEndpoint } from './planner.js';
import PlannerPreview, { DraftEndpoint, PaceSlider } from './PlannerPreview.jsx';
import { FormulationFields, SlotFields } from './Measurement.jsx';
import { capitalize, doseLabel, measureInWords } from './doseContext.js';
import { breakdownDose } from './pieces.js';
import { MeasureNotes } from './MeasureGuide.jsx';
import { CompoundingExplanation, MicroDisclosure, PaceCaution, RestPointForm } from './Safety.jsx';
import { SCOPE_RECORD_ONLY, taperClassFor } from './drugClasses.js';
import RouteHelper from './RouteHelper.jsx';

/**
 * The Map Table — the Plan tab. Not settings; the map room.
 * Three layers, in reading order:
 *   1. Current route — the road being walked. Visibly the active plan.
 *   2. Draft changes — a workshop. Nothing here is live until committed.
 *   3. Route options — other shapes for the same road, none of them ranked.
 * The spine: current → draft → compare → review → commit.
 */

const SCHEDULES = [
  { id: 'morning', times: ['morning'], label: 'once, in the morning' },
  { id: 'evening', times: ['evening'], label: 'once, in the evening' },
  { id: 'split', times: ['morning', 'evening'], label: 'morning and evening' },
  { id: 'three', times: ['morning', 'midday', 'evening'], label: 'three times a day' },
  { id: 'bedtime', times: ['bedtime'], label: 'at bedtime' },
  { id: 'four', times: ['morning', 'midday', 'evening', 'bedtime'], label: 'four times a day' },
  { id: 'as-needed', times: ['as needed'], label: 'as needed' },
];

const STRATEGY_FIELDS = [
  'shape', 'percent', 'amount', 'pace', 'minCut', 'intervalDays',
  'distribution', 'sliceEveryDays', 'restEvery', 'restLengthDays', 'initialHoldDays', 'targetDose',
  'minStepFloor', 'formulation', 'slots', 'targetSlot',
];

function arrivalWord(future) {
  if (future.openEnded) return 'after stabilization';
  if (future.earliestISO) return `${HORIZON_LABEL} · ${prettyDate(future.earliestISO)}`;
  return future.issue || (future.horizonExceeded ? 'beyond the four-year horizon' : '—');
}

/**
 * The route shapes, each drawn as the same descent: same start, same end,
 * same number of days. Only the shape of the steps changes between cards,
 * so the drawings can be told apart at a glance. The dashed line is a
 * straight run from start to end, for comparison.
 */
const SHAPE_STEPS = { linear: 6, percent: 6, gentle: 9 };

function stairs(shape) {
  const steps = SHAPE_STEPS[shape];
  const W = 96, H = 60, padX = 6, padY = 8;
  const top = 1, bottom = 0.03;
  const val = (i) => (shape === 'linear'
    ? top - (i * (top - bottom)) / steps
    : top * Math.pow(bottom / top, i / steps));
  const x = (i) => padX + (i * (W - 2 * padX)) / steps;
  const y = (v) => padY + (1 - v) * (H - 2 * padY);
  let d = `M ${x(0)} ${y(val(0))}`;
  for (let i = 1; i <= steps; i++) d += ` H ${x(i)} V ${y(val(i))}`;
  return { d, W, H, start: [x(0), y(val(0))], end: [x(steps), y(val(steps))] };
}

function MethodArt({ shape }) {
  const a = stairs(shape);
  return (
    <svg className="method__art" viewBox={`0 0 ${a.W} ${a.H}`} aria-hidden="true">
      <line className="method__base" x1="4" y1={a.H - 6} x2={a.W - 4} y2={a.H - 6} />
      {shape !== 'linear' && (
        <line className="method__ref" x1={a.start[0]} y1={a.start[1]} x2={a.end[0]} y2={a.end[1]} />
      )}
      <path className="method__line" d={a.d} />
      <circle className="method__dot" cx={a.start[0]} cy={a.start[1]} r="2.6" />
    </svg>
  );
}

const METHODS = ['percent', 'linear', 'gentle'];

/** The real first step for this shape, from the dose you are on today. */
function methodFigure(state, draft, shape) {
  if (shape === 'linear') return `${fmtDose(draft.amount)} every time`;
  return `first cut ${fmtDose(firstCutOf(state, { ...draft, shape }))}, then smaller`;
}

/** A labeled row on the table: a fact of the route, quietly editable. */
function Fact({ label, children }) {
  return (
    <div className="fact">
      <span className="fact__label">{label}</span>
      <span className="fact__control">{children}</span>
    </div>
  );
}

/** Layer 1 — the road being walked. */
function CurrentRoute({ state, actions }) {
  const dose = currentDose(state);
  const origin = state.events[0];
  const hold = activeHold(state);
  const next = nextChange(state);
  const strat = normalizeStrategy(state.strategy);
  const future = projectFuture(state);
  const times = state.doseSchedule || ['morning'];
  const [confirmPause, setConfirmPause] = useState(false);
  const [restoreDose, setRestoreDose] = useState('');
  const restoreChoices = restorationOptions(state);

  let nextLine;
  if (hold?.isOpenEnded) {
    nextLine = `Open-Ended Rest Point at ${fmtDose(hold.dose)} since ${prettyDate(hold.date)}.`;
  } else if (state.pausedSince) {
    nextLine = `Paused since ${prettyDate(state.pausedSince)}. The road ahead waits — your days still count.`;
  } else if (hold) {
    nextLine = `Resting until ${prettyDate(hold.endsOn)} — part of the route.`;
  } else if (state.routePlanned === false) {
    nextLine = 'No changes planned — you are keeping a record. Draw a draft below whenever you want to talk one over with your prescriber.';
  } else if (next) {
    nextLine = `Next step: ${fmtDose(next.dose)} on ${prettyDate(next.date)}.`;
  } else if (future.arrivalISO) {
    nextLine = 'No further steps drawn — the route has arrived.';
  } else {
    nextLine = 'No further steps are visible.';
  }

  return (
    <section className="plan-section">
      <h2 className="plan-section__title">Current route</h2>
      <div className="route-card num">
        <div className="route-card__dose">{state.doseSchedule?.includes('as needed')
          ? 'As-needed dosing' : state.baselineRecorded === false ? 'No recorded baseline' : `${fmtDose(dose)} recorded baseline`}</div>
        <div className="route-card__meta">
          {state.medication} · {state.baselineRecorded === false
            ? `record started on ${prettyDate(state.startDate)}`
            : `set out at ${fmtDose(origin?.dose)} on ${prettyDate(state.startDate)}`}
          {state.routePlanned === false ? '' : strat.targetDose > 0 ? ` · headed for ${fmtDose(strat.targetDose)}` : ' · headed for zero'}
          {times.length > 1 && ` · ${times.join(', ')}`}
        </div>
        {state.routePlanned !== false && (
          <p className="route-card__shape">
            {shapeSentence(strat)} {paceSentence(state, strat)} {restSentence(strat)}
          </p>
        )}
        <p className="route-card__next">
          {nextLine}
          {future.earliestISO && ` ${HORIZON_LABEL} — ${prettyDate(future.earliestISO)}.`}
          {future.issue && ` ${future.issue}`}
          {future.limitedByPrecision && ' The next change is too small to show at 0.001 mg precision.'}
        </p>
        {future.relativeSteps?.length > 0 && <details>
          <summary>Steps after stabilization</summary>
          <ol className="num">{future.relativeSteps.map(step => <li key={step.relative}>{step.relative} · {fmtDose(step.dose)}
            {step.finalReview && ` · ${FINAL_STEP_REVIEW}`}</li>)}</ol>
        </details>}
        <p className="route-card__keep">Past days are preserved. Changes only redraw the road ahead.</p>
        <div className="route-card__tools">
          {hold?.isOpenEnded ? <button className="margin-link" onClick={actions.resumeRoute}>End Rest Point and redraw from today</button>
            : state.routePlanned === false ? null : state.pausedSince ? (
            <button className="margin-link" onClick={actions.resumeRoute}>
              resume the route — the pencil redraws from today
            </button>
          ) : confirmPause ? (
            <span className="fact__pair">
              <span className="fact__unit">pause reductions until you resume?</span>
              <button className="margin-link" onClick={() => { actions.pauseRoute(); setConfirmPause(false); }}>pause</button>
              <button className="margin-link" onClick={() => setConfirmPause(false)}>never mind</button>
            </span>
          ) : (
            <button className="margin-link" onClick={() => setConfirmPause(true)}>pause the route</button>
          )}
          {restoreChoices.length > 0 && <details>
            <summary>Route Restoration</summary>
            <p>Stepping back to a prior dose is a recognized option when withdrawal symptoms flare. Contact your prescriber before taking a higher dose than currently prescribed.</p>
            <label className="welcome__field">Previously tolerated dose
              <select value={restoreDose} onChange={event => setRestoreDose(event.target.value)}>
                <option value="">Select a dose</option>
                {restoreChoices.map(amount => <option key={amount} value={amount}>{fmtDose(amount)}</option>)}
              </select>
            </label>
            <button className="door" disabled={!restoreDose} onClick={() => {
              if (window.confirm('Stepping back to a prior dose is a recognized option when withdrawal symptoms flare. Contact your prescriber before taking a higher dose than currently prescribed. Log this restoration?')) {
                actions.restoreRoute(Number(restoreDose));
                setRestoreDose('');
              }
            }}>Log Route Restoration</button>
          </details>}
        </div>
      </div>
    </section>
  );
}

/** Layer 3 — other shapes for the same road. Never ranked. */
function RouteOptions({ state, onLoad, onOpenHelper }) {
  const base = normalizeStrategy(state.strategy);
  const dose = currentDose(state);
  const pct = base.shape === 'percent' ? base.percent
    : base.shape === 'gentle' ? (GENTLE_PACES[base.pace]?.percent ?? 5)
    : (dose > 0 ? Math.round((base.amount / dose) * 1000) / 10 : 9);

  const options = [
    {
      id: 'slower',
      label: 'Slower draft',
      strategy: {
        ...base, shape: 'percent',
        percent: Math.max(1, Math.round(pct * 0.6 * 10) / 10),
        intervalDays: Math.min(56, Math.round((base.intervalDays * 1.5) / 7) * 7),
        distribution: 'step', initialHoldDays: 0, restEvery: 0,
      },
    },
    {
      id: 'steady',
      label: 'Steady percentage draft',
      strategy: { ...base, shape: 'percent', percent: pct, distribution: 'step', initialHoldDays: 0, restEvery: 0 },
    },
    {
      id: 'fixed',
      label: 'Fixed-step draft',
      strategy: {
        ...base, shape: 'linear',
        amount: Math.max(0.1, Math.round(dose * (pct / 100) * 100) / 100),
        distribution: 'step', initialHoldDays: 0, restEvery: 0,
      },
    },
    {
      id: 'micro',
      label: 'Smaller-step draft',
      strategy: { ...base, shape: 'percent', percent: pct, distribution: 'micro', initialHoldDays: 0, restEvery: 0 },
    },
    {
      id: 'holdFirst',
      label: 'Hold-first draft',
      strategy: {
        ...base, shape: 'percent',
        percent: Math.max(1, Math.round((pct / 2) * 10) / 10),
        intervalDays: 14, distribution: 'step', initialHoldDays: 28, restEvery: 0,
      },
    },
  ];

  return (
    <section className="plan-section">
      <h2 className="plan-section__title">Route options</h2>
      <p className="plan-section__note">
        Other shapes for the same road. None of them is ranked or recommended —
        each is one possible structure, a draft to review with your prescriber or care team.
      </p>
      <div className="draft-cards">
        {options.map(opt => {
          const future = projectFuture(state, undefined, opt.strategy);
          const rest = restSentence(opt.strategy);
          return (
            <div className="draft-card" key={opt.id}>
              <div className="draft-card__name">{opt.label}</div>
              <p className="draft-card__term">{ROUTE_SHAPES[opt.strategy.shape].term}</p>
              <p className="draft-card__pace">{paceSentence(state, opt.strategy)}</p>
              {rest && <p className="draft-card__pace">{rest}</p>}
              <p className="draft-card__why">{shapeSentence(opt.strategy)}</p>
              <p className="draft-card__arrival">
                Target {fmtDose(opt.strategy.targetDose)}{' '}
                {arrivalWord(future)} · {future.horizonExceeded ? 'more than ' : ''}{future.reductionsRemaining} reductions.
              </p>
              <button className="door" onClick={() => onLoad(opt.strategy)}>
                load into draft changes
              </button>
            </div>
          );
        })}
      </div>
      <div className="maptable__tools">
        <button className="door" onClick={onOpenHelper}>
          describe the route in your own words →
        </button>
      </div>
    </section>
  );
}

export default function MapTable({ state, today, actions, onOpenCalculator, reviewDraft }) {
  const [draft, setDraft] = useState(() => normalizeStrategy(reviewDraft || state.strategy));
  const [targetInput, setTargetInput] = useState(() => draft.targetDose > 0 ? String(draft.targetDose) : null);
  const [confirming, setConfirming] = useState(Boolean(reviewDraft));
  const [helperOpen, setHelperOpen] = useState(false);
  const [restOpen, setRestOpen] = useState(false);
  const [medicationError, setMedicationError] = useState('');
  const reviewHeading = useRef(null);

  useEffect(() => {
    if (confirming) reviewHeading.current?.focus();
  }, [confirming]);

  const dose = currentDose(state);
  const origin = state.events[0];
  const cur = normalizeStrategy(state.strategy);

  const drafted = useMemo(
    () => projectFuture(state, today, draft),
    [state, today, draft]
  );
  const validTarget = validDraftEndpoint(targetInput);
  const changed = !validTarget || Boolean(draft.anchor) || state.routePlanned === false ||
    STRATEGY_FIELDS.some(f => draft[f] !== cur[f]);
  const firstStep = drafted.steps[0];
  const baseline = draft.anchor?.dose ?? dose;
  const draftIssue = !validTarget || !(baseline > draft.targetDose) ? 'Enter a target below the starting daily dose.'
    : routeIssue(baseline, draft) || formulationIssue(draft, baseline);
  const drugClass = taperClassFor(state.medication, state.drugClass);
  const firstMeasure = firstStep && !draftIssue
    ? measureInWords(firstStep.dose, draft, baseline, baseline, state.medication) : null;
  const firstPieces = firstMeasure && breakdownDose(firstStep.dose, baseline, draft, baseline, state.medication);
  const faster = drugClass === 'benzodiazepine' && !draftIssue && paceCaution(baseline, drafted.steps);
  const updateDraft = patch => setDraft(previous => ({ ...previous, ...patch }));

  const scheduleId =
    SCHEDULES.find(s => s.times.join(',') === (state.doseSchedule || ['morning']).join(','))?.id || 'morning';

  const loadDraft = (strategy) => {
    const next = normalizeStrategy(strategy);
    setDraft(next);
    setTargetInput(next.targetDose > 0 ? String(next.targetDose) : null);
    setConfirming(false);
    window.scrollTo({ top: 0 });
  };

  if (!drugClass) return <div className="page maptable">
    <h1 className="maptable__title">{state.medication} record</h1>
    <p>{SCOPE_RECORD_ONLY}</p>
    <p>To plan for a different medication, add a profile in Settings.</p>
  </div>;

  if (helperOpen) {
    return (
      <RouteHelper
        state={state}
        onClose={() => setHelperOpen(false)}
        onAdopt={(strategy) => { loadDraft(strategy); setHelperOpen(false); }}
      />
    );
  }

  return (
    <div className="page maptable">
      <div className="maptable__threshold">
        <div>
          <h1 className="maptable__title">Map table</h1>
          <p className="maptable__notice">
            This is a route draft, not medical advice. Review changes with your
            prescriber or care team.
          </p>
          <button className="door maptable-calculator-link" type="button" onClick={onOpenCalculator}>
            Taper calculator
          </button>
        </div>
      </div>

      <CurrentRoute state={state} actions={actions} />

      {/* ── Layer 2: the workshop ── */}
      <section className="plan-section plan-section--draft">
        <h2 className="plan-section__title">Draft changes</h2>
        <p className="plan-section__note">
          Review your draft before tracking it. Past days stay recorded.
        </p>

        <div className="facts">
          <Fact label="Medication">
            <input
              type="text"
              aria-label="Medication name"
              key={state.medication}
              defaultValue={state.medication}
              onBlur={event => {
                const name = event.target.value.trim();
                setMedicationError('');
                if (name && taperClassFor(name, drugClass) === drugClass) {
                  if (name !== state.medication) actions.setMedication(name);
                } else {
                  event.target.value = state.medication;
                  if (name) setMedicationError('To plan for a different medication class, add a profile in Settings.');
                }
              }}
            />
            {medicationError && <p role="status">{medicationError}</p>}
          </Fact>
          <Fact label="Where you set out">
            <span className="fact__pair">
              <input
                key={`origin-${origin?.dose}`}
                type="number" step="0.5" min="0" inputMode="decimal"
                defaultValue={state.baselineRecorded === false ? '' : origin?.dose ?? 0}
                onBlur={(e) => {
                  const v = parseFloat(e.target.value);
                  if (v >= 0 && (v !== origin?.dose || state.baselineRecorded === false)) actions.editOrigin({ dose: v });
                }}
              />
              <span className="fact__unit">mg</span>
              <DayStepper label="Set out on" value={state.startDate} weeks
                max={state.events[1]?.date ?? todayISO()}
                onChange={value => actions.editOrigin({ date: value })} />
            </span>
          </Fact>
          <Fact label="Where you are today">
            <span className="fact__pair">
              <input
                key={`dose-${dose}`}
                type="number" step="0.1" min="0" inputMode="decimal"
                defaultValue={state.baselineRecorded === false && dose === 0 ? '' : dose}
                onBlur={(e) => {
                  const v = parseFloat(e.target.value);
                  if (Number.isFinite(v) && v >= 0 && v !== dose) actions.adjustDoseToday(v);
                }}
              />
              <span className="fact__unit">mg</span>
            </span>
          </Fact>
          <Fact label="Taken">
            <select
              value={scheduleId}
              onChange={(e) => {
                const s = SCHEDULES.find(x => x.id === e.target.value);
                if (s) actions.setDoseSchedule(s.times);
              }}
            >
              {SCHEDULES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </Fact>
        </div>
        <DraftEndpoint value={targetInput} onChange={value => {
          setTargetInput(value);
          updateDraft({ targetDose: Number(value) });
        }} />
        <details className="clinical-details">
          <summary>Formulation and dose slots</summary>
          <FormulationFields value={draft.formulation} onChange={formulation => updateDraft({ formulation })} />
          <SlotFields strategy={draft} onChange={updateDraft} />
        </details>

        {/* the shape of the descent */}
        <div className="method-row" role="group" aria-label="Route shape">
          {METHODS.map(shape => (
            <button
              key={shape}
              type="button"
              className={`method ${draft.shape === shape ? 'is-chosen' : ''}`}
              aria-pressed={draft.shape === shape}
              onClick={() => setDraft({ ...draft, shape })}
            >
              <MethodArt shape={shape} />
              <span className="method__body">
                <span className="method__name">{ROUTE_SHAPES[shape].title}</span>
                <span className="method__hint">{ROUTE_SHAPES[shape].term}</span>
                <span className="method__figure">{methodFigure(state, draft, shape)}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="plan-section__note">{shapeSentence(draft)}</p>

        {draft.shape === 'percent' && <PaceSlider label="Percent reduction"
          min={2} max={20} step={0.5} value={draft.percent} unit="%"
          onChange={percent => updateDraft({ percent })} />}
        {draft.shape === 'percent' && <CompoundingExplanation />}
        {draft.shape === 'percent' && targetInput === null && <label className="welcome__field">
          Minimum measurable step (mg)
          <input type="number" min="0.000001" step="any" value={draft.minStepFloor || ''}
            onChange={event => updateDraft({ minStepFloor: Number(event.target.value) })} />
        </label>}
        {draft.shape === 'linear' && (
          <div className="clinical-fields">
            <label className="welcome__field">Fixed amount (mg)
              <input type="number" min="0" step="any" value={draft.amount || ''}
                onChange={event => updateDraft({ amount: Number(event.target.value) })} />
            </label>
            <label className="welcome__field">Percent of starting dose
              <input type="number" min="0" step="any" disabled={!baseline}
                value={baseline && draft.amount ? tidy(draft.amount / baseline * 100) : ''}
                onChange={event => updateDraft({ amount: startingPercentToMg(baseline, Number(event.target.value)) })} />
            </label>
          </div>
        )}
        {draft.shape === 'gentle' && (
          <>
            <div className="fact">
              <span className="fact__label">Pace of the curve</span>
              <select
                value={draft.pace}
                onChange={(e) => setDraft({ ...draft, pace: e.target.value })}
              >
                {Object.entries(GENTLE_PACES).map(([id, p]) => (
                  <option key={id} value={id}>{p.label}</option>
                ))}
              </select>
            </div>
            <div className="dial">
              <label>
                <span>Smallest step the curve will draw</span>
                <span>{fmtDose(draft.minCut)}</span>
              </label>
              <input
                type="range" min="0.05" max="0.5" step="0.05"
                value={draft.minCut}
                onChange={(e) => setDraft({ ...draft, minCut: parseFloat(e.target.value) })}
              />
            </div>
          </>
        )}

        <PaceSlider label="Step length" min={1} max={8} value={tidy(draft.intervalDays / 7)} unit="weeks"
          onChange={weeks => updateDraft({ intervalDays: weeks * 7 })} />

        <PlannerPreview start={baseline} startDate={draft.anchor?.date ?? today} strategy={draft}
          enabled={validTarget} relative={drafted.openEnded} benzodiazepine={drugClass === 'benzodiazepine'}
          onPace={({ percent, days }) => updateDraft({ shape: 'percent', percent, intervalDays: days })} />

        {/* how each cut lands, and where the route rests */}
        <div className="rest-row">
          <span className="fact__label">Each cut lands</span>
          <button
            className={`chip ${draft.distribution === 'step' ? 'is-chosen' : ''}`}
            onClick={() => setDraft({ ...draft, distribution: 'step' })}
          >
            all at once
          </button>
          <button
            className={`chip ${draft.distribution === 'micro' ? 'is-chosen' : ''}`}
            onClick={() => setDraft({ ...draft, distribution: 'micro' })}
          >
            in smaller steps
          </button>
          {draft.distribution === 'micro' && (
            <select aria-label="Small-step timing" value={draft.sliceEveryDays}
              onChange={event => setDraft({ ...draft, sliceEveryDays: Number(event.target.value) })}>
              <option value={7}>About once a week</option>
              <option value={3}>About twice a week</option>
              <option value={1}>Up to once a day</option>
            </select>
          )}
        </div>
        {draft.distribution === 'micro' && <MicroDisclosure />}

        <div className="rest-row">
          <span className="fact__label">Planned rest points</span>
          <select
            value={draft.restEvery}
            onChange={(e) => setDraft({ ...draft, restEvery: parseInt(e.target.value, 10) })}
          >
            <option value={0}>none — holds added as needed</option>
            <option value={2}>after every 2 cuts</option>
            <option value={3}>after every 3 cuts</option>
            <option value={4}>after every 4 cuts</option>
          </select>
          {draft.restEvery > 0 && (
            <select
              value={draft.restLengthDays}
              onChange={(e) => setDraft({ ...draft, restLengthDays: parseInt(e.target.value, 10) })}
            >
              <option value={14}>2 weeks each</option>
              <option value={28}>4 weeks each</option>
              <option value={42}>6 weeks each</option>
            </select>
          )}
        </div>

        <div className="draft-sentence">
          <span className="figure">{paceSentence(state, draft)}</span>{' '}
          {restSentence(draft) && <>{restSentence(draft)}{' '}</>}
          Target {fmtDose(draft.targetDose)}{' '}
          <span className="figure">{draftIssue ? 'Review the draft inputs' : arrivalWord(drafted)}</span>
          {' '}— <span className="figure">{drafted.horizonExceeded ? 'more than ' : ''}{drafted.reductionsRemaining}</span> reductions
          from here. {drafted.limitedByPrecision && 'The next change is below the projection’s dose precision.'}
          {draft.anchor && !drafted.openEnded && ` Draft starts at ${fmtDose(draft.anchor.dose)} on ${prettyDate(draft.anchor.date)}.`}
        </div>

        {firstMeasure && <div className="first-step-measure">
          <p className="first-step-measure__label">First step, measured</p>
          <p className="first-step-measure__dose num">{doseLabel(firstMeasure.mg)} · {prettyDate(firstStep.date)}</p>
          <p className="first-step-measure__words num">{capitalize(firstMeasure.text)}</p>
          {firstPieces && <MeasureNotes breakdown={firstPieces} onOpenGuide={actions.openMeasuring} />}
        </div>}

        {faster && changed && <PaceCaution />}
        {draftIssue && changed && <p className="caution" role="status">{draftIssue}</p>}
        {drafted.steps.concat(drafted.relativeSteps || []).some(step => step.finalReview) && <p className="caution">{FINAL_STEP_REVIEW}</p>}

        <div className="maptable__tools">
          {restOpen ? (
            <RestPointForm openAllowed={!openRestPoint(state)} onCancel={() => setRestOpen(false)}
              onSave={values => { actions.addRestPoint(values); setRestOpen(false); }} />
          ) : (
            <button className="door" onClick={() => setRestOpen(true)}>add a rest point from today</button>
          )}
        </div>

        {confirming ? (
          <>
            <div className="commit-summary">
              <h3 tabIndex={-1} ref={reviewHeading}>Review before tracking</h3>
              {firstStep && !draftIssue ? (
                <>Your next step becomes {fmtDose(firstStep.dose)} on {prettyDate(firstStep.date)}. </>
              ) : null}
              {!draftIssue && drafted.earliestISO && <p className="num">{HORIZON_LABEL} · {prettyDate(drafted.earliestISO)}</p>}
              {!draftIssue && firstStep && measureDose(firstStep.dose, baseline, draft, baseline).review &&
                <p className="caution">{FORMULATION_REVIEW}</p>}
              The old route is kept, quietly, in your record.
              <span className="commit-summary__keep">
                Committing redraws only the future. It does not erase holds,
                notes, storms, or days already marked.
              </span>
            </div>
            <div className="maptable__actions">
              <button className="door" onClick={() => setConfirming(false)}>keep drafting</button>
              <button
                className="door door--primary"
                disabled={Boolean(draftIssue)}
                onClick={() => {
                  actions.commitStrategy(draft);
                  setDraft(({ anchor, ...strategy }) => strategy);
                  setConfirming(false);
                }}
              >
                track this route
              </button>
            </div>
          </>
        ) : (
          <div className="maptable__actions">
            <button
              className="door"
              disabled={!changed}
              style={!changed ? { opacity: 0.4, cursor: 'default' } : undefined}
              onClick={() => loadDraft(state.strategy)}
            >
              Discard Draft Changes
            </button>
            <button
              className="door door--primary"
              disabled={!changed || Boolean(draftIssue)}
              style={!changed ? { opacity: 0.4, cursor: 'default' } : undefined}
              onClick={() => setConfirming(true)}
            >
              review changes →
            </button>
          </div>
        )}
      </section>

      <RouteOptions state={state} onLoad={loadDraft} onOpenHelper={() => setHelperOpen(true)} />
    </div>
  );
}
