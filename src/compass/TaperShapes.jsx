import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { effectRoute, hyperbolicRoute, linearRoute, proportionalRoute, shareRemoved } from './taperShapes.js';
import './taper-shapes.css';

/**
 * The charts on How Tapering Works. Every amount is a percent of a starting
 * dose, so the figures describe shapes and never suggest a dose. Each line
 * draws itself once when it scrolls into view; with reduced motion it is
 * simply there. Lines are named at their ends and each figure has a table.
 */

const LINEAR = linearRoute();
const HYPERBOLIC = hyperbolicRoute();
const LINEAR_EFFECT = effectRoute(LINEAR);
const HYPERBOLIC_EFFECT = effectRoute(HYPERBOLIC);
const FINE_LINEAR = linearRoute(20);
const PROPORTIONAL = proportionalRoute(10, 20);
const LINEAR_SHARE = shareRemoved(FINE_LINEAR);
const PROPORTIONAL_SHARE = shareRemoved(PROPORTIONAL);

export const pct = value => `${Math.round(value * 10) / 10}%`;

function useWidth(fallback = 560) {
  const ref = useRef(null);
  const [width, setWidth] = useState(fallback);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const measure = () => setWidth(Math.max(260, Math.round(node.getBoundingClientRect().width)));
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

// Lines draw once, the first time the figure is mostly on screen.
function useDrawOnView() {
  const ref = useRef(null);
  const [drawn, setDrawn] = useState(false);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node || drawn) return undefined;
    if (typeof IntersectionObserver === 'undefined') { setDrawn(true); return undefined; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setDrawn(true); observer.disconnect(); }
    }, { threshold: 0.45 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [drawn]);
  return [ref, drawn, run, () => setRun(value => value + 1)];
}

// Doses are held between steps, so a route is drawn as a staircase.
function stairPath(values, x, y) {
  return values.map((value, i) => {
    const point = `${x(i).toFixed(1)} ${y(value).toFixed(1)}`;
    if (i === 0) return `M${point}`;
    return `H${x(i).toFixed(1)}V${y(value).toFixed(1)}`;
  }).join('');
}

function linePath(values, x, y, offset = 0) {
  return values.map((value, i) => `${i ? 'L' : 'M'}${x(i + offset).toFixed(1)} ${y(value).toFixed(1)}`).join('');
}

/**
 * One chart: a plot with a quiet y-axis in percent and a step axis.
 * series: [{ key, label, values, kind: 'stairs' | 'line', offset }]
 */
