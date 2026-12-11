import React, { useId, useState } from 'react';
import { DailyMeasurement } from './Measurement.jsx';
import { InkMark } from './JournalMarks.jsx';
import { PaceCaution } from './Safety.jsx';
import { paceCaution, FINAL_STEP_REVIEW } from './route.js';
import { formulationIssue } from './measurement.js';
import { draftProjection, draftTerrain, PACE_EXAMPLES, PREVIEW_DAYS, PREVIEW_REST_DAYS } from './planner.js';

const dose = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
const paceNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
const formatDate = value => date.format(new Date(value));

export function DraftEndpoint({ value, onChange, inputRef, invalid = false, errorId, compact = false }) {
  const id = useId();
  const zero = value === null;
  return <div className="draft-endpoint">
    <span id={id} className="draft-field-label">Where should this draft end?</span>
    <div className="draft-pills" role="group" aria-labelledby={id}>
      <button type="button" className="chip" aria-pressed={zero} onClick={() => onChange(null)}>
        {compact ? 'To 0 mg' : 'All the way to 0 mg'}
      </button>
      <button type="button" className="chip" aria-pressed={!zero} onClick={() => zero && onChange('')}>
        {compact ? 'Lower goal' : 'Stop at a lower dose'}
      </button>
    </div>
    {!zero && <label className="welcome__field draft-endpoint__value">Lower daily dose (mg)
      <input type="number" inputMode="decimal" min="0.001" step="0.001" required value={value}
        ref={inputRef} aria-invalid={invalid || undefined} aria-describedby={invalid ? errorId : undefined}
        onChange={event => onChange(event.target.value)} />
    </label>}
  </div>;
}

export function PaceSlider({ label, min, max, step = 1, value, onChange, unit, display }) {
  const sliderValue = Math.min(max, Math.max(min, min + Math.round((value - min) / step) * step));
  return <label className="draft-slider">
    <span>{label}<span className="num">{display ?? `${paceNumber.format(value)} ${unit}`}</span></span>
    <input type="range" aria-label={label} aria-valuetext={display ?? `${sliderValue} ${unit}`} min={min} max={max}
      step={step} value={sliderValue} onChange={event => onChange(Number(event.target.value))} />
  </label>;
}

export function SaveDraftButton({ onSave, saved }) {
  const [justSaved, setJustSaved] = useState(false);
  return <button className="door draft-save" type="button" aria-disabled={saved}
    onClick={() => {
      if (saved) return;
      onSave();
      setJustSaved(true);
    }}>
    {saved ? <><InkMark animate={justSaved} />Draft sealed</> : 'Save draft'}
  </button>;
}

function DraftCurve({ start, startDate, steps, previewRest }) {
  const points = draftTerrain(start, startDate, steps);
  const x = day => 13 + day / PREVIEW_DAYS * 336;
  const y = ratio => 90 - 76 * ratio;
  const line = points.reduce((path, [day, ratio], index) => path + (index
    ? ` H${x(day)} V${y(ratio)}` : `M${x(day)} ${y(ratio)}`), '');
  return <figure className="draft-curve">
    <figcaption>First 52 weeks · draft dose (mg), sampled weekly</figcaption>
    <div className="draft-curve__plot">
      <svg viewBox="0 0 360 104" preserveAspectRatio="none" role="img" aria-label={previewRest
        ? 'Projected dose over the first year, with a two-week Rest Point at the start'
        : 'Projected dose over the first year'}>
        <path className="draft-curve__rule" vectorEffect="non-scaling-stroke" d="M13 90H349" />
        <rect className={`draft-curve__rest${previewRest ? ' is-visible' : ''}`}
          x={x(0)} y="8" width={x(PREVIEW_REST_DAYS) - x(0)} height="82" rx="2" />
        {steps.length > 0 && <path className="draft-curve__line" vectorEffect="non-scaling-stroke"
          d={line} style={{ d: `path("${line}")` }} />}
      </svg>
    </div>
    <div className="draft-curve__axis num"><span>Start</span><span>At 52 weeks · {dose.format(points.at(-1)[1] * start)} mg</span></div>
  </figure>;
}

