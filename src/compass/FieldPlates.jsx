import React, { useState } from 'react';
import { InkSyringe } from './MeasureGuide.jsx';
import { LibraryFigures } from './LibraryFigures.jsx';
import { currentDose } from './model.js';

/**
 * The drawings that open each Library chapter, from "Compass Library" in
 * Claude Design. Ink on the paper, one small text control each, no motion
 * beyond a fade. Every number is a worked example or the person's own record.
 */

function Choices({ label, options, value, onChange }) {
  return <div className="plate__choices" role="group" aria-label={label}>
    {options.map((option, index) => <button key={option} type="button" className="plate__choice"
      aria-pressed={value === index} onClick={() => onChange(index)}>{option}</button>)}
  </div>;
}

function Plate({ label, children }) {
  return <div className="plate">
    <p className="plate__label">{label}</p>
    {children}
  </div>;
}

const DOSES = [
  { label: '9.5 mg', whole: 4, half: true, ml: 0.5, plain: 'Four 2 mg tablets and a half + 0.5 mL liquid.' },
  { label: '4.28 mg', whole: 2, half: false, ml: 0.28, plain: 'Two 2 mg tablets + 0.28 mL liquid.' },
  { label: '0.35 mg', whole: 0, half: false, ml: 0.35, plain: '0.35 mL liquid only.' },
];

function Tablets({ whole, half }) {
  const count = whole + (half ? 1 : 0);
  if (!count) return null;
  return <svg className="plate__tablets" viewBox={`0 0 ${count * 36} 32`} width={count * 36} height="32" aria-hidden="true">
    {Array.from({ length: whole }, (_, index) => <g key={index} transform={`translate(${index * 36} 0)`}>
      <circle className="plate__line" cx="16" cy="16" r="14" />
      <path className="plate__soft" d="M16 3v26" />
    </g>)}
    {half && <g transform={`translate(${whole * 36} 0)`}>
      <path className="plate__line" d="M16 2a14 14 0 0 0 0 28Z" />
      <path className="plate__pencil" d="M16 2a14 14 0 0 1 0 28" />
    </g>}
  </svg>;
}

export function DosePlate() {
  const [choice, setChoice] = useState(1);
  const dose = DOSES[choice];
  return <Plate label="oral syringe and scored tablets · an example with 2 mg tablets and 1 mg/mL liquid">
    <Choices label="Example dose" options={DOSES.map(item => item.label)} value={choice} onChange={setChoice} />
    <Tablets {...dose} />
    <InkSyringe ml={dose.ml} size={1} graduation={0.01} label="Example" />
    <p className="plate__caption">{dose.plain}</p>
    <p className="plate__note">A worked example, not your prescription. Ask a pharmacist which tablets can be split and how to read your syringe.</p>
  </Plate>;
}

const CURVE_DOSES = [20, 10, 5, 1];
const occupancy = dose => dose / (dose + 1.5);
const percent = dose => Math.round(occupancy(dose) * 100);
const cx = dose => 44 + dose / 20 * 372;
const cy = dose => 200 - occupancy(dose) * 176;
const CURVE = Array.from({ length: 81 }, (_, index) => {
  const dose = index / 4;
  return `${index ? 'L' : 'M'}${cx(dose).toFixed(1)} ${cy(dose).toFixed(1)}`;
}).join('');

export function CurvePlate() {
  const [choice, setChoice] = useState(0);
  const dose = CURVE_DOSES[choice];
  const next = dose === 1 ? 0 : dose / 2;
  return <Plate label="why the steps shrink · an illustrative curve">
    <Choices label="Dose on the curve" options={CURVE_DOSES.map(item => `${item} mg`)} value={choice} onChange={setChoice} />
    <svg className="plate__svg" viewBox="0 0 440 236" role="img"
      aria-label={`Illustrative occupancy curve with a marker at ${dose} mg, about ${percent(dose)} percent`}>
      <path className="plate__soft" d="M44 18V200H420" />
      <path className="plate__line" d={CURVE} />
      <path className="plate__drop" d={`M${cx(dose)} ${cy(dose)}H${cx(next)}V${cy(next)}`} />
      <circle className="plate__here" cx={cx(dose)} cy={cy(dose)} r="6" />
      {[0, 5, 10, 20].map(tick => <text key={tick} x={cx(tick)} y="218" textAnchor="middle">{tick}</text>)}
      <text x="420" y="233" textAnchor="end">dose, mg</text>
      <text x="38" y={200 - 176 + 4} textAnchor="end">100%</text>
      <text x="38" y={200 - 88 + 4} textAnchor="end">50%</text>
      <text x="48" y="14">effect on the target</text>
    </svg>
    <p className="plate__caption">{`${dose} mg · about ${percent(dose)}% on this curve. Going to ${next} mg lowers it by ${percent(dose) - percent(next)} points.`}</p>
    <p className="plate__note">occupancy = dose ÷ (dose + 1.5). It is not any one medicine. The shape follows{' '}
      <a href="https://doi.org/10.1016/S2215-0366(19)30032-X" target="_blank" rel="noopener noreferrer">Horowitz &amp; Taylor (2019)</a>,
      who analysed SSRI imaging; the evidence for other medicines is thinner.</p>
  </Plate>;
}

export function WavePlate() {
  return <div className="plate plate--figure"><LibraryFigures names={['waves']} /></div>;
}

export function BriefPlate({ state, onOpen }) {
  const start = state?.events?.[0];
  const rows = start
    ? [['medicine', state.medication], ['set out at', `${start.dose} mg`], ['today', `${Number(currentDose(state).toFixed(3))} mg`]]
    : [['medicine', 'Diazepam, as an example'], ['set out at', '10 mg'], ['today', '4.28 mg']];
  return <Plate label={start ? 'your one-page summary for appointments' : 'a one-page summary for appointments · example'}>
    <div className="plate__sheet">
      <p className="plate__sheet-title">Taper brief</p>
      <dl>{rows.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
      <p className="plate__note">A route draft, not medical advice.</p>
    </div>
    <button className="margin-link" type="button" onClick={onOpen}>{start ? 'Open the full summary →' : 'Open the prescriber worksheet →'}</button>
  </Plate>;
}
