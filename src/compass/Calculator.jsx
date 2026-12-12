import React, { useEffect, useMemo, useRef, useState } from 'react';
import { fmtDose, todayISO } from './model.js';
import { FINAL_STEP_REVIEW, HORIZON_LABEL, MEASURABLE_FLOOR_REQUIRED, paceCaution, projectRoute, routeIssue, ROUTE_SHAPES,
  startingPercentToMg, strategyFromCalculator } from './route.js';
import { DayStepper } from './NotebookFields.jsx';
import { formulationIssue, FORMULATION_REVIEW, incrementMg, measureDose, tidy } from './measurement.js';
import { FormulationFields, SlotFields } from './Measurement.jsx';
import { breakdownDose } from './pieces.js';
import { MeasureNotes, PieceLines } from './MeasureGuide.jsx';
import PlannerPreview, { DraftEndpoint, SaveDraftButton } from './PlannerPreview.jsx';
import ProjectionCalendar from './ProjectionCalendar.jsx';
import { draftProjection, validDraftEndpoint } from './planner.js';
import { CompoundingExplanation, MicroDisclosure, PaceCaution } from './Safety.jsx';
import { CycleTimeline, RhythmSliders } from './CyclePlan.jsx';
import { rhythmSentence } from './cyclePlan.js';
import { CLASSES, SCOPE_RECORD_ONLY, TAPER_SCOPE } from './drugClasses.js';
import { findMedication, medicationsForClass } from './medications.js';
import { ASAM_EQUIVALENTS, convertEquivalent } from './equivalents.js';
import './calculator.css';

const DECIMALS = 3;
const DOSE_STEP = 10 ** -DECIMALS;
const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: DECIMALS });
const fullDateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});
const formatDate = date => fullDateFormat.format(new Date(date));
const formatDose = dose => `${numberFormat.format(dose)} mg`;
const example = { shape: 'linear', start: '10', target: '8', reduction: '0.5', interval: '14' };
const calculatorShapes = ['linear', 'percent'];

function initialInputs(draft, record) {
  // A record with no saved draft opens on its own dose and its medication's starting pace.
  if (!draft && record?.dose > 0) {
    const pace = record.medication && findMedication(record.medication)?.pace;
    draft = { dose: record.dose, strategy: pace ? { shape: 'percent', percent: pace.percent, intervalDays: pace.days } : undefined };
  }
  if (draft?.inputs) {
    const { target, ...inputs } = draft.inputs;
    return { ...inputs, target: target === '' || Number(target) > 0 ? String(target) : null };
  }
  const strategy = draft?.strategy;
  return {
    start: String(draft?.dose ?? ''), target: strategy?.targetDose > 0 ? String(strategy.targetDose) : null, startDate: todayISO(), isExample: false,
    reduction: String((strategy?.shape === 'linear' ? strategy.amount : strategy?.percent) ?? 5),
    interval: String(strategy?.intervalDays ?? 28),
    shape: strategy?.shape ?? 'percent', distribution: strategy?.distribution ?? 'step',
    sliceEveryDays: strategy?.sliceEveryDays ?? 7,
    minStepFloor: strategy?.minStepFloor || '',
    restEvery: strategy?.restEvery || '', restLength: strategy?.restLengthDays || '',
    formulation: strategy?.formulation, slots: strategy?.slots, targetSlot: strategy?.targetSlot,
  };
}

function NumberField({ id, label, value, onChange, unit, min = DOSE_STEP, max, step = DOSE_STEP,
  required = true, disabled = false, invalid = false, inputRef, hintId }) {
  return (
    <div className="calculator-field">
      <label htmlFor={id}>{label}</label>
      <div className="calculator-input">
        <input
          type="number"
          ref={inputRef}
          id={id}
          value={value}
          onChange={event => onChange(event.target.value)}
          min={min}
          max={max}
          step={step}
          required={required}
          disabled={disabled}
          inputMode={step === 1 ? 'numeric' : 'decimal'}
          placeholder="—"
          aria-invalid={invalid || undefined}
          aria-describedby={[unit && `${id}-unit`, hintId, invalid && 'projection-error'].filter(Boolean).join(' ') || undefined}
        />
        {unit && <span id={`${id}-unit`}>{unit}</span>}
      </div>
    </div>
  );
}