export default function PlannerPreview({ start, startDate, strategy, enabled = true, onPace, relative = false, benzodiazepine, compact = false, medication, onOpenGuide }) {
  const [previewRest, setPreviewRest] = useState(false);
  const [explanation, setExplanation] = useState('');
  const title = useId();
  const projection = enabled ? draftProjection(start, strategy, startDate, previewRest) : null;
  const first = projection?.steps[0];
  const needsLowerTarget = enabled && start > 0 && strategy.targetDose >= start;
  const showCurve = projection && !projection.issue;
  const canMeasure = strategy.formulation?.type && !formulationIssue(strategy, start);
  return <section className="draft-preview" aria-labelledby={title}>
    <h2 id={title} className={compact ? 'calculator-live__kicker' : undefined}>Live sandbox</h2>
    {first ? <div className="draft-first-step">
      <h3>Your First Step</h3>
      <p className="draft-first-step__dose num">
        {compact ? <>
          <span>{dose.format(start)} mg → </span>
          <strong>{dose.format(first.dose)} mg</strong>{' '}
          <span>(−{dose.format(start - first.dose)} mg)</span>
        </> : <>{dose.format(start)} mg → {dose.format(first.dose)} mg (−{dose.format(start - first.dose)} mg)</>}
      </p>
      {!relative && <p className="draft-preview__note num">{formatDate(first.date)} · nominal draft dose</p>}
      {canMeasure ? <DailyMeasurement strategy={strategy} dose={first.dose} previousDose={start} baseline={start}
        medication={medication} onOpenGuide={onOpenGuide} />
        : <p className="draft-preview__note">{strategy.formulation?.type
          ? 'Complete the formulation and dose-slot details to see a measurement.'
          : 'Choose a formulation to see a syringe or tablet drawing.'}</p>}
    </div> : <p className="draft-preview__note">{projection?.issue || (showCurve
      ? 'This pace produces no visible dose change within the projection window.'
      : needsLowerTarget ? 'Enter an endpoint below the starting daily dose.'
      : 'Enter a starting dose, an endpoint, and a pace to see the first step.')}</p>}
    {showCurve && <DraftCurve start={start} startDate={startDate} steps={projection.steps} previewRest={previewRest} />}
    {showCurve && <div className="draft-pills" role="group" aria-label="What-if examples">
      {PACE_EXAMPLES.map(example => <button type="button" className="chip" key={example.percent}
        aria-pressed={strategy.shape === 'percent' && strategy.percent === example.percent && strategy.intervalDays === example.days}
        title={compact ? example.label : undefined}
        onClick={() => {
          const before = strategy.shape === 'percent'
            ? `${paceNumber.format(strategy.percent)}% every ${paceNumber.format(strategy.intervalDays / 7)} weeks` : 'your previous pace';
          const alreadySelected = strategy.shape === 'percent' && strategy.percent === example.percent && strategy.intervalDays === example.days;
          const name = example.label.split(' (')[0];
          const nextFirst = start > 0 ? start * (1 - example.percent / 100) : null;
          onPace(example);
          setExplanation(`${name}: ${example.percent}% of the current dose every ${example.days / 7} weeks` +
            (alreadySelected ? ' is already selected.' : `, changed from ${before}.`) +
            (nextFirst != null ? ` The first step is ${alreadySelected ? '' : 'now '}${dose.format(start)} → ${dose.format(nextFirst)} mg.` : ''));
        }}>{compact ? example.label.split(' (')[0] : example.label}</button>)}
      <button type="button" className="chip" aria-pressed={previewRest}
        title={compact ? 'Preview a two-week Rest Point' : undefined} onClick={() => {
          setPreviewRest(!previewRest);
          setExplanation(previewRest ? 'Rest Point preview off: the curve is back to its original timing.' : 'Rest Point preview: the curve holds the starting dose for two extra weeks before the first reduction, so every later step shifts two weeks. Your saved draft stays as it was.');
        }}>
        {compact ? 'Preview Rest Point' : 'Preview a 2-week Rest Point'}
      </button>
    </div>}
    {showCurve && explanation && <p className="draft-preview__note" role="status">{explanation}</p>}
    {projection?.endpointPending && <p className="draft-preview__note">
      A pharmacist-verified minimum measurable step is needed to estimate the final step to 0 mg.
    </p>}
    {showCurve && relative && <p className="draft-preview__note">What-if timing begins after stabilization.</p>}
    {showCurve && !relative && projection.arrivalISO && <p className="draft-preview__note num">
      Projected endpoint {formatDate(projection.arrivalISO)}.
    </p>}
    {showCurve && !projection.endpointPending && projection.horizonExceeded &&
      <p className="draft-preview__note">This pace extends beyond the four-year projection window.</p>}
    {showCurve && !projection.endpointPending && projection.limitedByPrecision &&
      <p className="draft-preview__note">The projection stops when the next change falls below 0.001 mg precision.</p>}
    {projection?.steps.some(step => step.finalReview) && <p className="caution">{FINAL_STEP_REVIEW}</p>}
    {benzodiazepine && first && paceCaution(start, projection.steps) && <PaceCaution />}
  </section>;
}
