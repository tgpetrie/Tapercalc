import React, { useEffect, useRef, useState } from 'react';
import { todayISO } from './model.js';
import { projectRoute, ROUTE_SHAPES } from './route.js';
import './calculator.css';

const DECIMALS = 3;
const DOSE_STEP = 10 ** -DECIMALS;
const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: DECIMALS });
const fullDateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});
const chartDateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', timeZone: 'UTC',
});

const formatDate = date => fullDateFormat.format(new Date(date));
const formatDose = dose => `${numberFormat.format(dose)} mg`;
const example = { start: '10', target: '8', reduction: '0.5', interval: '14' };
const calculatorShapes = ['linear', 'percent'];

function initialInputs() {
  return {
    start: '', target: '', reduction: '', interval: '', startDate: todayISO(), isExample: false,
    shape: 'linear', distribution: 'step', restEvery: '', restLength: '',
  };
}

function NumberField({ id, label, value, onChange, unit, min = DOSE_STEP, max, step = DOSE_STEP,
  required = true, disabled = false, invalid = false, inputRef }) {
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
          aria-describedby={unit ? `${id}-unit${invalid ? ' projection-error' : ''}` : undefined}
        />
        {unit && <span id={`${id}-unit`}>{unit}</span>}
      </div>
    </div>
  );
}

function DoseChart({ start, startDate, steps }) {
  const canvas = useRef(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element.getContext('2d');
    if (!context) return undefined;
    const render = () => {
      const { width, height } = element.getBoundingClientRect();
      if (!width || !height) return;
      const pixelRatio = window.devicePixelRatio || 1;
      element.width = Math.round(width * pixelRatio);
      element.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      const styles = getComputedStyle(element);
      const themeColor = name => styles.getPropertyValue(name).trim();
      const left = 52;
      const right = width - 16;
      const top = 16;
      const bottom = height - 30;
      const first = Number(new Date(startDate));
      const last = Number(new Date(steps.at(-1).date));
      const x = date => left + (Number(new Date(date)) - first) / (last - first) * (right - left);
      const y = dose => bottom - dose / start * (bottom - top);

      context.font = '11px system-ui';
      context.fillStyle = themeColor('--ink-soft');
      context.strokeStyle = themeColor('--hairline');
      context.lineWidth = 1;
      context.textAlign = 'right';
      context.textBaseline = 'middle';
      for (const fraction of [0, 0.5, 1]) {
        const dose = start * fraction;
        context.beginPath();
        context.moveTo(left, y(dose));
        context.lineTo(right, y(dose));
        context.stroke();
        context.fillText(numberFormat.format(dose), left - 8, y(dose), left - 10);
      }
      context.textAlign = 'left';
      context.fillText(chartDateFormat.format(first), left, bottom + 17);
      context.textAlign = 'right';
      context.fillText(chartDateFormat.format(last), right, bottom + 17);

      context.beginPath();
      context.strokeStyle = themeColor('--accent');
      context.lineWidth = 2.5;
      context.lineJoin = 'round';
      context.moveTo(left, y(start));
      let dose = start;
      for (const step of steps) {
        context.lineTo(x(step.date), y(dose));
        context.lineTo(x(step.date), y(step.dose));
        dose = step.dose;
      }
      context.stroke();
      context.fillStyle = themeColor('--accent');
      for (const point of [{ date: startDate, dose: start }, steps.at(-1)]) {
        context.beginPath();
        context.arc(x(point.date), y(point.dose), 3.5, 0, Math.PI * 2);
        context.fill();
      }
    };

    const resize = new ResizeObserver(render);
    const theme = new MutationObserver(render);
    resize.observe(element);
    theme.observe(document.documentElement, { attributeFilter: ['data-theme', 'data-mode'] });
    render();
    return () => { resize.disconnect(); theme.disconnect(); };
  }, [start, startDate, steps]);

  return (
    <figure className="calculator-chart">
      <figcaption>Daily dose (mg) over time</figcaption>
      <canvas ref={canvas} aria-hidden="true" />
    </figure>
  );
}