function Projection({ result, stale, headingRef, medication, onOpenGuide }) {
  const [showAll, setShowAll] = useState(false);
  const { steps, start, target, startDate, arrivalISO, horizonExceeded, limitedByPrecision, endpointPending, strategy } = result;
  const visibleSteps = (showAll ? steps : steps.slice(0, 5)).map((step, index) => ({
    ...step, measurement: measureDose(step.dose, steps[index - 1]?.dose ?? start, strategy, start),
    breakdown: breakdownDose(step.dose, steps[index - 1]?.dose ?? start, strategy, start, medication?.label),
  }));
  const measurements = Boolean(strategy.formulation?.type || strategy.slots);
  return (
    <section className="calculator-result" aria-labelledby="projection-title">
      <h2 id="projection-title" tabIndex={-1} ref={headingRef}>Hypothetical projection</h2>
      {result.inputs.isExample && <p className="calculator-hint">Sample numbers for illustration.</p>}
      {stale && <p className="calculator-status" role="status">Inputs changed. Update the projection to use the new values.</p>}
      <dl className="calculator-result__facts num">
        <div><dt>Starting dose</dt><dd>{formatDose(start)}</dd></div>
        <div><dt>Target dose</dt><dd>{formatDose(target)}</dd></div>
        <div><dt>Dose changes shown</dt><dd>{steps.length}</dd></div>
      </dl>
      {result.earliest && <p className="calculator-status num">{HORIZON_LABEL} <strong>{formatDate(result.earliest)}</strong></p>}
      {result.drugClass === 'benzodiazepine' && paceCaution(start, steps) && <PaceCaution />}
      {steps.some(step => step.finalReview) && <p className="caution">{FINAL_STEP_REVIEW}</p>}
      {!endpointPending && horizonExceeded && <p className="calculator-status">The projection covers four years. The target falls outside that window.</p>}
      {!endpointPending && limitedByPrecision && <p className="calculator-status">
        The projection ends above the target because the next change is too small to show at 0.001 mg precision.
      </p>}
      {endpointPending && <p className="calculator-status">
        A pharmacist-verified minimum measurable step is needed to estimate the final step to 0 mg.
      </p>}
      {steps.length > 0 && <>
        <ProjectionCalendar start={start} startDate={startDate} steps={steps} />
        <table className="calculator-table" aria-label="Projected daily doses by date">
          <thead><tr><th scope="col">Date</th><th scope="col">Nominal daily dose</th>{measurements && <th scope="col">Measurement</th>}</tr></thead>
          <tbody>
            <tr><td>{formatDate(startDate)} <span>Start</span></td><td>{formatDose(start)}</td>{measurements && <td>—</td>}</tr>
            {visibleSteps.map(step => (
              <tr key={step.date}>
                <td>{formatDate(step.date)} {step.date === arrivalISO && <span>Target</span>}</td>
                <td>{formatDose(step.dose)}</td>
                {measurements && <td>
                  {step.measurement.rounded != null && formatDose(step.measurement.rounded)}
                  {step.breakdown && <PieceLines breakdown={step.breakdown} />}
                  {step.breakdown && <MeasureNotes breakdown={step.breakdown} onOpenGuide={onOpenGuide} />}
                  {!step.breakdown && step.measurement.slots && <div>{Object.entries(step.measurement.slots).map(([name, dose]) => `${name} ${dose} mg`).join(' · ')}</div>}
                  {step.measurement.review && <div className="review-flag">{FORMULATION_REVIEW}</div>}
                  {step.finalReview && <div className="review-flag">{FINAL_STEP_REVIEW}</div>}
                </td>}
              </tr>
            ))}
          </tbody>
        </table>
        {steps.length > 5 && (
          <button className="margin-link calculator-table-toggle" type="button" aria-expanded={showAll}
            onClick={() => setShowAll(value => !value)}>
            {showAll ? 'Show fewer dates' : `Show all ${steps.length} dose changes`}
          </button>
        )}
      </>}
      <p className="calculator-fine-print">Rounded to 0.001 mg for calculation. Check with a pharmacist about what your medication form can measure.</p>
    </section>
  );
}

const equivalenceNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
const DIAZEPAM = ASAM_EQUIVALENTS.find(entry => entry.id === 'diazepam');

