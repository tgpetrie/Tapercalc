import React, { useEffect, useState } from 'react';
import { ConcurrentMedicationList } from './ConcurrentMedications.jsx';
import { activeHold, currentDose, fmtDose, prettyDate } from './model.js';
import { classify } from './drugClasses.js';

export const PRINTABLE_TOOLS = [
  { id: 'print-appointment', label: 'Appointment Prep Sheet', title: 'Prescriber / Pharmacist Appointment Prep', format: 'US Letter · 1 page' },
  { id: 'print-pocket', label: 'Wallet Pocket Card', title: 'My Full Medicine & Interaction Check', format: 'US Letter · Cut & fold' },
  { id: 'print-journal', label: 'Journal Sheet', title: 'Daily Dose & Symptom Log', format: 'US Letter · 7 rows' },
  { id: 'print-micro', label: 'Micro-Taper Log', title: 'Daily Micro-Taper Measurement Log', format: 'US Letter · 7 rows' },
];

const JOURNAL_COLUMNS = ['Date and time', 'Actual dose (mg or mL)', 'Sleep, symptoms, and timing', 'What helped or what to ask'];
const MICRO_COLUMNS = ['Date and dose slot', 'Target dose (mg)', 'Drawn volume (mL)', 'Actual dose (mg)', 'Checked □'];

function PocketCard({ state, heading, medicine }) {
  const hold = state && activeHold(state);
  const benzodiazepine = state && (state.drugClass || classify(state.medication)) === 'benzodiazepine';
  const dose = !state || state.baselineRecorded === false ? 'Not recorded' : state.doseSchedule.includes('as needed')
    ? 'As-needed dosing' : fmtDose(hold?.dose ?? currentDose(state));
  return <div className="pocket-card num">
    {heading}
    <p><strong>Primary medication</strong> {medicine || '________________'}</p>
    <p><strong>Recorded daily dose</strong> {state ? dose : '________ mg'}</p>
    <p><strong>Active Rest Point</strong> {hold ? hold.isOpenEnded ? 'Open-ended' : `Scheduled until ${prettyDate(hold.endsOn)}` : state ? 'None active' : '________'}</p>
    <strong>Concurrent Medications</strong>
    {state ? <ConcurrentMedicationList medications={state.concurrentMedications} /> : <p>________________________________</p>}
    <p>{benzodiazepine && state.routePlanned ? 'I am gradually tapering a benzodiazepine. ' : ''}
      Before prescribing a new medication, especially opioids, sedatives, or fluoroquinolone antibiotics, please check for interactions or side effects that could overlap with withdrawal.</p>
    <p className="draft-watermark">Patient discussion card · Confirm with care team</p>
  </div>;
}

