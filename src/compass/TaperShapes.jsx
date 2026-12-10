import React, { useState } from 'react';
import { DrawnFigure, NumbersTable, Readout, ShapeChart, StepButtons, pct } from './LibraryChart.jsx';
import { effectRoute, hyperbolicRoute, linearRoute, proportionalRoute, shareRemoved } from './taperShapes.js';

/**
 * The charts on How Tapering Works. Every amount is a percent of a starting
 * dose, so the figures describe shapes and never suggest a dose.
 */

const LINEAR = linearRoute();
const HYPERBOLIC = hyperbolicRoute();
const LINEAR_EFFECT = effectRoute(LINEAR);
const HYPERBOLIC_EFFECT = effectRoute(HYPERBOLIC);
const FINE_LINEAR = linearRoute(20);
const PROPORTIONAL = proportionalRoute(10, 20);
const LINEAR_SHARE = shareRemoved(FINE_LINEAR);
const PROPORTIONAL_SHARE = shareRemoved(PROPORTIONAL);

// Figure 1: the same two routes, read as dose and then as effect.
export function TwoRoutesFigure() {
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
  return <DrawnFigure id="two-routes" title="Two routes to zero, ten steps each"
    caption={<>Read the two charts together. On the dose chart the linear route is the straight one. On the effect
      chart it is the hyperbolic route that falls in even steps, because a little medicine still does a lot
      at low doses. Tap a chart or use the step links to compare any step.</>}
    after={<NumbersTable caption="Two routes, ten steps: dose and effect as a percent"
      head={['Step', 'Linear dose', 'Linear effect', 'Hyperbolic dose', 'Hyperbolic effect']}
      rows={LINEAR.map((dose, i) => [i === 0 ? 'Start' : String(i), pct(dose), pct(LINEAR_EFFECT[i]), pct(HYPERBOLIC[i]), pct(HYPERBOLIC_EFFECT[i])])} />}>
    {({ drawn, run }) => {
      const shared = { xMax: steps, xEnd: `step ${steps}`, active: step, onPick: setStep, drawn, run };
      return <>
        <ShapeChart {...shared} title="Dose, as a share of the starting dose" yLabel="dose" series={doseSeries}
          describe="The linear route falls in ten equal stairs. The hyperbolic route drops quickly at first, then by smaller and smaller amounts near zero." />
        <ShapeChart {...shared} title="Effect on the medicine’s target, as a share of the most it can do" yLabel="effect"
          series={effectSeries}
          describe="Seen as effect, the picture flips. The linear route barely changes the effect at first, then drops steeply in its last steps. The hyperbolic route lowers the effect by the same amount at every step." />
        <StepButtons step={step} max={steps} onStep={setStep} label="Move through the steps"
          describe={value => (value === 0 ? 'Starting dose' : `Step ${value} of ${steps}`)} />
        <Readout live rows={[
          ['Linear', `${pct(LINEAR[step])} of the starting dose · effect ${pct(LINEAR_EFFECT[step])}`],
          ['Hyperbolic', `${pct(HYPERBOLIC[step])} of the starting dose · effect ${pct(HYPERBOLIC_EFFECT[step])}`],
        ]} />
      </>;
    }}
  </DrawnFigure>;
}

// Figure 2: how big each step is compared with the dose just before it.
export function ShareRemovedFigure() {
  const [step, setStep] = useState(18);
  const steps = FINE_LINEAR.length - 1;
  const series = [
    { key: 'linear', label: 'Linear', values: LINEAR_SHARE, kind: 'line', offset: 1 },
    { key: 'proportional', label: 'Proportional', values: PROPORTIONAL_SHARE, kind: 'line', offset: 1 },
  ];
  const pickStep = value => setStep(Math.max(1, value));
  return <DrawnFigure id="share" title="How much of the current dose each step takes"
    caption={<>Twenty equal steps begin as small changes and end as large ones: the last step removes all that
      is left. A proportional route keeps every step the same size relative to the dose, so it is still
      going after twenty steps and needs a final step agreed with the prescriber.</>}
    after={<NumbersTable caption="Twenty steps: share of the current dose each step removes"
      head={['Step', 'Linear dose after', 'Linear share', 'Proportional dose after', 'Proportional share']}
      rows={LINEAR_SHARE.map((share, i) => [String(i + 1), pct(FINE_LINEAR[i + 1]), pct(share), pct(PROPORTIONAL[i + 1]), pct(PROPORTIONAL_SHARE[i])])} />}>
    {({ drawn, run }) => <>
      <ShapeChart xMax={steps} xEnd={`step ${steps}`} active={step} onPick={pickStep} drawn={drawn} run={run}
        title="Share of the dose just before the step" yLabel="share" series={series}
        describe="A linear route of twenty equal steps takes 5% of the dose at first, then a larger and larger share, ending with the whole remaining dose. A 10% proportional route takes the same share every time." />
      <StepButtons step={step} min={1} max={steps} onStep={pickStep} label="Move through the steps"
        describe={value => `Step ${value} of ${steps}`} />
      <Readout live rows={[
        ['Linear', `step ${step} takes ${pct(LINEAR_SHARE[step - 1])} of what was left (${pct(FINE_LINEAR[step - 1])} → ${pct(FINE_LINEAR[step])})`],
        ['Proportional', `step ${step} takes ${pct(PROPORTIONAL_SHARE[step - 1])} of what was left (${pct(PROPORTIONAL[step - 1])} → ${pct(PROPORTIONAL[step])})`],
      ]} />
    </>}
  </DrawnFigure>;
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
        On a linear route, going from the full dose to nine tenths is the same number of milligrams as
        going from a tenth of the starting dose to zero. In the illustration above the first of those changes
        moves the effect by about 2 points. The last one moves it by about 29. That difference is one reason people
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