function MedicationPicker({ drugClass, selected, onSelect }) {
  const options = medicationsForClass(drugClass);
  if (!options.length) return null;
  return <label className="welcome__field calculator-med-picker">
    Medication
    <select value={selected?.id ?? ''} onChange={event => {
      const entry = options.find(option => option.id === event.target.value);
      if (entry) onSelect(entry);
    }}>
      <option value="" disabled>Choose a medication</option>
      {options.map(entry => <option key={entry.id} value={entry.id}>{entry.label}</option>)}
    </select>
  </label>;
}

/** One line of pharmacology and, for benzodiazepines, a live diazepam-equivalent range. */
function MedicationStrip({ medication, dose, onOpenEquivalents }) {
  if (!medication) return null;
  const row = ASAM_EQUIVALENTS.find(entry => entry.id === medication.id);
  const equivalent = row && dose > 0 ? convertEquivalent(row, DIAZEPAM, dose) : null;
  const low = equivalent && Math.min(equivalent.va, equivalent.ashtonMin);
  const high = equivalent && Math.max(equivalent.va, equivalent.ashtonMax);
  return <section className="calculator-med-strip" aria-label={`${medication.generic} reference`}>
    {row && <p className="calculator-med-strip__equivalent">
      <span className="calculator-med-strip__kicker">Diazepam equivalent</span>{' '}
      {equivalent
        ? <strong className="num">≈ {equivalenceNumber.format(low)}{high - low > 0.05 ? `–${equivalenceNumber.format(high)}` : ''} mg</strong>
        : <span>Enter a starting dose to see the range.</span>}
      {equivalent && <span className="calculator-med-strip__source"> ASAM table (VA/DoD and Ashton estimates)</span>}
      {onOpenEquivalents && <button className="margin-link" type="button" onClick={onOpenEquivalents}>Compare</button>}
    </p>}
    <p className="calculator-med-strip__pace">
      <span className="calculator-med-strip__kicker">Half-life</span> <span className="num">{medication.halfLife}</span>. {medication.paceNote}
    </p>
  </section>;
}

