import React, { useLayoutEffect, useRef, useState } from 'react';
import { FORMULATION_REVIEW, SLOTS, SYRINGE_GRADUATIONS, SYRINGE_SIZES, incrementMg, isHybrid, isLiquid, measureDose, tidy } from './measurement.js';

const TYPES = [['', 'Unspecified'], ['tablet', 'Tablet'], ['liquid', 'Oral liquid'], ['compounded', 'Compounded oral liquid'], ['hybrid', 'Tablet + oral liquid']];

function MeasurementChoice({ cards, label, value, options, onChange, required }) {
  if (!cards) return <label className="welcome__field">{label}
    <select value={value} required={required} onChange={event => onChange(event.target.value)}>
      {options.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
    </select>
  </label>;
  return <fieldset className="measurement-choice">
    <legend>{label}</legend>
    <div className="draft-pills">
      {options.filter(([id]) => !required || id !== '').map(([id, title]) => <label key={id} className="chip">
        <input type="radio" name={label} required={required} checked={String(id) === String(value)}
          onChange={() => onChange(id)} />{title}
      </label>)}
    </div>
  </fieldset>;
}

export const CONCENTRATION_PRESETS = [0.1, 1];
const DEFAULT_STRENGTHS = [0.25, 0.5, 1, 2, 5];

/** The smallest listed oral syringe that holds `dose` mg at `concentration` mg/mL. */
export function syringeFor(dose, concentration, current) {
  if (!(dose > 0) || !(concentration > 0)) return current;
  const volume = dose / concentration;
  return SYRINGE_SIZES.find(size => volume <= size + 1e-9) ?? SYRINGE_SIZES.at(-1);
}

export function FormulationFields({ value = {}, onChange, cards = false, strengths = DEFAULT_STRENGTHS, dose }) {
  const change = (key, next) => onChange({ ...value, verified: false, [key]: next,
    // A new concentration picks the smallest syringe that can hold the largest single measurement.
    ...(key === 'concentration' ? { syringeSize: syringeFor(dose, next, value.syringeSize) } : {}) });
  const number = (key, label) => <label className="welcome__field">{label}
    <input type="number" min="0.000001" step="any" value={value[key] || ''}
      onChange={event => change(key, Number(event.target.value))} required />
  </label>;
  const presets = (key, options, unit, label) => <div className="draft-pills formulation-presets" role="group" aria-label={label}>
    {options.map(option => <button type="button" className="chip num" key={option} aria-pressed={value[key] === option}
      onClick={() => change(key, option)}>{option} {unit}</button>)}
  </div>;
  return <div className="clinical-fields">
    <MeasurementChoice cards={cards} label="Formulation" value={value.type || ''} options={TYPES}
      onChange={type => onChange({ type, syringeSize: 1, graduation: 0.01 })} />
    {isHybrid(value) && <p className="draft-preview__note">The draft uses permitted tablet portions first and measures the remainder as liquid. Confirm that your pharmacist or prescriber has approved using these two formulations together.</p>}
    {(value.type === 'tablet' || isHybrid(value)) && <>
      {presets('strength', strengths.length ? strengths : DEFAULT_STRENGTHS, 'mg', 'Common tablet strengths')}
      {number('strength', 'Tablet strength (mg)')}
      <MeasurementChoice cards={cards} label="Scoring" required value={value.scoring || ''}
        options={[[ '', 'Select scoring'], [1, 'Whole only'], [0.5, 'Scored halves (0.5)']]}
        onChange={choice => change('scoring', Number(choice))} />
    </>}
    {isLiquid(value) && <>
      {presets('concentration', CONCENTRATION_PRESETS, 'mg/mL', 'Common concentrations')}
      {number('concentration', 'Concentration (mg/mL)')}
      <MeasurementChoice cards={cards} label="Oral syringe size" value={value.syringeSize}
        options={SYRINGE_SIZES.map(size => [size, `${size} mL`])} onChange={choice => change('syringeSize', Number(choice))} />
      <MeasurementChoice cards={cards} label="Syringe graduation" value={value.graduation}
        options={SYRINGE_GRADUATIONS.map(size => [size, `${size} mL`])} onChange={choice => change('graduation', Number(choice))} />
      <label><input type="checkbox" checked={Boolean(value.verified)}
        onChange={event => change('verified', event.target.checked)} /> Measurements verified with my pharmacist or prescriber</label>
    </>}
  </div>;
}

export function SlotFields({ strategy, onChange, cards = false }) {
  return <fieldset className="clinical-fields">
    <legend>Dose slots</legend>
    <label><input type="checkbox" checked={Boolean(strategy.slots)}
      onChange={event => onChange({ slots: event.target.checked ? {} : null, targetSlot: 'Morning' })} /> Target reductions to one dose slot</label>
    {strategy.slots && <>
      {SLOTS.map(slot => <label key={slot} className="welcome__field">{slot} (mg)
        <input type="number" min="0" step="any" value={strategy.slots[slot] ?? ''}
          onChange={event => onChange({ slots: { ...strategy.slots, [slot]: Number(event.target.value) } })} />
      </label>)}
      <MeasurementChoice cards={cards} label="Reduce this slot" value={strategy.targetSlot}
        options={SLOTS.map(slot => [slot, slot])} onChange={targetSlot => onChange({ targetSlot })} />
      <p className="num">Daily total {tidy(Object.values(strategy.slots).reduce((a, b) => a + b, 0))} mg</p>
    </>}
  </fieldset>;
}

const BARREL_START = 20;
const BARREL_WIDTH = 154;
const SYRINGE_WIDTH = 352;
const MIN_TICK_GAP = 4;

function Syringe({ ml, size, graduation, label }) {
  const drawing = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const svg = drawing.current;
    const measure = () => setWidth(svg.getBoundingClientRect().width);
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    measure();
    return () => observer.disconnect();
  }, []);
  const travel = BARREL_WIDTH * ml / size;
  const count = Math.round(size / graduation);
  const spacing = width * BARREL_WIDTH / SYRINGE_WIDTH / count;
  const stride = [1, 2, 5, 10, 20, 25, 50, 100].find(step => count % step === 0 && spacing * step >= MIN_TICK_GAP) ?? count;
  const scaleX = index => BARREL_START + BARREL_WIDTH * index / count;
  return <div className="syringe-diagram">
    <svg ref={drawing} className="syringe" viewBox={`0 0 ${SYRINGE_WIDTH} 74`} role="img"
    aria-label={`${label} plunger at ${ml} mL on a ${size} mL oral syringe with ${graduation} mL graduations`}>
    <g strokeWidth="1.25" strokeLinejoin="round">
      <path className="measurement-paper" d="M20 43h-7l-4 3H3v7h6l4 3h7Z" />
      <rect className="measurement-paper" x="20" y="34" width="154" height="30" rx="2" />
      <rect className="syringe__fluid" x="20" y="35" width="154" height="28"
        style={{ '--fluid-scale': ml / size }} />
      <g className="syringe__plunger" style={{ '--plunger-travel': `${travel}px` }}>
        <path className="measurement-paper" d="M24 46h158v6H24Z M182 40h4v18h-4Z" />
        <path className="syringe__gasket" d="M20 35.5h4v27h-4Z" />
      </g>
      <path className="syringe__outline" d="M174 34H22q-2 0-2 2v26q0 2 2 2h152 M174 29v15m0 10v15" />
      {Array.from({ length: count / stride + 1 }, (_, index) => {
        const step = index * stride;
        const isMajor = index % 5 === 0 || step === count;
        return <path key={step} className={isMajor ? 'syringe__major' : 'syringe__minor'}
          vectorEffect="non-scaling-stroke" d={`M${scaleX(step)} 35v${isMajor ? 8 : 4}`} />;
      })}
      <g className="syringe__plunger" style={{ '--plunger-travel': `${travel}px` }}>
        <path className="syringe__outline" d="M20 35V21h5" />
        <text className="num syringe__label" x="28" y="25">{ml} mL</text>
      </g>
    </g>
    </svg>
    <p className="syringe__scale"><span>{size} mL syringe</span>{' · '}
      <span>{graduation} mL graduations</span>
      {stride > 1 && <>{' · '}<span>Drawing ticks every {tidy(stride * graduation)} mL</span></>}</p>
  </div>;
}