function DoseLogSheet({ micro, medicine, value }) {
  const columns = micro ? MICRO_COLUMNS : JOURNAL_COLUMNS;
  return <>
    <p>Medication {medicine || '____________________'} &nbsp; Week of ____________________</p>
    {micro ? <p>Pharmacy-confirmed concentration {value || '______'} mg/mL &nbsp; Syringe graduation ______ mL</p>
      : <p>Last dose change ____________________ &nbsp; Rest Point dates ____________________</p>}
    <table className="summary__table pattern-sheet" aria-label={micro ? 'Micro-taper measurement log' : 'Daily dose and symptom log'}>
      <thead><tr>{columns.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{Array.from({ length: 7 }, (_, row) => <tr key={row}>{columns.map(label => <td key={label} />)}</tr>)}</tbody>
    </table>
    <p>Follow-up questions __________________________________________________</p>
  </>;
}

function AppointmentSheet({ medicine, dose, pace, symptoms }) {
  return <>
    <p><strong>Medication</strong> {medicine || '____________________'} &nbsp; <strong>Current daily dose</strong> {dose || '____________'}</p>
    <p><strong>Current taper pace</strong> {pace || '____________________'} &nbsp; <strong>Last change date</strong> ____________</p>
    <p><strong>Symptoms to discuss</strong> {symptoms || '___________________________________________________'}</p>
    <h3>Questions for the visit</h3>
    <ul>
      <li>How should we review worsening symptoms, and when should we follow up?</li>
      <li>Can a commercial liquid meet my needs, or should we discuss a compounded product?</li>
      <li>What concentration, syringe size, and graduations should I use? Can we verify the smallest planned amount together?</li>
      <li>Which medicines or supplements should the pharmacist check for interactions?</li>
    </ul>
    <p><strong>Decisions and next steps</strong> ___________________________________________________</p>
  </>;
}

export default function PrintableTools({ selected, state, onBack, onOpen, onQuestions }) {
  const [drafts, setDrafts] = useState({});
  const [printNext, setPrintNext] = useState(null);
  const tool = PRINTABLE_TOOLS.find(item => item.id === selected);
  const draft = drafts[selected] || {};
  const medicine = draft.medicine ?? state?.medication ?? '';
  const dose = draft.dose ?? (state && state.baselineRecorded !== false && !state.doseSchedule.includes('as needed') ? fmtDose(currentDose(state)) : '');
  useEffect(() => {
    if (!printNext || printNext !== selected) return;
    const frame = requestAnimationFrame(() => {
      setPrintNext(null);
      window.print();
    });
    return () => cancelAnimationFrame(frame);
  }, [printNext, selected]);
  function field(name, label, value = draft[name] ?? '') {
    return <label className="welcome__field">{label}<input value={value} maxLength={90}
      onChange={event => setDrafts(previous => ({
        ...previous, [selected]: { ...previous[selected], [name]: event.target.value },
      }))} /></label>;
  }
  if (!tool) return <div className="reading">
    <button className="back-link" onClick={onBack}>← Back to Library</button>
    <h2>Printable tools</h2>
    <div className="print-studio-grid">{PRINTABLE_TOOLS.map(item => <article className="print-studio-card" key={item.id}>
      <div className="print-studio-thumbnail" aria-hidden="true"><span /><span /><span /><span /></div>
      <span className="num print-studio-format">{item.format}</span>
      <h3>{item.label}</h3><p>{item.title}</p>
      <div className="settings__actions">
        <button className="door" type="button" aria-label={`Preview & Customize ${item.label}`} onClick={() => onOpen(item.id)}>Preview &amp; Customize</button>
        <button className="margin-link" type="button" aria-label={`Print / Save PDF ${item.label}`} onClick={() => {
          setPrintNext(item.id);
          onOpen(item.id);
        }}>Print / Save PDF</button>
      </div>
    </article>)}</div>
  </div>;

  const heading = <header className="printable-tool__header"><p>COMPASS {tool.label}</p><h2>{tool.title}</h2></header>;
  return <article className={`reading printable-tool ${selected === 'print-pocket' ? 'printable-tool--pocket' : ''}`}>
    <div className="printable-tool__controls settings__actions">
      <button className="back-link" onClick={onBack}>← Back to Library</button>
      <button className="back-link" onClick={() => onOpen('printables')}>← printable tools</button>
      <button className="door door--primary" type="button" onClick={() => window.print()}>Print / Save PDF</button>
    </div>
    <div className="printable-tool__controls print-customization">
      {field('medicine', 'Medication on this sheet', medicine)}
      {selected === 'print-appointment' && <>
        {field('dose', 'Current daily dose', dose)}{field('pace', 'Taper pace')}{field('symptoms', 'Top symptoms')}
        <button type="button" className="door" onClick={onQuestions}>Questions to Ask Your Prescriber or Pharmacist</button>
      </>}
      {selected === 'print-micro' && field('concentration', 'Pharmacy-confirmed concentration (mg/mL)')}
    </div>
    {selected === 'print-pocket' ? <PocketCard state={state} heading={heading} medicine={medicine} />
      : <>{heading}{selected === 'print-appointment'
        ? <AppointmentSheet medicine={medicine} dose={dose} pace={draft.pace} symptoms={draft.symptoms} />
        : <DoseLogSheet micro={selected === 'print-micro'} medicine={medicine} value={draft.concentration} />}</>}
  </article>;
}