function ShapeChart({ title, yLabel, xLabel, series, steps, yMax = 100, height = 200, active, onPick, drawn, run, describe }) {
  const [wrapRef, width] = useWidth();
  const titleId = useId();
  const pad = { top: 14, right: series.some(s => s.labelAt == null) ? (width < 420 ? 84 : 96) : 12, bottom: 30, left: 44 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const x = i => pad.left + (plotW * i) / steps;
  const y = v => pad.top + plotH - (plotH * v) / yMax;
  const ticks = [0, yMax / 2, yMax];
  const pick = event => {
    if (!onPick) return;
    const box = event.currentTarget.getBoundingClientRect();
    const raw = ((event.clientX - box.left) * (width / box.width) - pad.left) / plotW;
    onPick(Math.max(0, Math.min(steps, Math.round(raw * steps))));
  };
  // A line is named beside its end, or at labelAt (a step) above or below
  // the line when two lines finish in the same place.
  const labelPos = s => {
    const offset = s.offset || 0;
    if (s.labelAt == null) {
      const last = s.values.length - 1;
      return { x: x(last + offset) + 8, y: y(s.values[last]) + 4, anchor: 'start' };
    }
    // On a falling staircase the space above a stair's left end and below
    // its right end is always clear of the line.
    const i = s.labelAt;
    return s.labelSide === 'below'
      ? { x: x(i + 1) - 4, y: y(s.values[i]) + 16, anchor: 'end' }
      : { x: x(i) + 4, y: y(s.values[i]) - 7, anchor: 'start' };
  };
  const clipId = `${titleId}-clip`.replace(/:/g, '');

  return <div className="taper-chart" ref={wrapRef}>
    <p className="taper-chart__title" id={titleId}>{title}</p>
    <svg className={`taper-chart__plot${drawn ? ' is-drawn' : ''}`} key={run} width={width} height={height}
      viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby={titleId} aria-describedby={`${titleId}-d`}
      onClick={pick}>
      <desc id={`${titleId}-d`}>{describe}</desc>
      <defs><clipPath id={clipId}>
        <rect className="taper-chart__reveal" x={pad.left - 4} y="0" width={plotW + 8} height={height} />
      </clipPath></defs>
      {ticks.map(tick => <g key={tick} className="taper-chart__grid">
        <line x1={pad.left} x2={pad.left + plotW} y1={y(tick)} y2={y(tick)} />
        <text x={pad.left - 6} y={y(tick) + 4} textAnchor="end">{tick}%</text>
      </g>)}
      <text className="taper-chart__axis" x={pad.left} y={height - 8}>{xLabel}</text>
      <text className="taper-chart__axis" x={pad.left + plotW} y={height - 8} textAnchor="end">step {steps}</text>
      <text className="taper-chart__axis" x={pad.left} y={pad.top - 4}>{yLabel}</text>
      {active != null && <line className="taper-chart__cursor" x1={x(active)} x2={x(active)} y1={pad.top} y2={pad.top + plotH} />}
      {series.map(s => {
        const offset = s.offset || 0;
        const d = s.kind === 'line' ? linePath(s.values, x, y, offset) : stairPath(s.values, x, y);
        const point = active != null && active - offset >= 0 && active - offset < s.values.length
          ? s.values[active - offset] : null;
        const label = labelPos(s);
        return <g key={s.key} className={`taper-chart__series taper-chart__series--${s.key}`}>
          <path d={d} className="taper-chart__line" clipPath={`url(#${clipId})`} />
          {point != null && <circle cx={x(active)} cy={y(point)} r="4.5" className="taper-chart__marker" />}
          <text className="taper-chart__label" x={label.x} y={label.y} textAnchor={label.anchor}>{s.label}</text>
        </g>;
      })}
    </svg>
  </div>;
}

function StepButtons({ step, steps, onStep, label }) {
  return <div className="taper-stepper" role="group" aria-label={label}>
    <button type="button" className="margin-link" onClick={() => onStep(Math.max(0, step - 1))} disabled={step === 0}>← step</button>
    <span className="taper-stepper__now" aria-live="polite">{step === 0 ? 'Starting dose' : `Step ${step} of ${steps}`}</span>
    <button type="button" className="margin-link" onClick={() => onStep(Math.min(steps, step + 1))} disabled={step === steps}>step →</button>
  </div>;
}

function NumbersTable({ caption, head, rows }) {
  return <details className="taper-numbers">
    <summary>See the numbers</summary>
    <table>
      <caption>{caption}</caption>
      <thead><tr>{head.map(cell => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
      <tbody>{rows.map(row => <tr key={row[0]}>{row.map((cell, i) => i === 0
        ? <th key={i} scope="row">{cell}</th> : <td key={i}>{cell}</td>)}</tr>)}</tbody>
    </table>
  </details>;
}

// Figure 1: the same two routes, read as dose and then as effect.
export function TwoRoutesFigure() {
  const [figureRef, drawn, run, redraw] = useDrawOnView();
  const [step, setStep] = useState(7);
  const steps = LINEAR.length - 1;
  const doseSeries = [
    { key: 'linear', label: 'Linear', values: LINEAR, labelAt: 5, labelSide: 'above' },
    { key: 'hyperbolic', label: 'Hyperbolic', values: HYPERBOLIC, labelAt: 3, labelSide: 'below' },
  ];
  const effectSeries = [
    { key: 'linear', label: 'Linear', values: LINEAR_EFFECT, labelAt: 4, labelSide: 'above' },
    { key: 'hyperbolic', label: 'Hyperbolic', values: HYPERBOLIC_EFFECT, labelAt: 5, labelSide: 'below' },
  ];
  const shared = { steps, active: step, onPick: setStep, drawn, run };
  return <figure className="taper-figure" ref={figureRef} aria-labelledby="two-routes-title">
    <h3 id="two-routes-title">Two routes to zero, ten steps each</h3>
    <ShapeChart {...shared} title="Dose, as a share of the starting dose" yLabel="dose" xLabel="start"
      series={doseSeries}
      describe="The linear route falls in ten equal stairs. The hyperbolic route drops quickly at first, then by smaller and smaller amounts near zero." />
    <ShapeChart {...shared} title="Effect on the medicine’s target, as a share of the most it can do" yLabel="effect" xLabel="start"
      series={effectSeries} yMax={100}
      describe="Seen as effect, the picture flips. The linear route barely changes the effect at first, then drops steeply in its last steps. The hyperbolic route lowers the effect by the same amount at every step." />
    <StepButtons step={step} steps={steps} onStep={setStep} label="Move through the steps" />
    <dl className="taper-readout">
      <div><dt>Linear</dt><dd>{pct(LINEAR[step])} of the starting dose · effect {pct(LINEAR_EFFECT[step])}</dd></div>
      <div><dt>Hyperbolic</dt><dd>{pct(HYPERBOLIC[step])} of the starting dose · effect {pct(HYPERBOLIC_EFFECT[step])}</dd></div>
    </dl>
    <figcaption>
      Read the two charts together. On the dose chart the linear route is the straight one. On the effect
      chart it is the hyperbolic route that falls in even steps, because a little medicine still does a lot
      at low doses. Tap a chart or use the step links to compare any step.
      <button type="button" className="margin-link taper-figure__replay" onClick={redraw}>Draw again</button>
    </figcaption>
    <NumbersTable caption="Two routes, ten steps: dose and effect as a percent"
      head={['Step', 'Linear dose', 'Linear effect', 'Hyperbolic dose', 'Hyperbolic effect']}
      rows={LINEAR.map((dose, i) => [i === 0 ? 'Start' : String(i), pct(dose), pct(LINEAR_EFFECT[i]), pct(HYPERBOLIC[i]), pct(HYPERBOLIC_EFFECT[i])])} />
  </figure>;
}

// Figure 2: how big each step is compared with the dose just before it.
export function ShareRemovedFigure() {
  const [figureRef, drawn, run, redraw] = useDrawOnView();
  const [step, setStep] = useState(18);
  const steps = FINE_LINEAR.length - 1;
  const series = [
    { key: 'linear', label: 'Linear', values: LINEAR_SHARE, kind: 'line', offset: 1 },
    { key: 'proportional', label: 'Proportional', values: PROPORTIONAL_SHARE, kind: 'line', offset: 1 },
  ];
  const pickStep = value => setStep(Math.max(1, value));
  return <figure className="taper-figure" ref={figureRef} aria-labelledby="share-title">
    <h3 id="share-title">How much of the current dose each step takes</h3>
    <ShapeChart steps={steps} active={step} onPick={pickStep} drawn={drawn} run={run}
      title="Share of the dose just before the step" yLabel="share" xLabel="start" series={series}
      describe="A linear route of twenty equal steps takes 5% of the dose at first, then a larger and larger share, ending with the whole remaining dose. A 10% proportional route takes the same share every time." />
    <StepButtons step={step} steps={steps} onStep={pickStep} label="Move through the steps" />
    <dl className="taper-readout">
      <div><dt>Linear</dt><dd>step {step} takes {pct(LINEAR_SHARE[step - 1])} of what was left ({pct(FINE_LINEAR[step - 1])} → {pct(FINE_LINEAR[step])})</dd></div>
      <div><dt>Proportional</dt><dd>step {step} takes {pct(PROPORTIONAL_SHARE[step - 1])} of what was left ({pct(PROPORTIONAL[step - 1])} → {pct(PROPORTIONAL[step])})</dd></div>
    </dl>
    <figcaption>
      Twenty equal steps begin as small changes and end as large ones: the last step removes all that is
      left. A proportional route keeps every step the same size relative to the dose, so it is still
      going after twenty steps and needs a final step agreed with the prescriber.
      <button type="button" className="margin-link taper-figure__replay" onClick={redraw}>Draw again</button>
    </figcaption>
    <NumbersTable caption="Twenty steps: share of the current dose each step removes"
      head={['Step', 'Linear dose after', 'Linear share', 'Proportional dose after', 'Proportional share']}
      rows={LINEAR_SHARE.map((share, i) => [String(i + 1), pct(FINE_LINEAR[i + 1]), pct(share), pct(PROPORTIONAL[i + 1]), pct(PROPORTIONAL_SHARE[i])])} />
  </figure>;
}

export default function TaperShapes({ onOpenSection }) {
  const open = id => () => onOpenSection?.(id);
  return <div className="taper-shapes">
    <section className="taper-shape-rows" aria-label="Three shapes of taper">
      <section>
        <h3>Linear: the same amount each time</h3>
        <p>
          A linear taper removes a fixed amount at every step, such as a tenth of the starting dose. It is
          simple to plan and to measure. As the dose falls, though, that fixed amount becomes a bigger and
          bigger part of what is left, and the last step removes all of it.
        </p>
      </section>
      <section>
        <h3>Proportional: a share of the latest dose</h3>
        <p>
          A proportional taper removes a share of the current dose, such as 5% or 10%, so each step is a
          little smaller than the one before. NICE and the Ashton Manual describe reductions of this kind.
          The steps near the end become very small, which can mean using a liquid or a lower strength to
          measure them.
        </p>
      </section>
      <section>
        <h3>Hyperbolic: even changes in effect</h3>
        <p>
          Horowitz and Taylor describe a hyperbolic taper as one that aims to change the medicine’s effect
          by a similar amount at each step. Many medicines have a curved dose–effect relationship: most of
          the effect comes from the first part of the dose. Even steps in effect therefore mean larger cuts
          at higher doses and much smaller ones near zero. In practice a proportional taper is a close,
          simpler way to follow the same curve.
        </p>
        <button type="button" className="margin-link" onClick={open('guide-maudsley-hyperbolic')}>Read the Maudsley guide on hyperbolic tapering →</button>
      </section>
    </section>

    <TwoRoutesFigure />

    <section aria-labelledby="last-steps-title">
      <h3 id="last-steps-title">Why the last steps can feel the largest</h3>
      <p>
        On a linear route, going from a tenth of the starting dose to zero is the same number of milligrams
        as going from the full dose to nine tenths. In the illustration above the first of those changes moves
        the effect by about 2 points. The last one moves it by about 29. That difference is one reason people
        often describe the end of a taper as the hardest part, and why guidelines suggest smaller steps as
        the dose falls.
      </p>
    </section>

    <ShareRemovedFigure />

    <section aria-labelledby="real-route-title">
      <h3 id="real-route-title">What this means on a real route</h3>
      <ul className="taper-practice">
        <li>
          <span className="taper-practice__title">The pace follows how you are doing</span>
          <span className="taper-practice__hint">NICE and ASAM describe tapers that are agreed together and can slow, hold or step back when symptoms build.</span>
        </li>
        <li>
          <span className="taper-practice__title">Holds are part of the route</span>
          <span className="taper-practice__hint">Staying on a dose for longer is a planned step, not a setback. Compass draws holds on the same line as reductions.</span>
        </li>
        <li>
          <button type="button" className="taper-practice__title taper-practice__open" onClick={open('liquid-supplies')}>Small steps need a way to measure them</button>
          <span className="taper-practice__hint">Lower strengths, liquids or compounded doses can make small reductions possible. Ask your pharmacist what can be supplied.</span>
        </li>
        <li>
          <button type="button" className="taper-practice__title taper-practice__open" onClick={open('how-compass-calculates')}>How Compass draws your route</button>
          <span className="taper-practice__hint">Plan can draw a linear route or a percent-of-current-dose route, the proportional shape on this page, and shows every step before anything is saved.</span>
        </li>
      </ul>
    </section>

    <p className="taper-shapes__note">
      These charts are illustrations, not a plan. Amounts are shown as a percent of a starting dose. The
      effect curve is a simple textbook shape, with half the effect at a quarter of the starting dose; real
      medicines differ, and the curve does not predict symptoms. Agree any change in dose with your prescriber.
    </p>
  </div>;
}