function TabletIcon({ fraction = 1, scored, review = false }) {
  const partial = fraction < 1;
  const angle = 2 * Math.PI * fraction;
  const edgeX = 14 - 10 * Math.sin(angle);
  const edgeY = 14 - 10 * Math.cos(angle);
  const fill = review ? 'tablet-portions__review' : 'tablet-portions__fill';
  return <>
    <circle cx="14" cy="14" r="10" className="tablet-portions__paper" />
    {partial ? <path className={fill}
      d={`M14 14V4A10 10 0 ${fraction > 0.5 ? 1 : 0} 0 ${edgeX} ${edgeY}Z`} />
      : <circle cx="14" cy="14" r="10" className={fill} />}
    <circle cx="14" cy="14" r="10" className="syringe__outline" />
    {partial ? <path className="syringe__outline" d={`M14 4v10L${edgeX} ${edgeY}`} strokeDasharray="2 2" />
      : scored && <path className="syringe__outline" d="M14 4v20" />}
  </>;
}

function TabletPortions({ amount, form, cut = 0 }) {
  const portions = tidy(amount / form.strength);
  const whole = Math.floor(portions);
  const fraction = tidy(portions - whole);
  const shown = Math.min(whole, 5);
  const partial = fraction > 0;
  const scored = form.scoring === 0.5;
  const offScore = partial && (!scored || fraction !== 0.5);
  const smallCut = cut > 0 && cut < incrementMg(form) - 1e-9;
  const icons = shown + Number(partial);
  return <>
    {icons > 0 && <div className="tablet-portions">
      <svg className="tablet-portions__icons" viewBox={`0 0 ${icons * 28} 28`}
        width={icons * 28} height="28" aria-hidden="true">
        {Array.from({ length: shown }, (_, index) => <g key={index} transform={`translate(${index * 28} 0)`}>
          <TabletIcon scored={scored} />
        </g>)}
        {partial && <g transform={`translate(${shown * 28} 0)`}>
          <TabletIcon fraction={fraction} review={offScore} />
        </g>}
      </svg>
      <span className="num">{portions} {portions === 1 ? 'tablet' : 'tablets'}</span>
    </div>}
    {smallCut && <div className="tablet-portions">
      <svg className="tablet-portions__icons" viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
        <TabletIcon fraction={cut / form.strength} review />
      </svg>
      <span className="num">{tidy(cut / form.strength)} tablet reduction</span>
    </div>}
  </>;
}