export default function Calculator({ initialDraft, medication, currentDose, drugClass, publicClass, onPublicClassChange, onOpenRoute, onOpenSupport, onOpenEquivalents, onOpenLiquids, onSaveDraft, onReviewDraft, onDraftChange, onOpenGuide }) {
  const [inputs, setInputs] = useState(() => initialInputs(initialDraft, { dose: currentDose, medication }));
  const [showDraftReference, setShowDraftReference] = useState(Boolean(initialDraft?.source));
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [savedInputs, setSavedInputs] = useState(initialDraft?.inputs ? inputs : null);
  const selectedClass = medication ? drugClass : publicClass;
  const [pickedMedication, setPickedMedication] = useState(null);
  const [paceNotice, setPaceNotice] = useState('');
  const knownMedication = medication ? findMedication(medication)
    : pickedMedication?.drugClass === selectedClass ? pickedMedication : null;
  const strategy = strategyFromCalculator(inputs);
  const start = Number(inputs.start);
  const interval = Number(inputs.interval);
  const percent = inputs.shape === 'percent' ? Number(inputs.reduction)
    : start > 0 ? strategy.amount * 100 / start : 0;
  const hasValidTarget = validDraftEndpoint(inputs.target);
  // The last saved draft, for comparing the timing as the sliders move.
  const savedStrategy = useMemo(() => savedInputs && validDraftEndpoint(savedInputs.target) && Number(savedInputs.start) > 0
    ? { start: Number(savedInputs.start), startISO: savedInputs.startDate, strategy: strategyFromCalculator(savedInputs) } : null, [savedInputs]);
  const targetRef = useRef(null);
  const floorRef = useRef(null);
  const formRef = useRef(null);
  const advancedRef = useRef(null);
  const formulationRef = useRef(null);
  const needsFloor = inputs.shape === 'percent' && inputs.target === null;
  const endpointProblem = !hasValidTarget || strategy.targetDose >= start
    ? 'Enter a target below the starting daily dose.' : '';
  const routeProblem = routeIssue(start, strategy);
  const measurementProblem = formulationIssue(strategy, start);
  const reviewProblems = [
    endpointProblem || (routeProblem === MEASURABLE_FLOOR_REQUIRED
      ? 'For a draft to 0 mg, enter the smallest dose change you can measure or choose a lower goal above 0 mg.' : routeProblem),
    measurementProblem,
    !inputs.startDate && 'Enter a start date.',
  ].filter(Boolean);
  // Only a pharmacist-verified formulation offers its own measuring increment, and only as a choice the person makes.
  const rawIncrement = inputs.formulation?.verified ? incrementMg(inputs.formulation) : null;
  const verifiedIncrement = rawIncrement ? tidy(rawIncrement) : null;
  const headingRef = useRef(null);
  const nextResultId = useRef(0);
  const update = (key, value) => {
    setInputs(previous => ({ ...previous, [key]: value, isExample: false }));
    setError('');
  };

  // The public calculator shares its current draft so the Prescriber Worksheet can start from it.
  const draftMedicine = knownMedication?.label || '';
  const rhythm = interval % 7 === 0 ? (interval === 7 ? 'week' : `${interval / 7} weeks`) : `${interval} days`;
  const draftPace = !(start > 0 && interval > 0 && percent > 0) ? ''
    : `${inputs.shape === 'percent' ? `${tidy(percent)}% of the current dose` : fmtDose(strategy.amount)} every ${rhythm} (calculator draft)`;
  const draftDose = start > 0 ? fmtDose(start) : '';
  useEffect(() => {
    onDraftChange?.({ medicine: draftMedicine, dose: draftDose, pace: draftPace });
  }, [onDraftChange, draftMedicine, draftDose, draftPace]);

  useEffect(() => {
    if (!result) return;
    const heading = headingRef.current;
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start' });
  }, [result]);

  function submit(event) {
    event.preventDefault();
    const target = strategy.targetDose;
    if (endpointProblem) {
      setError(endpointProblem);
      targetRef.current?.focus();
      return;
    }
    const issue = routeProblem === MEASURABLE_FLOOR_REQUIRED
      ? measurementProblem : routeProblem || measurementProblem;
    if (issue) {
      setError(issue);
      return;
    }
    const earliest = !routeProblem && projectRoute(start, { ...strategy, restEvery: 0 }, inputs.startDate, null, { decimals: DECIMALS }).arrivalISO;
    setResult({
      ...draftProjection(start, strategy, inputs.startDate),
      start, target, startDate: inputs.startDate, inputs, strategy, earliest, drugClass: selectedClass, id: nextResultId.current++,
    });
  }

  function reviewDraft() {
    if (reviewProblems.length || !formRef.current.reportValidity()) return;
    saveDraft();
    onReviewDraft({ ...strategy, anchor: { date: inputs.startDate, dose: start } });
  }

  function saveDraft() {
    onSaveDraft({
      inputs,
      ...(showDraftReference ? { source: initialDraft.source, context: initialDraft.context } : {}),
    });
    setSavedInputs(inputs);
  }

  function pickMedication(entry) {
    setPickedMedication(entry);
    setInputs(previous => ({ ...previous, shape: 'percent', linearUnit: 'percent',
      reduction: String(entry.pace.percent), interval: String(entry.pace.days), isExample: false }));
    setPaceNotice(`Pace set to a starting example of ${entry.pace.percent}% of the current dose every ${entry.pace.days / 7} weeks for ${entry.generic}. You can change it.`);
    setError('');
  }

  function useSample() {
    setInputs({ ...initialInputs(), startDate: inputs.startDate, ...example, isExample: true });
    setShowDraftReference(false);
    setError('');
  }

  const classField = medication
    ? <div className="calculator-field"><span className="calculator-field__label">Medication</span><p className="calculator-medication">{medication}</p></div>
    : <label className="welcome__field calculator-class">
        Medication class
        <select value={publicClass} onChange={event => { onPublicClassChange(event.target.value); setResult(null); setPaceNotice(''); }}>
          {Object.entries(CLASSES).map(([id, entry]) => <option key={id} value={id}>{entry.label}</option>)}
        </select>
      </label>;
  return (
    <main className="page calculator">
      <header className="calculator-header">
        <h1>Taper calculator</h1>
        <p>{medication
            ? selectedClass ? <>Explore a hypothetical taper for <strong>{medication}</strong>.</> : <strong>{medication}</strong>
            : 'Explore a hypothetical taper.'}
          {selectedClass && <> <button className="margin-link calculator-sample" type="button" onClick={useSample}>Use sample numbers</button></>}
        </p>
      </header>
      {!selectedClass && <div className="calculator-record-only">
        {!medication && classField}
        {onOpenRoute && <button className="door" type="button" onClick={onOpenRoute}>My route</button>}
      </div>}
      {selectedClass && <div className="calculator-grid">
        <form className="calculator-form" ref={formRef} onSubmit={submit} aria-describedby="calculator-notice"
          onInvalid={event => {
            let options = event.target.closest('details');
            while (options) {
              options.open = true;
              options = options.parentElement.closest('details');
            }
          }}>
          {showDraftReference && (
            <p className="calculator-hint">
              {initialDraft.context}{' '}
              <a href={initialDraft.source.url} target="_blank" rel="noreferrer">{initialDraft.source.label}</a>
            </p>
          )}
          <div className="calculator-field-grid calculator-start">
            {classField}
            {!medication && <MedicationPicker drugClass={selectedClass} selected={knownMedication} onSelect={pickMedication} />}
            <NumberField id="projection-start-dose" label="Starting daily dose" value={inputs.start}
              onChange={value => update('start', value)} unit="mg" />
          </div>
          {paceNotice && <p className="calculator-hint calculator-med-picker__notice" role="status">{paceNotice}</p>}
          <MedicationStrip medication={knownMedication} dose={start}
            onOpenEquivalents={selectedClass === 'benzodiazepine' ? onOpenEquivalents : undefined} />
          <fieldset className="rhythm">
            <legend className="rhythm__title">Rhythm</legend>
            <RhythmSliders cutUnit={inputs.shape === 'linear' ? 'of starting dose' : 'of current dose'}
              values={{ cut: percent > 0 ? tidy(percent) : 5, weeks: interval > 0 ? tidy(interval / 7) : 4,
                every: Number(inputs.restEvery) > 0 ? Number(inputs.restEvery) : 0,
                holdWeeks: Number(inputs.restLength) > 0 ? tidy(Number(inputs.restLength) / 7) : 4 }}
              onChange={patch => {
                setInputs(previous => {
                  const next = { ...previous, isExample: false };
                  if ('cut' in patch) Object.assign(next, { linearUnit: 'percent', reduction: String(patch.cut) });
                  if ('weeks' in patch) next.interval = String(patch.weeks * 7);
                  if ('every' in patch) {
                    next.restEvery = patch.every ? String(patch.every) : '';
                    if (patch.every && !(Number(previous.restLength) > 0)) next.restLength = '28';
                  }
                  if ('holdWeeks' in patch) next.restLength = String(patch.holdWeeks * 7);
                  return next;
                });
                setError('');
              }} />
            {start > 0 && interval > 0 && percent > 0 && <p className="rhythm__sentence">
              {rhythmSentence({ ...strategy, restLengthDays: strategy.restLengthDays || 28 },
                { linearStartPercent: inputs.shape === 'linear' ? tidy(percent) : null })}
            </p>}
          </fieldset>
          <DraftEndpoint value={inputs.target} onChange={value => update('target', value)} compact
            invalid={Boolean(error) && Number(inputs.target) >= start} inputRef={targetRef} errorId="projection-error" />
          {needsFloor && <div className="calculator-floor">
            <NumberField id="projection-measurement-floor" label="Smallest dose change you can measure" unit="mg" inputRef={floorRef}
              value={inputs.minStepFloor ?? ''} onChange={value => update('minStepFloor', value)} step="any" required={false}
              hintId="projection-measurement-floor-hint" />
            <p className="calculator-hint" id="projection-measurement-floor-hint">
              For a draft that ends at 0 mg, enter the smallest change in mg your pharmacist or prescriber confirms
              you can measure with your syringe or tablet. This is sometimes called the minimum measurable step.
            </p>
            {verifiedIncrement && Number(inputs.minStepFloor) !== verifiedIncrement && <p className="calculator-hint">
              Your verified formulation measures in steps of <span className="num">{fmtDose(verifiedIncrement)}</span>.{' '}
              <button type="button" className="margin-link" onClick={() => update('minStepFloor', String(verifiedIncrement))}>
                Use {fmtDose(verifiedIncrement)}
              </button>{' '}
              Confirm with your pharmacist or prescriber that this is the smallest step you should take.
            </p>}
          </div>}
          {error && <p className="calculator-error" id="projection-error" role="alert">{error}</p>}

          {onReviewDraft && <div className="calculator-review">
            <button className="door" type="button" onClick={reviewDraft} disabled={reviewProblems.length > 0}
              aria-describedby={reviewProblems.length ? 'calculator-review-requirements' : undefined}>Review for tracking</button>
            {reviewProblems.length > 0 && <div id="calculator-review-requirements" role="status">
              <ul>{reviewProblems.map(problem => <li key={problem}>{problem}</li>)}</ul>
              {routeProblem === MEASURABLE_FLOOR_REQUIRED && <button className="margin-link" type="button"
                onClick={() => floorRef.current?.focus()}>Go to smallest dose change ↑</button>}
              {measurementProblem && <button className="margin-link" type="button" onClick={() => {
                advancedRef.current.open = true;
                formulationRef.current.open = true;
                formulationRef.current.querySelector('summary')?.focus();
              }}>Go to formulation and dose slots ↓</button>}
            </div>}
          </div>}
          <details className="calculator-options calculator-advanced" ref={advancedRef}>
            <summary><strong>Draft options</strong><span>Reduction method, exact numbers, formulation, dose slots, and timing</span></summary>
            <div className="calculator-methods" role="group" aria-label="Reduction method">
              {calculatorShapes.map(shape => (
                <button key={shape} type="button" aria-pressed={inputs.shape === shape} onClick={() => {
                  if (inputs.shape !== shape) {
                    setInputs({ ...inputs, shape, reduction: String(percent > 0 ? tidy(percent) : 5),
                      linearUnit: 'percent', isExample: false });
                    setError('');
                  }
                }}>
                  {ROUTE_SHAPES[shape].title}
                  <span className="calculator-methods__term">{ROUTE_SHAPES[shape].term}</span>
                </button>
              ))}
            </div>
            <p className="calculator-hint">{ROUTE_SHAPES[inputs.shape].description}</p>

            <div className="calculator-pace-details">
              <details className="calculator-options">
                <summary>Enter exact pace</summary>
                  <div className="calculator-field-grid">
                    <NumberField id="projection-reduction" label={inputs.shape === 'linear' ? 'Amount per cut' : 'Exact cut (% of current dose)'}
                      value={inputs.shape === 'linear' && inputs.linearUnit === 'percent'
                        ? inputs.reduction && Number(inputs.start) > 0 ? tidy(startingPercentToMg(Number(inputs.start), Number(inputs.reduction))) : ''
                        : inputs.reduction}
                      onChange={value => {
                        setInputs(previous => ({ ...previous, linearUnit: 'mg', reduction: value, isExample: false }));
                        setError('');
                      }}
                      unit={inputs.shape === 'linear' ? 'mg' : '%'} min={0.000001} step="any" max={inputs.shape === 'percent' ? 100 : undefined} />
                    {inputs.shape === 'linear' && <NumberField id="projection-starting-percent" label="Cut as % of starting dose"
                      value={inputs.linearUnit === 'percent' ? inputs.reduction
                        : inputs.reduction && Number(inputs.start) > 0 ? tidy(Number(inputs.reduction) / Number(inputs.start) * 100) : ''}
                      onChange={value => setInputs(previous => ({ ...previous, linearUnit: 'percent', reduction: value, isExample: false }))}
                      unit="%" min={0} step="any" required={false} disabled={!(Number(inputs.start) > 0)} />}
                    <NumberField id="projection-interval" label="Exact time between cuts" value={inputs.interval}
                      onChange={value => update('interval', value)} unit="days" min={1} step={1} />
                  </div>
              </details>
              {inputs.shape === 'percent' && <CompoundingExplanation />}
              <details className="calculator-options">
                <summary>What is a hyperbolic taper?</summary>
                <p className="calculator-hint">
                  Hyperbolic tapering aims for smaller dose reductions as the dose gets lower.
                  Taking a percentage of the current dose is one way to approximate that pattern.
                  COMPASS projects dose amounts using your inputs.
                  {selectedClass === 'benzodiazepine' && <> <a href="https://link.springer.com/article/10.1007/s11606-025-09499-2"
                    target="_blank" rel="noreferrer">ASAM benzodiazepine guideline</a></>}
                </p>
              </details>
            </div>

            <details className="calculator-options" ref={formulationRef} open={inputs.formulation?.type || inputs.slots ? true : undefined}>
              <summary>Formulation and dose slots</summary>
              <FormulationFields cards value={inputs.formulation} onChange={value => update('formulation', value)}
                strengths={knownMedication?.strengths}
                dose={inputs.slots ? Math.max(...Object.values(inputs.slots).map(Number).filter(Number.isFinite), 0) || Number(inputs.start) : Number(inputs.start)} />
              <SlotFields cards strategy={inputs} onChange={patch => setInputs(previous => ({ ...previous, ...patch, isExample: false }))} />
            </details>

            <fieldset>
              <legend>Timing</legend>
              <div className="calculator-field calculator-field--date">
                <DayStepper label="Start date" value={inputs.startDate} weeks onChange={value => update('startDate', value)} />
                <p className="calculator-hint">The first cut comes one “time between cuts” after this date.</p>
              </div>
              <details className="calculator-options">
                <summary>Spread cuts into smaller steps</summary>
                <label className="calculator-checkbox">
                    <input type="checkbox" checked={inputs.distribution === 'micro'}
                    onChange={event => update('distribution', event.target.checked ? 'micro' : 'step')} />
                  Spread each cut into smaller steps
                </label>
                {inputs.distribution === 'micro' && (
                  <label className="welcome__field">
                    <span>Small-step timing</span>
                    <select value={inputs.sliceEveryDays ?? 7}
                      onChange={event => update('sliceEveryDays', Number(event.target.value))}>
                      <option value={7}>About once a week</option>
                      <option value={3}>About twice a week</option>
                      <option value={1}>Up to once a day</option>
                    </select>
                  </label>
                )}
                {inputs.distribution === 'micro' && <MicroDisclosure />}
              </details>
            </fieldset>
          </details>

          <div className="calculator-actions">
            <button className="door door--primary" type="submit">
              {result ? 'Update projection' : 'See projection'}
            </button>
            {onSaveDraft && (
              <SaveDraftButton onSave={saveDraft} saved={savedInputs === inputs} />
            )}
            {onOpenRoute && <button className="margin-link" type="button" onClick={onOpenRoute}>My route</button>}
          </div>
        </form>
        <div className="calculator-live">
          <PlannerPreview start={start} startDate={inputs.startDate} strategy={strategy} compact
            medication={medication} onOpenGuide={onOpenGuide}
            enabled={hasValidTarget && inputs.reduction !== '' && (inputs.shape === 'linear' || strategy.percent <= 100)
              && interval >= 1 && Number.isInteger(interval)}
            benzodiazepine={selectedClass === 'benzodiazepine'}
            onPace={({ percent, days }) => {
              setInputs(previous => ({ ...previous, shape: 'percent', reduction: String(percent),
                interval: String(days), isExample: false }));
              setError('');
            }} />
          {hasValidTarget && interval >= 1 && Number.isInteger(interval) && <CycleTimeline start={start} startISO={inputs.startDate}
            strategy={strategy} compare={savedStrategy && savedInputs !== inputs ? savedStrategy : null} />}
        </div>
      </div>}
      {selectedClass && result && <Projection result={result} stale={result.inputs !== inputs} headingRef={headingRef} medication={medication} onOpenGuide={onOpenGuide} key={result.id} />}
      <div className="calculator-utilities" role="group" aria-label="Calculator resources">
        {selectedClass === 'benzodiazepine' && <button className="margin-link" type="button" onClick={onOpenEquivalents}>
          ASAM Dose-Equivalents Reference &amp; Explorer
        </button>}
        <button className="margin-link" type="button" onClick={onOpenSupport}>Find care</button>
        <button className="margin-link" type="button" onClick={onOpenLiquids}>Liquid formulations &amp; oral syringes</button>
      </div>
      <p className="calculator-hint">{selectedClass ? TAPER_SCOPE : SCOPE_RECORD_ONLY}</p>
      <p className="calculator-notice" id="calculator-notice">
        For education and planning only. Ask your prescriber to review any proposed change before changing how you take your medication.
      </p>
    </main>
  );
}
