import React, { useEffect, useState } from 'react';
import { ConcurrentMedicationList } from './ConcurrentMedications.jsx';
import { activeHold, currentDose, fmtDose, prettyDate, todayISO } from './model.js';
import { visitReport } from './visitReport.js';
import { classify } from './drugClasses.js';

export const PRINTABLE_TOOLS = [
  { id: 'print-appointment', label: 'Prescriber Worksheet', title: 'Prescriber Discussion & Taper Plan Worksheet', format: 'US Letter · fills from your log' },
  { id: 'print-pocket', label: 'Doctor Visit Pocket Card', title: 'My Full Medicine & Interaction Check', format: 'US Letter · Cut & fold' },
  { id: 'print-journal', label: '30-Day Journal Sheet', title: '30-Day Taper Journal', format: 'US Letter · 30 rows' },
  { id: 'print-micro', label: 'Micro-Taper Log', title: 'Daily Micro-Taper Measurement Log', format: 'US Letter · 7 rows' },
];

const JOURNAL_COLUMNS = ['Day', 'Date', 'Actual dose (mg or mL)', 'Sleep, symptoms, and context', 'What helped or what to ask'];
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
  const rows = micro ? 7 : 30;
  return <>
    <p>Medication {medicine || '____________________'} &nbsp; {micro ? 'Week' : 'Month'} of ____________________</p>
    {micro ? <p>Pharmacy-confirmed concentration {value || '______'} mg/mL &nbsp; Syringe graduation ______ mL</p>
      : <p>Last dose change ____________________ &nbsp; Rest Point dates ____________________</p>}
    <table className={`summary__table pattern-sheet${micro ? '' : ' pattern-sheet--month'}`} aria-label={micro ? 'Micro-taper measurement log' : 'Daily dose and symptom log'}>
      <thead><tr>{columns.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{Array.from({ length: rows }, (_, row) => <tr key={row}>{columns.map(label =>
        <td key={label} className="num">{label === 'Day' ? row + 1 : ''}</td>)}</tr>)}</tbody>
    </table>
    <p>Follow-up questions __________________________________________________</p>
  </>;
}

const BLANK = '___________________________________________';

function ReportLine({ label, value, fallback = BLANK }) {
  return <p><strong>{label}</strong> {Array.isArray(value) ? value.join(' · ') : value || fallback}</p>;
}

function AppointmentSheet({ medicine, dose, pace, symptoms, report, fromCalculator, historyDays }) {
  const doseHistory = report?.doseHistory[historyDays];
  return <>
    {report ? <p className="printable-tool__source">Filled in from the record on this device through {prettyDate(todayISO())}. Use the fields above to customize the worksheet before printing.</p>
      : fromCalculator ? <p className="printable-tool__source">Plan lines come from your calculator draft. It is a draft to discuss, not a record of doses taken. The record lines stay blank to fill in by hand.</p>
      : <p className="printable-tool__source">No record on this device yet. Fill in the lines by hand, or start a record to fill them automatically.</p>}
    <h3>Medication &amp; plan</h3>
    <ReportLine label="Medication" value={medicine} fallback="____________________" />
    <ReportLine label="Current daily dose" value={dose} fallback="____________" />
    <ReportLine label="Current taper pace" value={pace} fallback="____________________" />
    <ReportLine label="Last dose change" value={report?.lastChange} fallback="____________" />
    <h3>What the record shows</h3>
    <ReportLine label="Logged doses, last 30 days" value={report?.doses30} />
    <ReportLine label="Logged doses, last 90 days" value={report?.doses90} />
    <ReportLine label="Rest Points, last 90 days" value={report?.restPoints} />
    <ReportLine label="Top symptoms, last 30 days" value={symptoms} />
    <ReportLine label="Sleep & context, last 30 days" value={report?.triggers} />
    {report?.sleepNotes && <ReportLine label="Poor-sleep notes" value={report.sleepNotes} />}
    <ReportLine label="Between-dose rises" value={report?.interdose} />
    <ReportLine label="Check-ins" value={report?.days} />
    <h3>Questions for the visit</h3>
    <ul>
      <li>Looking at this record, should we hold, slow down, or continue at this pace?</li>
      <li>How should we review worsening symptoms, and when should we follow up?</li>
      <li>Can a commercial liquid meet my needs, or should we discuss a compounded product?</li>
      <li>What concentration, syringe size, and graduations should I use? Can we verify the smallest planned amount together?</li>
      <li>Which medicines or supplements should the pharmacist check for interactions?</li>
    </ul>
    <p><strong>Decisions and next steps</strong> ___________________________________________________</p>
    <p>___________________________________________________________________________</p>
    {doseHistory?.length > 0 && <>
      <h3>Daily dose history · last {historyDays} days</h3>
      <p>Recorded amounts for {report.medication}. Days without an amount are left out. A logged day may be incomplete.</p>
      <table className="summary__table printable-dose-history" aria-label="Recorded daily doses">
        <thead><tr><th scope="col">Date</th><th scope="col">Logged amount</th><th scope="col">Dose entries</th></tr></thead>
        <tbody>{doseHistory.map(day => <tr key={day.date}>
          <td><time dateTime={day.date}>{prettyDate(day.date)}</time></td><td>{fmtDose(day.total)}</td><td>{day.entries}</td>
        </tr>)}</tbody>
      </table>
    </>}
  </>;
}