export function DailyMeasurement({ strategy, baseline, dose, previousDose = dose }) {
  const result = measureDose(dose, previousDose, strategy, baseline);
  if (result.rounded == null && !result.slots) return null;
  const form = strategy.formulation;
  const tablet = form?.type === 'tablet' && incrementMg(form) != null;
  const hybrid = result.tabletMg != null;
  const cut = tidy(previousDose - dose);
  const amounts = result.slots ? Object.values(result.slots) : [dose];
  const offScore = tablet && amounts.some(amount =>
    Math.abs(amount - Math.round(amount / incrementMg(form)) * incrementMg(form)) > 1e-9);
  const syringe = (ml, label) => ml <= form.syringeSize
    ? <Syringe ml={ml} size={form.syringeSize} graduation={form.graduation} label={label} />
    : <p className="draft-preview__note">This volume exceeds the selected syringe size. Ask your pharmacist how to measure it.</p>;
  const combination = (tabletMg, ml, label) => <>
    <span>{tabletMg} mg from tablet · {ml} mL liquid</span>
    {tabletMg > 0 && <TabletPortions amount={tabletMg} form={form} />}
    {ml > 0 && syringe(ml, label)}
  </>;
  return <div className="measurement num">
    {!hybrid && <div className="measurement__volume">{result.ml != null ? `${result.ml} mL` : `${dose} mg`}</div>}
    {result.rounded != null && <div>{result.rounded} mg measurable · {dose} mg nominal</div>}
    {result.slots ? <dl className={result.slotsMl ? 'slot-grid slot-grid--liquid' : 'slot-grid'}>{SLOTS.map(slot =>
      <div key={slot}><dt>{slot}</dt><dd>{result.slots[slot]} mg nominal
        {hybrid ? <><br />{combination(result.slotsTabletMg[slot], result.slotsMl[slot], slot)}</>
          : result.slotsMl && <><br />{result.slotsMl[slot]} mL {syringe(result.slotsMl[slot], slot)}</>}
        {tablet && <TabletPortions amount={result.slots[slot]} form={form}
          cut={slot === strategy.targetSlot ? cut : 0} />}
      </dd></div>)}</dl> : hybrid ? combination(result.tabletMg, result.ml, 'Liquid portion')
      : result.ml != null ? syringe(result.ml, 'Daily total') : tablet && <TabletPortions amount={dose} form={form} cut={cut} />}
    {(result.review || offScore) && <p className="caution">{FORMULATION_REVIEW}</p>}
  </div>;
}