function Projection({ result, stale, headingRef }) {
  const [showAll, setShowAll] = useState(false);
  const { steps, start, target, startDate, arrivalISO, horizonExceeded, limitedByPrecision } = result;
  const visibleSteps = showAll ? steps : steps.slice(0, 5);
  return (
    <section className="calculator-result" aria-labelledby="projection-title">
      <h2 id="projection-title" tabIndex={-1} ref={headingRef}>Hypothetical projection</h2>
      {result.inputs.isExample && <p className="calculator-hint">Sample numbers for illustration.</p>}
      {stale && <p className="calculator-status" role="status">Inputs changed. Update the projection to use the new values.</p>}
      <dl className="calculator-result__facts">
        <div><dt>Starting dose</dt><dd>{formatDose(start)}</dd></div>
        <div><dt>Target dose</dt><dd>{formatDose(target)}</dd></div>
        <div><dt>Dose changes shown</dt><dd>{steps.length}</dd></div>
      </dl>
      {arrivalISO && <p className="calculator-status">Projected target date <strong>{formatDate(arrivalISO)}</strong></p>}
      {horizonExceeded && <p className="calculator-status">The projection covers four years. The target falls outside that window.</p>}
      {limitedByPrecision && <p className="calculator-status">
        The projection ends above the target because the next change is too small to show at 0.001 mg precision.
      </p>}
      {steps.length > 0 && <>
        <DoseChart start={start} startDate={startDate} steps={steps} />
        <table className="calculator-table" aria-label="Projected daily doses by date">
          <thead><tr><th scope="col">Date</th><th scope="col">Daily dose</th></tr></thead>
          <tbody>
            <tr><td>{formatDate(startDate)} <span>Start</span></td><td>{formatDose(start)}</td></tr>
            {visibleSteps.map(step => (
              <tr key={step.date}>
                <td>{formatDate(step.date)} {step.date === arrivalISO && <span>Target</span>}</td>
                <td>{formatDose(step.dose)}</td>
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

export default function Calculator({ onOpenRoute, onOpenSupport }) {
  const [inputs, setInputs] = useState(initialInputs);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const targetRef = useRef(null);
  const headingRef = useRef(null);
  const nextResultId = useRef(0);
  const update = (key, value) => {
    setInputs(previous => ({ ...previous, [key]: value, isExample: false }));
    setError('');
  };

  useEffect(() => {
    if (!result) return;
    const heading = headingRef.current;
    heading?.focus({ preventScroll: true });
    if (matchMedia('(max-width: 820px)').matches) heading?.scrollIntoView({ block: 'start' });
  }, [result]);

  function submit(event) {
    event.preventDefault();
    const start = Number(inputs.start);
    const target = Number(inputs.target);
    if (target >= start) {
      setError('Enter a target below the starting daily dose.');
      targetRef.current?.focus();
      return;
    }
    const strategy = {
      shape: inputs.shape,
      amount: Number(inputs.reduction),
      percent: Number(inputs.reduction),
      intervalDays: Number(inputs.interval),
      distribution: inputs.distribution,
      restEvery: Number(inputs.restEvery),
      restLengthDays: Number(inputs.restLength),
      targetDose: target,
    };
    setResult({
      ...projectRoute(start, strategy, inputs.startDate, null, { decimals: DECIMALS }),
      start, target, startDate: inputs.startDate, inputs, id: nextResultId.current++,
    });
  }

  return (
    <main className="page calculator">
      <header className="calculator-header">
        <div>
          <h1>Taper calculator</h1>
          <p>Explore how a benzodiazepine taper could look using your numbers.</p>
        </div>
        <div className="calculator-header__actions">
          <button className="door" type="button" onClick={onOpenSupport}>Taper support</button>
          {onOpenRoute && <button className="door" type="button" onClick={onOpenRoute}>My route</button>}
        </div>
      </header>
      <p className="calculator-notice" id="calculator-notice">
        For education and planning only. Ask your prescriber to review any proposed change before changing how you take your medication.
      </p>
      <div className="calculator-grid">
        <form className="calculator-form" onSubmit={submit} aria-describedby="calculator-notice"
          onInvalid={event => {
            const options = event.target.closest('details');
            if (options) options.open = true;
          }}>
          <div className="calculator-form__heading">
            <h2>Build a projection</h2>
            <button className="margin-link" type="button" onClick={() => {
              setInputs({ ...initialInputs(), startDate: inputs.startDate, ...example, isExample: true });
              setError('');
            }}>Use sample numbers</button>
          </div>
          <fieldset>
            <legend>Daily dose</legend>
            <div className="calculator-field-grid">
              <NumberField id="projection-start-dose" label="Starting daily dose" value={inputs.start}
                onChange={value => update('start', value)} unit="mg" />
              <NumberField id="projection-target-dose" label="Target daily dose" value={inputs.target}
                onChange={value => update('target', value)} unit="mg" min={0} invalid={Boolean(error)} inputRef={targetRef} />
            </div>
            <p className="calculator-hint">For multiple doses a day, add them and enter the total.</p>
            {error && <p className="calculator-error" id="projection-error" role="alert">{error}</p>}
          </fieldset>

          <fieldset>
            <legend>Reduction</legend>
            <div className="calculator-methods" role="group" aria-label="Reduction method">
              {calculatorShapes.map(shape => (
                <button key={shape} type="button" aria-pressed={inputs.shape === shape} onClick={() => {
                  if (inputs.shape !== shape) setInputs({ ...inputs, shape, reduction: '', isExample: false });
                }}>
                  {ROUTE_SHAPES[shape].title}
                  <span className="calculator-methods__term">{ROUTE_SHAPES[shape].term}</span>
                </button>
              ))}
            </div>
            <p className="calculator-hint">{ROUTE_SHAPES[inputs.shape].description}</p>
            <div className="calculator-field-grid">
              <NumberField id="projection-reduction" label={inputs.shape === 'linear' ? 'Amount per reduction' : 'Percent per reduction'}
                value={inputs.reduction} onChange={value => update('reduction', value)}
                unit={inputs.shape === 'linear' ? 'mg' : '%'} max={inputs.shape === 'percent' ? 100 : undefined} />
              <NumberField id="projection-interval" label="Time between reductions" value={inputs.interval}
                onChange={value => update('interval', value)} unit="days" min={1} step={1} />
            </div>
            <details className="calculator-options">
              <summary>What is a hyperbolic taper?</summary>
              <p className="calculator-hint">
                Hyperbolic tapering aims for smaller dose reductions as the dose gets lower.
                Taking a percentage of the current dose is one way to approximate that pattern.
                COMPASS projects dose amounts using your inputs.
                {' '}<a href="https://link.springer.com/article/10.1007/s11606-025-09499-2"
                  target="_blank" rel="noreferrer">ASAM guideline</a>
              </p>
            </details>
          </fieldset>

          <fieldset>
            <legend>Dates and holds</legend>
            <div className="calculator-field">
              <label htmlFor="projection-date">Start date</label>
              <input className="calculator-date" id="projection-date" type="date" required
                min="1900-01-01" max="9995-12-31"
                value={inputs.startDate} onChange={event => update('startDate', event.target.value)} />
              <p className="calculator-hint">The first reduction follows the interval you enter.</p>
            </div>
            <details className="calculator-options">
              <summary>Smaller steps and planned holds</summary>
              <label className="calculator-checkbox">
                <input type="checkbox" checked={inputs.distribution === 'micro'}
                  onChange={event => update('distribution', event.target.checked ? 'micro' : 'step')} />
                Spread each reduction over roughly weekly steps
              </label>
              <div className="calculator-field-grid">
                <NumberField id="projection-rest-frequency" label="Add a hold after every"
                  value={inputs.restEvery} onChange={value => update('restEvery', value)}
                  unit="reductions" min={1} step={1} required={false} />
                <NumberField id="projection-rest-length" label="Extra time for each hold" value={inputs.restLength}
                  onChange={value => update('restLength', value)} unit="days" min={1} step={1} disabled={!inputs.restEvery} />
              </div>
            </details>
          </fieldset>

          <button className="door door--primary calculator-submit" type="submit">
            {result ? 'Update projection' : 'See projection'}
          </button>
        </form>
        {result
          ? <Projection result={result} stale={result.inputs !== inputs} headingRef={headingRef} key={result.id} />
          : <section className="calculator-result calculator-result--empty" aria-labelledby="projection-placeholder">
              <h2 id="projection-placeholder">Your projection</h2>
              <p>Enter your numbers to see a chart and a dated list of projected dose changes.</p>
            </section>}
      </div>
    </main>
  );
}