export default function PrintableTools({ selected, state, calculatorDraft, onBack, onOpen, onQuestions }) {
  const [drafts, setDrafts] = useState({});
  const [printNext, setPrintNext] = useState(null);
  const tool = PRINTABLE_TOOLS.find(item => item.id === selected);
  const draft = drafts[selected] || {};
  // With no record on this device, the public calculator's draft fills the plan lines.
  const fromCalculator = !state && calculatorDraft?.dose ? calculatorDraft : null;
  const report = selected === 'print-appointment' ? visitReport(state, todayISO()) : null;
  const medicine = draft.medicine ?? state?.medication ?? fromCalculator?.medicine ?? '';
  const dose = draft.dose ?? report?.dose ?? fromCalculator?.dose ?? '';
  const pace = draft.pace ?? report?.pace ?? fromCalculator?.pace ?? '';
  const symptoms = draft.symptoms ?? report?.topSymptoms?.join(' · ') ?? '';
  const [historyDays, setHistoryDays] = useState('30');
  useEffect(() => {
    if (!printNext || printNext !== selected) return;
    const frame = requestAnimationFrame(() => {
      setPrintNext(null);
      window.print();
    });
    return () => cancelAnimationFrame(frame);
  }, [printNext, selected]);
  function field(name, label, value = draft[name] ?? '', multiline = false) {
    const Tag = multiline ? 'textarea' : 'input';
    return <label className="welcome__field">{label}<Tag value={value} maxLength={multiline ? 240 : 90}
      rows={multiline ? 2 : undefined} onChange={event => {
        const next = event.target.value;
        setDrafts(previous => ({
          ...previous, [selected]: { ...previous[selected], [name]: next },
        }));
      }} /></label>;
  }
  if (!tool) return <div className="reading">
    <button className="back-link" onClick={onBack}>← Back to Library</button>
    <h2>Print Studio</h2>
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
        {field('dose', 'Current daily dose', dose)}{field('pace', 'Taper pace', pace, true)}{field('symptoms', 'Top symptoms', symptoms, true)}
        {report?.doseHistory[90].length > 0 && <label className="welcome__field">Dated dose history on this sheet
          <select value={historyDays} onChange={event => setHistoryDays(event.target.value)}>
            <option value="30">Last 30 days</option><option value="90">Last 90 days</option>
          </select>
        </label>}
        <button type="button" className="door" onClick={onQuestions}>Questions to Ask Your Prescriber or Pharmacist</button>
      </>}
      {selected === 'print-micro' && field('concentration', 'Pharmacy-confirmed concentration (mg/mL)')}
    </div>
    {selected === 'print-pocket' ? <PocketCard state={state} heading={heading} medicine={medicine} />
      : <>{heading}{selected === 'print-appointment'
        ? <AppointmentSheet medicine={medicine} dose={dose} pace={pace} symptoms={symptoms}
            report={report} fromCalculator={Boolean(fromCalculator)} historyDays={historyDays} />
        : <DoseLogSheet micro={selected === 'print-micro'} medicine={medicine} value={draft.concentration} />}</>}
  </article>;
}
