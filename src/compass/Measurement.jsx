import React from 'react';
import { FORMULATION_REVIEW, SLOTS, SYRINGE_GRADUATIONS, SYRINGE_SIZES, isLiquid, measureDose, tidy } from './measurement.js';

export function FormulationFields({ value = {}, onChange }) {
  const change = (key, next) => onChange({ ...value, verified: false, [key]: next });
  const number = (key, label) => <label className="welcome__field">{label}
    <input type="number" min="0.000001" step="any" value={value[key] || ''}
      onChange={event => change(key, Number(event.target.value))} required />
  </label>;
  return <div className="clinical-fields">
    <label className="welcome__field">Formulation
      <select value={value.type || ''} onChange={event => onChange({ type: event.target.value, syringeSize: 1, graduation: 0.01 })}>
        <option value="">Unspecified</option>
        <option value="tablet">Tablet</option>
        <option value="liquid">Oral liquid</option>
        <option value="compounded">Compounded oral liquid</option>
      </select>
    </label>
    {value.type === 'tablet' && <>
      {number('strength', 'Tablet strength (mg)')}
      <label className="welcome__field">Scoring
        <select required value={value.scoring || ''} onChange={event => change('scoring', Number(event.target.value))}>
          <option value="">Select scoring</option>
          <option value={1}>Whole only</option>
          <option value={0.5}>Scored halves (0.5)</option>
        </select>
      </label>
    </>}
    {isLiquid(value) && <>
      {number('concentration', 'Concentration (mg/mL)')}
      <label className="welcome__field">Oral syringe size
        <select value={value.syringeSize} onChange={event => change('syringeSize', Number(event.target.value))}>
          {SYRINGE_SIZES.map(size => <option key={size} value={size}>{size} mL</option>)}
        </select>
      </label>
      <label className="welcome__field">Syringe graduation
        <select value={value.graduation} onChange={event => change('graduation', Number(event.target.value))}>
          {SYRINGE_GRADUATIONS.map(size => <option key={size} value={size}>{size} mL</option>)}
        </select>
      </label>
      <label><input type="checkbox" checked={Boolean(value.verified)}
        onChange={event => change('verified', event.target.checked)} /> Measurements verified with my pharmacist or prescriber</label>
    </>}
  </div>;
}

export function SlotFields({ strategy, onChange }) {
  return <fieldset className="clinical-fields">
    <legend>Dose slots</legend>
    <label><input type="checkbox" checked={Boolean(strategy.slots)}
      onChange={event => onChange({ slots: event.target.checked ? {} : null, targetSlot: 'Morning' })} /> Target reductions to one dose slot</label>
    {strategy.slots && <>
      {SLOTS.map(slot => <label key={slot} className="welcome__field">{slot} (mg)
        <input type="number" min="0" step="any" value={strategy.slots[slot] ?? ''}
          onChange={event => onChange({ slots: { ...strategy.slots, [slot]: Number(event.target.value) } })} />
      </label>)}
      <label className="welcome__field">Reduce this slot
        <select value={strategy.targetSlot} onChange={event => onChange({ targetSlot: event.target.value })}>
          {SLOTS.map(slot => <option key={slot}>{slot}</option>)}
        </select>
      </label>
      <p className="num">Daily total {tidy(Object.values(strategy.slots).reduce((a, b) => a + b, 0))} mg</p>
    </>}
  </fieldset>;
}

function Syringe({ ml, size, graduation, label }) {
  const x = value => 12 + 276 * value / size;
  const count = Math.round(size / graduation);
  const major = Math.max(1, Math.round(size / 10 / graduation));
  return <svg className="syringe" viewBox="0 0 300 44" role="img" aria-label={`${label} plunger at ${ml} mL on a ${size} mL oral syringe`}>
    <rect x="12" y="8" width="276" height="24" fill="none" stroke="currentColor" />
    {Array.from({ length: count + 1 }, (_, i) => <line key={i} x1={x(i * graduation)} x2={x(i * graduation)}
      y1="8" y2={i % major === 0 ? 21 : 14} stroke="currentColor" opacity={i % major === 0 ? 0.7 : 0.27} />)}
    <line x1={x(ml)} x2={x(ml)} y1="3" y2="36" stroke="currentColor" strokeWidth="3" />
  </svg>;
}

export function DailyMeasurement({ strategy, baseline, dose, previousDose = dose }) {
  const result = measureDose(dose, previousDose, strategy, baseline);
  if (result.rounded == null && !result.slots) return null;
  const form = strategy.formulation;
  const syringe = (ml, label) => ml > 0 && ml <= form.syringeSize &&
    <Syringe key={label} ml={ml} size={form.syringeSize} graduation={form.graduation} label={label} />;
  return <div className="measurement num">
    <div className="measurement__volume">{result.ml != null ? `${result.ml} mL` : `${dose} mg`}</div>
    {result.rounded != null && <div>{result.rounded} mg measurable · {dose} mg nominal</div>}
    {result.slots ? <dl className="slot-grid">{SLOTS.map(slot =>
      <div key={slot}><dt>{slot}</dt><dd>{result.slots[slot]} mg nominal
        {result.slotsMl && <><br />{result.slotsMl[slot]} mL {syringe(result.slotsMl[slot], slot)}</>}
      </dd></div>)}</dl> : result.ml != null && syringe(result.ml, 'Daily total')}
    {result.review && <p className="caution">{FORMULATION_REVIEW}</p>}
  </div>;
}
