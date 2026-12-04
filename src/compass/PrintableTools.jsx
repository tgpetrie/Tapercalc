import React from 'react';
import { CLINICAL_RESOURCES } from '../data/resources.js';
import { ConcurrentMedicationList } from './ConcurrentMedications.jsx';
import { activeHold, currentDose, fmtDose, prettyDate } from './model.js';
import { classify } from './drugClasses.js';

export const PRINTABLE_TOOLS = [
  { id: 'print-pocket', label: 'Pocket Card', title: 'My Full Medicine & Interaction Check' },
  { id: 'print-journal', label: 'Journal Sheet', title: 'Wave or Relapse? Pattern Log' },
  { id: 'print-cbt', label: 'Guide Sheet', title: 'Pairing CBT or CBT-I With Your Taper' },
];

const COLUMNS = ['Date & Days Since Last Cut', 'What Showed Up (Physical, Sensory, Sleep, Mood)', 'Familiar or New?', 'What Helped / Rest Point Decision'];

function PocketCard({ state, heading }) {
  const hold = state && activeHold(state);
  const benzodiazepine = state && (state.drugClass || classify(state.medication)) === 'benzodiazepine';
  const dose = !state || state.baselineRecorded === false ? 'Not recorded' : state.doseSchedule.includes('as needed')
    ? 'As-needed dosing' : fmtDose(hold?.dose ?? currentDose(state));
  return <div className="pocket-card num">
    {heading}
    <p><strong>Primary medication</strong> {state?.medication || '________________'}</p>
    <p><strong>Recorded daily dose</strong> {state ? dose : '________ mg'}</p>
    <p><strong>Active Rest Point</strong> {hold ? hold.isOpenEnded ? 'Open-ended' : `Scheduled until ${prettyDate(hold.endsOn)}` : state ? 'None active' : '________'}</p>
    <strong>Concurrent Medications</strong>
    {state ? <ConcurrentMedicationList medications={state.concurrentMedications} /> : <p>________________________________</p>}
    <p>{benzodiazepine && state.routePlanned ? 'I am gradually tapering a benzodiazepine. ' : ''}
      Before prescribing a new medication, especially opioids, sedatives, or fluoroquinolone antibiotics, please check for interactions or side effects that could overlap with withdrawal.</p>
    <p className="draft-watermark">Patient discussion card · Confirm with care team</p>
  </div>;
}

function PatternLog() {
  return <>
    <p>Record when symptoms appeared, what felt familiar, and what helped. Bring the sheet to your care team to discuss patterns and whether to hold.</p>
    <table className="summary__table pattern-sheet num" aria-label="Symptom pattern log">
      <thead><tr>{COLUMNS.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{Array.from({ length: 7 }, (_, row) => <tr key={row}>{COLUMNS.map(label => <td key={label} />)}</tr>)}</tbody>
    </table>
  </>;
}

function BehavioralGuide() {
  return <>
    <h3>What to ask a therapist</h3>
    <blockquote>Do you offer CBT-I for insomnia or CBT for anxiety, and are you comfortable working with someone gradually tapering a benzodiazepine?</blockquote>
    <p>Ask how you and your therapist will adapt the work during a difficult stretch and whether they can coordinate with your prescriber.</p>
    <h3>Keep a separate sleep record</h3>
    <p>Record bedtime, wake time, estimated time to fall asleep, awakenings, and how you felt in the morning. Keep daily mg or mL calculations in your taper record. At an appointment you can look at the two records side by side.</p>
    <p>The VA’s free CBT-i Coach app for iOS and Android is designed to use with a provider. The VA also offers Insomnia Coach for self-guided use.</p>
    <p><a href={CLINICAL_RESOURCES.cbtCoach} target="_blank" rel="noreferrer">VA National Center for PTSD · CBT-i Coach</a></p>
  </>;
}

export default function PrintableTools({ selected, state, onBack, onOpen, onQuestions }) {
  const tool = PRINTABLE_TOOLS.find(item => item.id === selected);
  if (!tool) return <div className="reading">
    <button className="back-link" onClick={onBack}>← the shelf</button>
    <h2>Printable tools</h2>
    <button type="button" className="door" onClick={onQuestions}>Questions to Ask Your Prescriber or Pharmacist</button>
    <ul className="shelf">{PRINTABLE_TOOLS.map(item => <li key={item.id}><button type="button" onClick={() => onOpen(item.id)}>
      {item.label}<span className="shelf__hint">{item.title}</span>
    </button></li>)}</ul>
  </div>;

  const heading = <header className="printable-tool__header"><p>COMPASS {tool.label}</p><h2>{tool.title}</h2></header>;
  return <article className={`reading printable-tool ${selected === 'print-pocket' ? 'printable-tool--pocket' : ''}`}>
    <div className="printable-tool__controls settings__actions">
      <button className="back-link" onClick={() => onOpen('printables')}>← printable tools</button>
      <button className="door door--primary" type="button" onClick={() => window.print()}>Print This Sheet</button>
    </div>
    {selected === 'print-pocket' ? <PocketCard state={state} heading={heading} />
      : <>{heading}{selected === 'print-journal' ? <PatternLog /> : <BehavioralGuide />}</>}
  </article>;
}
